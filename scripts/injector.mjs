import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CdpSession,
  captureScreenshot,
  evaluate,
  listWorkBuddyTargets,
  validateDebuggerUrl,
  verifyCompatibleDom,
  verifyInjected,
} from "./lib/cdp.mjs";

const currentFile = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(currentFile), "..");

function parseArgs(argv) {
  const options = {
    mode: "watch",
    payloadPath: path.join(root, "dist", "workbuddy-renderer-inject.js"),
    port: 9347,
    readyFile: null,
    screenshot: null,
    timeoutMs: 45000,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--port") options.port = Number(argv[++index]);
    else if (arg === "--watch") options.mode = "watch";
    else if (arg === "--once") options.mode = "once";
    else if (arg === "--verify") options.mode = "verify";
    else if (arg === "--remove") options.mode = "remove";
    else if (arg === "--check-payload") options.mode = "check";
    else if (arg === "--payload") options.payloadPath = path.resolve(argv[++index]);
    else if (arg === "--ready-file") options.readyFile = path.resolve(argv[++index]);
    else if (arg === "--screenshot") options.screenshot = path.resolve(argv[++index]);
    else if (arg === "--timeout-ms") options.timeoutMs = Number(argv[++index]);
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!Number.isInteger(options.port) || options.port < 1024 || options.port > 65535) {
    throw new Error(`Invalid CDP port: ${options.port}`);
  }
  if (!Number.isFinite(options.timeoutMs) || options.timeoutMs < 1000 || options.timeoutMs > 120000) {
    throw new Error(`Invalid timeout: ${options.timeoutMs}`);
  }
  return options;
}

async function writeJsonAtomic(filePath, value) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp-${process.pid}`;
  await fs.writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await fs.rename(temporaryPath, filePath);
}

async function openCompatibleSession(port) {
  const targets = await listWorkBuddyTargets(port);
  for (const target of targets) {
    const session = new CdpSession(target, port);
    try {
      await session.open();
      await session.send("Runtime.enable");
      if (await verifyCompatibleDom(session)) return { session, target };
    } catch {
      // The renderer may still be bootstrapping; try another target or retry later.
    }
    session.close();
  }
  return null;
}

export async function injectOnce({
  payloadPath,
  port,
  screenshot = null,
  timeoutMs = 45000,
} = {}) {
  const payload = await fs.readFile(payloadPath, "utf8");
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const opened = await openCompatibleSession(port);
      if (!opened) throw new Error("Compatible WorkBuddy renderer is not ready");
      const { session, target } = opened;
      try {
        const installResult = await evaluate(session, payload);
        if (!installResult?.ok) {
          throw new Error(`Renderer rejected payload: ${installResult?.reason || "unknown"}`);
        }
        const verification = await verifyInjected(session);
        if (!verification?.marker || !verification.stylePresent) {
          throw new Error("Skin marker verification failed");
        }
        if (screenshot) await captureScreenshot(session, screenshot);
        return {
          targetId: target.id,
          mode: verification.mode,
          themeId: verification.themeId,
          version: verification.marker,
          shell: verification.shell,
          screenshot,
        };
      } finally {
        session.close();
      }
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`Timed out waiting for WorkBuddy renderer: ${lastError?.message || "unknown"}`);
}

async function verifyCurrent(port, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const opened = await openCompatibleSession(port).catch(() => null);
    if (opened) {
      try {
        return await verifyInjected(opened.session);
      } finally {
        opened.session.close();
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("No compatible WorkBuddy renderer found");
}

async function inspectCurrent(port) {
  const opened = await openCompatibleSession(port);
  if (!opened) return null;
  try {
    return {
      targetId: opened.target.id,
      verification: await verifyInjected(opened.session),
    };
  } finally {
    opened.session.close();
  }
}

async function removeCurrent(port, timeoutMs) {
  const opened = await openCompatibleSession(port);
  if (!opened) throw new Error("No compatible WorkBuddy renderer found");
  try {
    return await evaluate(
      opened.session,
      `(() => { const state = window.__WORKBUDDY_DREAM_SKIN_STATE__; if (!state) return false; state.dispose(); return true; })()`,
    );
  } finally {
    opened.session.close();
  }
}

async function watch(options) {
  let result = await injectOnce(options);
  let lastTargetId = result.targetId;
  if (options.readyFile) await writeJsonAtomic(options.readyFile, {
    ...result,
    injectorPid: process.pid,
    readyAt: new Date().toISOString(),
  });

  while (true) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    try {
      const current = await inspectCurrent(options.port);
      if (
        current?.targetId === lastTargetId &&
        current.verification?.marker &&
        current.verification?.stylePresent
      ) continue;

      result = await injectOnce({ ...options, timeoutMs: 5000 });
      lastTargetId = result.targetId;
    } catch {
      // Renderer reloads briefly remove the page target. Keep watching until it returns.
    }
  }
}

async function checkPayload(payloadPath) {
  const payload = await fs.readFile(payloadPath, "utf8");
  if (/\/\*__WORKBUDDY_(CSS|THEME_BUNDLE)__\*\//.test(payload)) {
    throw new Error("Payload still contains build placeholders");
  }
  if (!payload.includes("workbuddy-dream-skin-style") || !payload.includes("data:image/webp;base64,")) {
    throw new Error("Payload is missing its style marker or embedded artwork");
  }
  const sample = validateDebuggerUrl({
    webSocketDebuggerUrl: "ws://127.0.0.1:9347/devtools/page/check",
  }, 9347);
  return { bytes: Buffer.byteLength(payload), debuggerUrl: sample, payloadPath };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  let result;
  if (options.mode === "check") result = await checkPayload(options.payloadPath);
  else if (options.mode === "once") result = await injectOnce(options);
  else if (options.mode === "verify") result = await verifyCurrent(options.port, options.timeoutMs);
  else if (options.mode === "remove") result = { removed: await removeCurrent(options.port, options.timeoutMs) };
  else return await watch(options);
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  main().catch((error) => {
    console.error(`[workbuddy-skin] ${error.message}`);
    process.exitCode = 1;
  });
}
