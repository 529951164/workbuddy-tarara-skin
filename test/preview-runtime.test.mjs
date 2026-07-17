import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  commandMatchesExecutable,
  createPreviewEnvironment,
  findAvailablePort,
  isExpectedProcess,
  runtimePaths,
} from "../scripts/lib/preview-runtime.mjs";

test("constructs a fully isolated WorkBuddy environment", () => {
  const configDir = path.join(os.tmpdir(), "workbuddy-skin-env-test");
  const environment = createPreviewEnvironment({
    baseEnv: { ELECTRON_RUN_AS_NODE: "1", PATH: "/usr/bin" },
    configDir,
    port: 19447,
  });

  assert.equal(environment.PATH, "/usr/bin");
  assert.equal(environment.ELECTRON_RUN_AS_NODE, undefined);
  assert.equal(environment.WORKBUDDY_CONFIG_DIR, configDir);
  assert.equal(environment.WORKBUDDY_USER_DATA_DIR, path.join(configDir, "app"));
  assert.equal(environment.WORKBUDDY_INSTANCE_NUMBER, "skin-preview");
  assert.equal(environment.WORKBUDDY_REMOTE_DEBUGGING_PORT, "19447");
  assert.equal(environment.WORKBUDDY_DEEPLINK_SCHEME, "workbuddy-skin-preview");
});

test("allocates an available loopback port", async () => {
  const port = await findAvailablePort();
  assert.ok(Number.isInteger(port));
  assert.ok(port >= 1024 && port <= 65535);
});

test("matches Windows node.exe commands and rejects mismatched processes", async () => {
  const node = "C:\\Program Files\\nodejs\\node.exe";
  assert.equal(commandMatchesExecutable(`"${node}" "C:\\skin\\injector.mjs"`, node, "win32"), true);
  assert.equal(commandMatchesExecutable(`"${node}.bak" "C:\\skin\\injector.mjs"`, node, "win32"), false);
  assert.equal(await isExpectedProcess(process.pid, {
    kind: "workbuddy",
    executable: "/Applications/WorkBuddy.app/Contents/MacOS/Electron",
  }), false);
  assert.equal(await isExpectedProcess(process.pid, {
    kind: "injector",
    script: "/tmp/not-this-project/injector.mjs",
  }), false);
});

test("keeps runtime state inside the project and preview data outside the normal profile", () => {
  const root = "/tmp/workbuddy-dream-skin-project";
  const paths = runtimePaths(root);
  assert.equal(paths.stateFile, path.join(root, ".runtime", "preview-state.json"));
  assert.equal(paths.configDir, path.join(os.homedir(), ".workbuddy-skin-preview"));
  assert.notEqual(paths.configDir, path.join(os.homedir(), ".workbuddy"));
});
