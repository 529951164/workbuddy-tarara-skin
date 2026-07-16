import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  getPreviewStatus,
  removeRuntimeFiles,
  runtimePaths,
  terminateExpectedProcess,
} from "./lib/preview-runtime.mjs";

const currentFile = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(currentFile), "..");

const status = await getPreviewStatus(root);
const paths = runtimePaths(root);
if (!status.state) {
  console.log(JSON.stringify({ stopped: false, reason: "not-running" }, null, 2));
} else {
  const [injectorStopped, appStopped] = await Promise.all([
    terminateExpectedProcess(
      status.state.injectorPid,
      { kind: "injector", script: status.state.injectorScript },
      { group: true },
    ),
    terminateExpectedProcess(
      status.state.appPid,
      {
        kind: "workbuddy",
        executable: status.state.workbuddyExecutable,
        requiredArgument: status.state.workbuddyArgument,
      },
      { group: true },
    ),
  ]);
  await removeRuntimeFiles(paths);
  console.log(JSON.stringify({ appStopped, injectorStopped, stopped: appStopped || injectorStopped }, null, 2));
}
