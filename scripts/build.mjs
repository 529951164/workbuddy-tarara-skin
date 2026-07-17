import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentFile = fileURLToPath(import.meta.url);
const defaultRoot = path.resolve(path.dirname(currentFile), "..");
const SUPPORTED_IMAGES = new Map([
  [".webp", "image/webp"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
]);
const THEME_IDS = ["taptap-maker-paper", "taptap-maker-pixel"];

function imageDataUri(bytes, imagePath) {
  const mime = SUPPORTED_IMAGES.get(path.extname(imagePath).toLowerCase());
  if (!mime) throw new Error(`Unsupported theme image: ${imagePath}`);
  return `data:${mime};base64,${bytes.toString("base64")}`;
}

async function readThemeBundleEntry(root, themeId) {
  const themeDir = path.join(root, "themes", themeId);
  const manifestPath = path.join(themeDir, "theme.json");
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  if (manifest.schemaVersion !== 1 || manifest.id !== themeId) {
    throw new Error(`Invalid theme manifest identity: ${manifestPath}`);
  }
  if (!manifest.image || !manifest.preview) {
    throw new Error(`Theme manifest is missing image or preview: ${manifestPath}`);
  }

  const imagePath = path.join(themeDir, manifest.image);
  const logoPath = manifest.logo ? path.join(themeDir, manifest.logo) : null;
  const avatarPath = manifest.avatar ? path.join(themeDir, manifest.avatar) : null;
  const brandAvatarPath = manifest.brandAvatar ? path.join(themeDir, manifest.brandAvatar) : null;
  const previewPath = path.join(themeDir, manifest.preview);
  const [image, logo, avatar, brandAvatar] = await Promise.all([
    fs.readFile(imagePath),
    logoPath ? fs.readFile(logoPath) : null,
    avatarPath ? fs.readFile(avatarPath) : null,
    brandAvatarPath ? fs.readFile(brandAvatarPath) : null,
    fs.access(previewPath),
  ]);
  return {
    ...manifest,
    artDataUrl: imageDataUri(image, imagePath),
    logoDataUrl: logo && logoPath ? imageDataUri(logo, logoPath) : "",
    avatarDataUrl: avatar && avatarPath ? imageDataUri(avatar, avatarPath) : "",
    brandAvatarDataUrl: brandAvatar && brandAvatarPath ? imageDataUri(brandAvatar, brandAvatarPath) : "",
  };
}

export async function buildPayload({ root = defaultRoot, themeId = "auto" } = {}) {
  const sourcePath = path.join(root, "src", "workbuddy-inject.js");
  const cssPath = path.join(root, "src", "workbuddy-theme.css");
  const requestedThemeIds = themeId === "auto" ? THEME_IDS : [themeId];
  if (!requestedThemeIds.every((id) => THEME_IDS.includes(id))) {
    throw new Error(`Unsupported theme id: ${themeId}`);
  }
  const [source, css, themeEntries] = await Promise.all([
    fs.readFile(sourcePath, "utf8"),
    fs.readFile(cssPath, "utf8"),
    Promise.all(requestedThemeIds.map((id) => readThemeBundleEntry(root, id))),
  ]);
  const themeBundle = {
    mode: themeId === "auto" ? "auto" : "forced",
    requestedThemeId: themeId,
    themes: Object.fromEntries(themeEntries.map((entry) => [entry.id, entry])),
  };
  const output = source
    .replace('/*__WORKBUDDY_CSS__*/ ""', JSON.stringify(css))
    .replace('/*__WORKBUDDY_THEME_BUNDLE__*/ {}', JSON.stringify(themeBundle));

  if (/\/\*__WORKBUDDY_(CSS|THEME_BUNDLE)__\*\//.test(output)) {
    throw new Error("Renderer payload contains unresolved placeholders");
  }

  const outputDir = path.join(root, "dist");
  const outputPath = path.join(outputDir, "workbuddy-renderer-inject.js");
  await fs.mkdir(outputDir, { recursive: true });
  const temporaryPath = `${outputPath}.tmp-${process.pid}`;
  await fs.writeFile(temporaryPath, output, "utf8");
  await fs.rename(temporaryPath, outputPath);
  return { bytes: Buffer.byteLength(output), outputPath, themeId };
}

if (process.argv[1] && path.resolve(process.argv[1]) === currentFile) {
  const result = await buildPayload({
    themeId: process.env.WORKBUDDY_SKIN_THEME || "auto",
  });
  console.log(JSON.stringify(result, null, 2));
}
