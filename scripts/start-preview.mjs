import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import { buildPayload } from "./build.mjs";
import {
  getWorkbuddyExecutable,
  createPreviewEnvironment,
  findAvailablePort,
  getPreviewStatus,
  isExpectedProcess,
  removeRuntimeFiles,
  runtimePaths,
  terminateExpectedProcess,
  waitForFile,
  writeJsonAtomic,
} from "./lib/preview-runtime.mjs";

const currentFile = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(currentFile), "..");

export function parseThemeId(argv = process.argv.slice(2), environment = process.env) {
  let themeId = environment.WORKBUDDY_SKIN_THEME || "auto";
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--theme") {
      themeId = argv[index + 1];
      index += 1;
    } else if (argument.startsWith("--theme=")) {
      themeId = argument.slice("--theme=".length);
    } else {
      throw new Error(`Unknown preview option: ${argument}`);
    }
  }
  if (!themeId || !["auto", "taptap-maker-paper", "taptap-maker-pixel"].includes(themeId)) {
    throw new Error(`Invalid theme id: ${themeId || "(missing)"}`);
  }
  return themeId;
}

async function waitForProcessExit(pid, expected, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!(await isExpectedProcess(pid, expected))) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out stopping preview process ${pid}`);
}

async function stopRecordedPreview(state) {
  const injectorIdentity = { kind: "injector", script: state.injectorScript };
  const appIdentity = {
    kind: "workbuddy",
    executable: state.workbuddyExecutable,
    requiredArgument: state.workbuddyArgument,
  };
  const [injectorStopped, appStopped] = await Promise.all([
    terminateExpectedProcess(state.injectorPid, injectorIdentity, { group: true }),
    terminateExpectedProcess(state.appPid, appIdentity, { group: true }),
  ]);
  await Promise.all([
    injectorStopped ? waitForProcessExit(state.injectorPid, injectorIdentity) : Promise.resolve(),
    appStopped ? waitForProcessExit(state.appPid, appIdentity) : Promise.resolve(),
  ]);
}

async function main() {
  const workbuddyExecutable = getWorkbuddyExecutable();
  await fs.access(workbuddyExecutable);
  const themeId = parseThemeId();
  const paths = runtimePaths(root);
  await fs.mkdir(paths.runtimeDir, { recursive: true });

  const existing = await getPreviewStatus(root);
  if (existing.active && existing.state.themeId === themeId) {
    console.log(JSON.stringify({
      alreadyRunning: true,
      port: existing.state.port,
      screenshot: existing.state.screenshot,
      mode: existing.state.themeMode || existing.state.themeId,
      themeId,
    }, null, 2));
    return;
  }
  if (existing.state) {
    await stopRecordedPreview(existing.state);
    await removeRuntimeFiles(paths);
  }

  const build = await buildPayload({ root, themeId });
  const port = await findAvailablePort();
  const injectorScript = path.join(root, "scripts", "injector.mjs");
  const environment = createPreviewEnvironment({ configDir: paths.configDir, port });
  await fs.rm(paths.readyFile, { force: true });

  const appLog = fsSync.openSync(paths.appLog, "a");
  const injectorLog = fsSync.openSync(paths.injectorLog, "a");
  const app = spawn(workbuddyExecutable, ["--remote-debugging-address=127.0.0.1", `--remote-debugging-port=${port}`], {
    detached: true,
    env: environment,
    stdio: ["ignore", appLog, appLog],
  });
  app.unref();

  const injector = spawn(process.execPath, [
    injectorScript,
    "--watch",
    "--port", String(port),
    "--payload", build.outputPath,
    "--ready-file", paths.readyFile,
    "--screenshot", paths.screenshot,
    "--timeout-ms", "60000",
  ], {
    detached: true,
    stdio: ["ignore", injectorLog, injectorLog],
  });
  injector.unref();

  const state = {
    appPid: app.pid,
    configDir: paths.configDir,
    injectorPid: injector.pid,
    injectorScript,
    payloadPath: build.outputPath,
    port,
    screenshot: paths.screenshot,
    startedAt: new Date().toISOString(),
    themeMode: themeId,
    themeId,
    workbuddyArgument: "--remote-debugging-address=127.0.0.1",
    workbuddyExecutable,
  };
  await writeJsonAtomic(paths.stateFile, state);

  try {
    const ready = await waitForFile(paths.readyFile, 65000);
    console.log(JSON.stringify({
      ...ready,
      appPid: app.pid,
      configDir: paths.configDir,
      isolated: true,
      port,
      screenshot: paths.screenshot,
      themeId,
    }, null, 2));
  } catch (error) {
    await Promise.allSettled([
      terminateExpectedProcess(injector.pid, { kind: "injector", script: injectorScript }, { group: true }),
      terminateExpectedProcess(app.pid, {
        kind: "workbuddy",
        executable: workbuddyExecutable,
        requiredArgument: "--remote-debugging-address=127.0.0.1",
      }, { group: true }),
    ]);
    await removeRuntimeFiles(paths);
    throw error;
  } finally {
    fsSync.closeSync(appLog);
    fsSync.closeSync(injectorLog);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  main().catch((error) => {
    console.error(`[workbuddy-skin] ${error.message}`);
    process.exitCode = 1;
  });
}
