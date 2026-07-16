import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import { buildPayload } from "./build.mjs";
import {
  WORKBUDDY_EXECUTABLE,
  createPreviewEnvironment,
  findAvailablePort,
  getPreviewStatus,
  removeRuntimeFiles,
  runtimePaths,
  terminateExpectedProcess,
  waitForFile,
  writeJsonAtomic,
} from "./lib/preview-runtime.mjs";

const currentFile = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(currentFile), "..");

async function main() {
  await fs.access(WORKBUDDY_EXECUTABLE);
  const paths = runtimePaths(root);
  await fs.mkdir(paths.runtimeDir, { recursive: true });

  const existing = await getPreviewStatus(root);
  if (existing.active) {
    console.log(JSON.stringify({
      alreadyRunning: true,
      port: existing.state.port,
      screenshot: existing.state.screenshot,
    }, null, 2));
    return;
  }
  if (existing.state) {
    await Promise.allSettled([
      terminateExpectedProcess(
        existing.state.injectorPid,
        { kind: "injector", script: existing.state.injectorScript },
        { group: true },
      ),
      terminateExpectedProcess(
        existing.state.appPid,
        {
          kind: "workbuddy",
          executable: existing.state.workbuddyExecutable,
          requiredArgument: existing.state.workbuddyArgument,
        },
        { group: true },
      ),
    ]);
    await removeRuntimeFiles(paths);
  }

  const themeId = process.env.WORKBUDDY_SKIN_THEME || "taptap-maker-paper";
  const build = await buildPayload({ root, themeId });
  const port = await findAvailablePort();
  const injectorScript = path.join(root, "scripts", "injector.mjs");
  const environment = createPreviewEnvironment({ configDir: paths.configDir, port });
  await fs.rm(paths.readyFile, { force: true });

  const appLog = fsSync.openSync(paths.appLog, "a");
  const injectorLog = fsSync.openSync(paths.injectorLog, "a");
  const app = spawn(WORKBUDDY_EXECUTABLE, ["--remote-debugging-address=127.0.0.1"], {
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
    themeId,
    workbuddyArgument: "--remote-debugging-address=127.0.0.1",
    workbuddyExecutable: WORKBUDDY_EXECUTABLE,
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
    }, null, 2));
  } catch (error) {
    await Promise.allSettled([
      terminateExpectedProcess(injector.pid, { kind: "injector", script: injectorScript }, { group: true }),
      terminateExpectedProcess(app.pid, {
        kind: "workbuddy",
        executable: WORKBUDDY_EXECUTABLE,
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
