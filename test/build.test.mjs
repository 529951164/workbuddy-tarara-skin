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

  assert.equal(result.themeId, "taptap-maker-paper");
  assert.ok(result.bytes > 100_000);
  assert.match(payload, /data:image\/webp;base64,/);
  assert.match(payload, /data:image\/png;base64,/);
  assert.match(payload, /workbuddy-dream-skin-style/);
  assert.match(payload, /workbuddy-maker-brand/);
  assert.match(payload, /workbuddy-skin-avatar/);
  assert.match(payload, /taptap-maker-paper/);
  assert.doesNotMatch(payload, /\/\*__WORKBUDDY_(CSS|ART|LOGO|AVATAR|THEME)__\*\//);
});
test("keeps the TapTap Maker paper preview and manifest available for modification", async () => {
  const manifest = JSON.parse(await fs.readFile(
    path.join(root, "themes", "taptap-maker-paper", "theme.json"),
    "utf8",
  ));
  const preview = await fs.stat(path.join(root, "themes", "taptap-maker-paper", manifest.preview));

  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.id, "taptap-maker-paper");
  assert.equal(manifest.image, "background.webp");
  assert.ok(preview.size > 10_000);
});
