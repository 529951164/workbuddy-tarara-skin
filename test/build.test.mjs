import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { buildPayload } from "../scripts/build.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("builds a self-contained WorkBuddy renderer payload", async () => {
  const result = await buildPayload({ root });
  const payload = await fs.readFile(result.outputPath, "utf8");

  assert.equal(result.themeId, "pastel-birthday");
  assert.ok(result.bytes > 2_000_000);
  assert.match(payload, /data:image\/webp;base64,/);
  assert.match(payload, /workbuddy-dream-skin-style/);
  assert.match(payload, /pastel-birthday/);
  assert.doesNotMatch(payload, /\/\*__WORKBUDDY_(CSS|ART|THEME)__\*\//);
});
test("keeps the Forge preview and manifest available for modification", async () => {
  const manifest = JSON.parse(await fs.readFile(
    path.join(root, "themes", "pastel-birthday", "theme.json"),
    "utf8",
  ));
  const preview = await fs.stat(path.join(root, "themes", "pastel-birthday", manifest.preview));

  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.id, "pastel-birthday");
  assert.equal(manifest.image, "background.webp");
  assert.ok(preview.size > 10_000);
});
