import fs from "node:fs/promises";
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(root, "dist");
const stagingDir = path.join(outputDir, "workbuddy-tarara-skin");
const archivePath = path.join(outputDir, "workbuddy-tarara-skin.zip");
const releasePaths = [
  "AGENTS.md", "README.md", "LICENSE", "THIRD_PARTY_NOTICES.md", "package.json",
  "docs", "scripts", "src", "themes", "test",
];
const { stdout: trackedOutput } = await execFileAsync(
  "git",
  ["ls-files", "-z", "--", ...releasePaths],
  { cwd: root },
);
const entries = [
  ...trackedOutput.split("\0").filter(Boolean),
  "dist/workbuddy-renderer-inject.js",
];

await fs.rm(stagingDir, { recursive: true, force: true });
await fs.rm(archivePath, { force: true });
await fs.mkdir(stagingDir, { recursive: true });
for (const entry of entries) {
  const source = path.join(root, entry);
  const destination = path.join(stagingDir, entry);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.copyFile(source, destination);
}

if (process.platform === "win32") {
  await execFileAsync("powershell.exe", [
    "-NoProfile", "-NonInteractive", "-Command",
    `Compress-Archive -Path '${stagingDir}\\*' -DestinationPath '${archivePath}' -Force`,
  ]);
} else {
  await execFileAsync("zip", ["-qr", archivePath, "."], { cwd: stagingDir });
}
await fs.rm(stagingDir, { recursive: true, force: true });
console.log(JSON.stringify({ archivePath }, null, 2));
