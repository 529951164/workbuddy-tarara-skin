import path from "node:path";
import { fileURLToPath } from "node:url";

import { getPreviewStatus } from "./lib/preview-runtime.mjs";

const currentFile = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(currentFile), "..");

const status = await getPreviewStatus(root);
console.log(JSON.stringify({
  active: status.active,
  appAlive: status.appAlive,
  cdpAlive: status.cdpAlive,
  injectorAlive: status.injectorAlive,
  mode: status.state?.themeMode || status.state?.themeId || null,
  port: status.state?.port || null,
  screenshot: status.state?.screenshot || null,
}, null, 2));
