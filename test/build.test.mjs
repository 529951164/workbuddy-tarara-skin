import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { buildPayload } from "../scripts/build.mjs";
import { parseThemeId } from "../scripts/start-preview.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const execFileAsync = promisify(execFile);

test("builds self-contained WorkBuddy payloads for auto and forced modes", async () => {
  for (const themeId of ["auto", "taptap-maker-paper", "taptap-maker-pixel"]) {
    const result = await buildPayload({ root, themeId });
    const payload = await fs.readFile(result.outputPath, "utf8");

    assert.equal(result.themeId, themeId);
    assert.ok(result.bytes > 100_000);
    assert.match(payload, /data:image\/webp;base64,/);
    assert.match(payload, /data:image\/png;base64,/);
    assert.match(payload, /workbuddy-dream-skin-style/);
    assert.match(payload, /workbuddy-maker-brand/);
    assert.match(payload, /workbuddy-skin-avatar/);
    assert.match(payload, /TARARA/);
    assert.doesNotMatch(payload, /TapTap 制造, TapTap Maker/);
    assert.match(payload, new RegExp(`"requestedThemeId":"${themeId}"`));
    assert.doesNotMatch(payload, /\/\*__WORKBUDDY_(CSS|THEME_BUNDLE)__\*\//);
    if (themeId === "auto") {
      assert.match(payload, /"mode":"auto"/);
      assert.match(payload, /"themes":\{"taptap-maker-paper"/);
      assert.match(payload, /"id":"taptap-maker-pixel"/);
    } else {
      assert.match(payload, /"mode":"forced"/);
    }
  }
});

test("keeps both TapTap Maker manifests and their editable assets available", async () => {
  for (const themeId of ["taptap-maker-paper", "taptap-maker-pixel"]) {
    const themeDir = path.join(root, "themes", themeId);
    const manifest = JSON.parse(await fs.readFile(path.join(themeDir, "theme.json"), "utf8"));
    const [preview, avatar, brandAvatar] = await Promise.all([
      fs.stat(path.join(themeDir, manifest.preview)),
      fs.stat(path.join(themeDir, manifest.avatar)),
      fs.stat(path.join(themeDir, manifest.brandAvatar)),
    ]);

    assert.equal(manifest.schemaVersion, 1);
    assert.equal(manifest.id, themeId);
    assert.equal(manifest.image, "background.webp");
    assert.ok(preview.size > 10_000);
    assert.ok(avatar.size > 10_000);
    assert.ok(brandAvatar.size > 10_000);
  }
});

test("selects preview themes from CLI arguments without allowing path traversal", () => {
  assert.equal(parseThemeId([], {}), "auto");
  assert.equal(parseThemeId(["--theme", "auto"], {}), "auto");
  assert.equal(parseThemeId(["--theme", "taptap-maker-pixel"], {}), "taptap-maker-pixel");
  assert.equal(parseThemeId(["--theme=taptap-maker-paper"], {}), "taptap-maker-paper");
  assert.throws(() => parseThemeId(["--theme", "../outside"], {}), /Invalid theme id/);
  assert.throws(() => parseThemeId(["--theme", "night"], {}), /Invalid theme id/);
});

test("release archive excludes untracked repository files", async () => {
  const fixtureRoot = await fs.mkdtemp(path.join(os.tmpdir(), "workbuddy-release-test-"));
  try {
    const files = [
      "AGENTS.md",
      "README.md",
      "LICENSE",
      "THIRD_PARTY_NOTICES.md",
      "package.json",
      "docs/AI_DEPLOY.md",
      "scripts/release-zip.mjs",
      "src/theme.css",
      "themes/theme.json",
      "test/example.test.mjs",
    ];
    for (const file of files) {
      const destination = path.join(fixtureRoot, file);
      await fs.mkdir(path.dirname(destination), { recursive: true });
      if (file === "scripts/release-zip.mjs") {
        await fs.copyFile(path.join(root, file), destination);
      } else {
        await fs.writeFile(destination, `${file}\n`, "utf8");
      }
    }

    await execFileAsync("git", ["init", "--quiet"], { cwd: fixtureRoot });
    await execFileAsync("git", ["add", "."], { cwd: fixtureRoot });
    await fs.writeFile(path.join(fixtureRoot, "docs", "untracked-marker.txt"), "private reference\n", "utf8");
    await fs.mkdir(path.join(fixtureRoot, "dist"), { recursive: true });
    await fs.writeFile(path.join(fixtureRoot, "dist", "workbuddy-renderer-inject.js"), "generated payload\n", "utf8");

    await execFileAsync(process.execPath, [path.join(fixtureRoot, "scripts", "release-zip.mjs")]);
    const archive = await fs.readFile(path.join(fixtureRoot, "dist", "workbuddy-tarara-skin.zip"));

    assert.equal(archive.includes(Buffer.from("untracked-marker.txt")), false);
    assert.equal(archive.includes(Buffer.from("workbuddy-renderer-inject.js")), true);
  } finally {
    await fs.rm(fixtureRoot, { recursive: true, force: true });
  }
});
