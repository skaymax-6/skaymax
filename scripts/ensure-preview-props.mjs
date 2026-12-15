/**
 * Next.js 16.5 production start requires `.next/server/preview-props.json`.
 * Partial / interrupted builds sometimes omit it and crash-loop `next start`.
 * This postbuild step guarantees the file exists (prefer keys from prerender-manifest).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const distDir = path.join(root, ".next");
const outPath = path.join(distDir, "server", "preview-props.json");
const prerenderPath = path.join(distDir, "prerender-manifest.json");
const buildIdPath = path.join(distDir, "BUILD_ID");

if (!fs.existsSync(buildIdPath)) {
  console.error(
    "[ensure-preview-props] No production build (.next/BUILD_ID missing). Run `next build` first."
  );
  process.exit(1);
}

if (fs.existsSync(outPath)) {
  console.log("[ensure-preview-props] OK — preview-props.json already present");
  process.exit(0);
}

/** @type {{ previewModeId: string, previewModeSigningKey: string, previewModeEncryptionKey: string }} */
let props = {
  previewModeId: crypto.randomBytes(16).toString("hex"),
  previewModeSigningKey: crypto.randomBytes(32).toString("hex"),
  previewModeEncryptionKey: crypto.randomBytes(32).toString("hex"),
};

if (fs.existsSync(prerenderPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(prerenderPath, "utf8"));
    if (
      manifest?.preview?.previewModeId &&
      manifest?.preview?.previewModeSigningKey &&
      manifest?.preview?.previewModeEncryptionKey
    ) {
      props = {
        previewModeId: manifest.preview.previewModeId,
        previewModeSigningKey: manifest.preview.previewModeSigningKey,
        previewModeEncryptionKey: manifest.preview.previewModeEncryptionKey,
      };
      console.log("[ensure-preview-props] Copied preview keys from prerender-manifest.json");
    }
  } catch (err) {
    console.warn("[ensure-preview-props] Could not read prerender-manifest.json:", err);
  }
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(props)}\n`);
console.log("[ensure-preview-props] Wrote", outPath);
