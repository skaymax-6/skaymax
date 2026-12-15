#!/usr/bin/env node
/**
 * Production web entry for PM2.
 * Validates .next artifacts before `next start` so we don't crash-loop on a bad build.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const buildId = path.join(root, ".next", "BUILD_ID");
const previewProps = path.join(root, ".next", "server", "preview-props.json");
const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");

if (!fs.existsSync(buildId)) {
  console.error("[start-web] Missing .next/BUILD_ID — run: npm run build");
  process.exit(1);
}

if (!fs.existsSync(previewProps)) {
  console.warn("[start-web] Missing preview-props.json — running ensure script…");
  const ensure = spawn(process.execPath, [path.join(root, "scripts", "ensure-preview-props.mjs")], {
    cwd: root,
    stdio: "inherit",
  });
  const code = await new Promise((resolve) => ensure.on("exit", resolve));
  if (code !== 0 || !fs.existsSync(previewProps)) {
    console.error("[start-web] Could not create preview-props.json");
    process.exit(1);
  }
}

const host = process.env.SKAYMAX_HOST || "127.0.0.1";
const port = process.env.PORT || "3010";

console.log(`[start-web] starting Next on http://${host}:${port}`);
const child = spawn(
  process.execPath,
  [nextBin, "start", "-H", host, "-p", String(port)],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: String(port),
      // Do NOT set HOSTNAME — it breaks Node/OS hostname resolution on Linux.
    },
  }
);

child.on("exit", (code, signal) => {
  if (signal) {
    console.error(`[start-web] killed by signal ${signal}`);
    process.exit(1);
  }
  process.exit(code ?? 1);
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    child.kill(sig);
  });
}
