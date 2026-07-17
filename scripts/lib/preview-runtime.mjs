import { execFile } from "node:child_process";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { isCdpAlive } from "./cdp.mjs";

const execFileAsync = promisify(execFile);

const WINDOWS_CANDIDATES = [
  process.env.WORKBUDDY_EXECUTABLE,
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs", "WorkBuddy", "WorkBuddy.exe"),
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "WorkBuddy", "WorkBuddy.exe"),
  process.env.ProgramFiles && path.join(process.env.ProgramFiles, "WorkBuddy", "WorkBuddy.exe"),
  process.env["ProgramFiles(x86)"] && path.join(process.env["ProgramFiles(x86)"], "WorkBuddy", "WorkBuddy.exe"),
].filter(Boolean);

export const WORKBUDDY_EXECUTABLE = process.platform === "win32"
  ? (WINDOWS_CANDIDATES[0] || WINDOWS_CANDIDATES[1] || "WorkBuddy.exe")
  : "/Applications/WorkBuddy.app/Contents/MacOS/Electron";
export const WORKBUDDY_BUNDLE = process.platform === "win32"
  ? path.dirname(WORKBUDDY_EXECUTABLE)
  : "/Applications/WorkBuddy.app";

export function getWorkbuddyExecutable() {
  if (process.platform !== "win32") return WORKBUDDY_EXECUTABLE;
  for (const candidate of WINDOWS_CANDIDATES) {
    try {
      if (candidate) {
        fsSync.accessSync(candidate);
        return candidate;
      }
    } catch {}
  }
  return WORKBUDDY_EXECUTABLE;
}

export function runtimePaths(root) {
  const runtimeDir = path.join(root, ".runtime");
  return {
    appLog: path.join(runtimeDir, "workbuddy-preview.log"),
    configDir: path.join(os.homedir(), ".workbuddy-skin-preview"),
    injectorLog: path.join(runtimeDir, "injector.log"),
    readyFile: path.join(runtimeDir, "injection-ready.json"),
    runtimeDir,
    screenshot: path.join(runtimeDir, "workbuddy-skin-preview.png"),
    stateFile: path.join(runtimeDir, "preview-state.json"),
  };
}

export function createPreviewEnvironment({
  baseEnv = process.env,
  configDir = path.join(os.homedir(), ".workbuddy-skin-preview"),
  port,
} = {}) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error(`Invalid preview port: ${port}`);
  }
  const environment = {
    ...baseEnv,
    WORKBUDDY_APP_NAME: "WorkBuddy Skin Preview",
    WORKBUDDY_CONFIG_DIR: configDir,
    WORKBUDDY_DEEPLINK_SCHEME: "workbuddy-skin-preview",
    WORKBUDDY_DEEPLINK_SCHEMES: "workbuddy-skin-preview",
    WORKBUDDY_INSTANCE_NUMBER: "skin-preview",
    WORKBUDDY_REMOTE_DEBUGGING_PORT: String(port),
    WORKBUDDY_USER_DATA_DIR: path.join(configDir, "app"),
  };
  // Coding agents launched inside Electron apps may inherit this flag. Leaving
  // it set makes WorkBuddy.exe run as Node and reject Electron CDP arguments.
  delete environment.ELECTRON_RUN_AS_NODE;
  return environment;
}

export async function findAvailablePort() {
  return await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once("error", reject);
    server.listen({ host: "127.0.0.1", port: 0 }, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : null;
      server.close((error) => {
        if (error) reject(error);
        else if (!port) reject(new Error("Failed to reserve a loopback port"));
        else resolve(port);
      });
    });
  });
}

export async function writeJsonAtomic(filePath, value) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp-${process.pid}`;
  await fs.writeFile(temporaryPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await fs.rename(temporaryPath, filePath);
}

export async function readJson(filePath) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
}

async function processCommand(pid) {
  if (!Number.isInteger(pid) || pid <= 1) return "";
  try {
    if (process.platform === "win32") {
      const script = `(Get-CimInstance Win32_Process -Filter \"ProcessId = ${pid}\" | Select-Object -ExpandProperty CommandLine) -join \"\n\"`;
      const { stdout } = await execFileAsync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script]);
      return stdout.trim();
    }
    const { stdout } = await execFileAsync("/bin/ps", ["-p", String(pid), "-o", "command="]);
    return stdout.trim();
  } catch {
    return "";
  }
}

export function commandMatchesExecutable(command, executable, platform = process.platform) {
  const normalizedCommand = command.trimStart();
  const normalizedExecutable = platform === "win32"
    ? path.win32.resolve(executable)
    : path.resolve(executable);
  if (platform === "win32") {
    const lowerCommand = normalizedCommand.toLowerCase();
    const lowerExecutable = normalizedExecutable.toLowerCase();
    return lowerCommand === lowerExecutable
      || lowerCommand.startsWith(`${lowerExecutable} `)
      || lowerCommand.startsWith(`"${lowerExecutable}" `);
  }
  return normalizedCommand === normalizedExecutable
    || normalizedCommand.startsWith(`${normalizedExecutable} `);
}

export async function isExpectedProcess(pid, expected) {
  const command = await processCommand(pid);
  if (!command) return false;
  if (expected.kind === "workbuddy") {
    const executable = path.resolve(expected.executable);
    const executableMatches = process.platform === "win32"
      ? command.toLowerCase().includes(executable.toLowerCase())
      : command === expected.executable || command.startsWith(`${expected.executable} `);
    const argumentMatches = !expected.requiredArgument || command.includes(expected.requiredArgument);
    return executableMatches && argumentMatches;
  }
  if (expected.kind === "injector") {
    const normalized = path.resolve(expected.script);
    return command.includes(normalized) && commandMatchesExecutable(command, process.execPath);
  }
  return false;
}

export async function terminateExpectedProcess(pid, expected, { group = false } = {}) {
  if (!(await isExpectedProcess(pid, expected))) return false;
  try {
    if (process.platform === "win32") {
      await execFileAsync("taskkill.exe", ["/PID", String(pid), ...(group ? ["/T"] : []), "/F"]);
    } else {
      process.kill(group ? -pid : pid, "SIGTERM");
    }
    return true;
  } catch (error) {
    if (error?.code === "ESRCH") return false;
    throw error;
  }
}

export async function getPreviewStatus(root) {
  const paths = runtimePaths(root);
  const state = await readJson(paths.stateFile);
  if (!state) {
    return { active: false, appAlive: false, cdpAlive: false, injectorAlive: false, state: null };
  }
  const [appAlive, injectorAlive, cdpAlive] = await Promise.all([
    isExpectedProcess(state.appPid, {
      kind: "workbuddy",
      executable: state.workbuddyExecutable,
      requiredArgument: state.workbuddyArgument,
    }),
    isExpectedProcess(state.injectorPid, { kind: "injector", script: state.injectorScript }),
    isCdpAlive(state.port),
  ]);
  return {
    active: appAlive && injectorAlive && cdpAlive,
    appAlive,
    cdpAlive,
    injectorAlive,
    state,
  };
}

export async function waitForFile(filePath, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await readJson(filePath);
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${filePath}`);
}

export async function removeRuntimeFiles(paths) {
  await Promise.all([
    fs.rm(paths.readyFile, { force: true }),
    fs.rm(paths.stateFile, { force: true }),
  ]);
}
