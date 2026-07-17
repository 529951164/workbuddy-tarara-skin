import fs from "node:fs/promises";
import path from "node:path";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

export function validateDebuggerUrl(target, port) {
  const url = new URL(target?.webSocketDebuggerUrl || "");
  if (url.protocol !== "ws:" || !LOOPBACK_HOSTS.has(url.hostname) || Number(url.port) !== port) {
    throw new Error(`Rejected non-loopback CDP WebSocket URL: ${url.href}`);
  }
  if (!url.pathname.startsWith("/devtools/page/")) {
    throw new Error(`Rejected non-page CDP WebSocket URL: ${url.href}`);
  }
  return url.href;
}
export function isWorkBuddyTarget(target) {
  if (target?.type !== "page" || !target.webSocketDebuggerUrl) return false;
  try {
    const url = new URL(target.url);
    if (url.protocol !== "file:") return false;
    return /(?:\/WorkBuddy\.app\/Contents\/Resources|\/WorkBuddy(?:-[^/]+)?\/resources)\/app\.asar\/renderer\/index\.html$/i.test(
      decodeURIComponent(url.pathname),
    );
  } catch {
    return false;
  }
}

async function fetchCdpJson(port, pathname, timeoutMs = 2000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`http://127.0.0.1:${port}${pathname}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`CDP returned HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function listWorkBuddyTargets(port) {
  const targets = await fetchCdpJson(port, "/json/list");
  return targets.filter(isWorkBuddyTarget);
}

export async function isCdpAlive(port) {
  try {
    await fetchCdpJson(port, "/json/version");
    return true;
  } catch {
    return false;
  }
}

export class CdpSession {
  constructor(target, port) {
    this.url = validateDebuggerUrl(target, port);
    this.webSocket = null;
    this.nextId = 1;
    this.pending = new Map();
  }

  async open(timeoutMs = 5000) {
    const webSocket = new WebSocket(this.url);
    this.webSocket = webSocket;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("CDP WebSocket open timed out")), timeoutMs);
      webSocket.addEventListener("open", () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
      webSocket.addEventListener("error", () => {
        clearTimeout(timer);
        reject(new Error("CDP WebSocket open failed"));
      }, { once: true });
    });
    webSocket.addEventListener("message", (event) => this.#onMessage(event));
    webSocket.addEventListener("close", () => this.#rejectPending(new Error("CDP WebSocket closed")));
  }

  #onMessage(event) {
    let message;
    try {
      message = JSON.parse(String(event.data));
    } catch {
      return;
    }
    if (!message.id || !this.pending.has(message.id)) return;
    const pending = this.pending.get(message.id);
    this.pending.delete(message.id);
    clearTimeout(pending.timer);
    if (message.error) pending.reject(new Error(message.error.message || "CDP command failed"));
    else pending.resolve(message.result || {});
  }

  #rejectPending(error) {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(error);
    }
    this.pending.clear();
  }

  send(method, params = {}, timeoutMs = 8000) {
    if (!this.webSocket || this.webSocket.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("CDP WebSocket is not open"));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP command timed out: ${method}`));
      }, timeoutMs);
      this.pending.set(id, { reject, resolve, timer });
      this.webSocket.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.#rejectPending(new Error("CDP session closed"));
    this.webSocket?.close();
    this.webSocket = null;
  }
}

export async function evaluate(session, expression) {
  const result = await session.send("Runtime.evaluate", {
    awaitPromise: true,
    expression,
    returnByValue: true,
    userGesture: false,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || "Renderer evaluation failed");
  }
  return result.result?.value;
}

export async function verifyCompatibleDom(session) {
  return Boolean(await evaluate(
    session,
    `Boolean(document.querySelector("#root") && document.querySelector(".teams-container"))`,
  ));
}

export async function verifyInjected(session) {
  return await evaluate(session, `({
    marker: document.documentElement.dataset.workbuddyDreamSkin || null,
    mode: document.documentElement.dataset.workbuddySkinMode || null,
    themeId: document.documentElement.dataset.workbuddySkinTheme || null,
    shell: document.documentElement.dataset.workbuddySkinShell || null,
    stylePresent: Boolean(document.getElementById("workbuddy-dream-skin-style"))
  })`);
}

export async function waitForRendererPaint(session) {
  return await evaluate(session, `(async () => {
    if (document.fonts?.ready) await document.fonts.ready;
    const images = Array.from(document.querySelectorAll("#workbuddy-maker-brand img"));
    await Promise.all(images.map((image) => image.decode?.().catch(() => undefined)));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return true;
  })()`);
}

export async function captureScreenshot(session, outputPath) {
  await session.send("Page.enable");
  await waitForRendererPaint(session);
  const result = await session.send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false,
  }, 15000);
  if (!result.data) throw new Error("CDP screenshot returned no data");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, Buffer.from(result.data, "base64"));
  return outputPath;
}
