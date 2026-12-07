import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync, spawn } from "node:child_process";

const require = createRequire(import.meta.url);

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return "";
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    if (key === "DATABASE_URL") {
      return trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  return "";
}

function isPortOpen(host, port, timeoutMs = 300) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(port, host);
  });
}

async function ensureWindowsWslServices() {
  if (process.platform !== "win32") return null;

  const dbUrl = readDatabaseUrl();
  if (!dbUrl.includes("127.0.0.1:5438") && !dbUrl.includes("localhost:5438")) {
    return null;
  }

  // Keep Ubuntu WSL awake for the lifetime of `next dev` so Postgres & Redis stay reachable.
  const keepalive = spawn(
    "wsl.exe",
    ["-d", "Ubuntu", "-u", "root", "-e", "tail", "-f", "/dev/null"],
    { stdio: "ignore", windowsHide: true }
  );
  keepalive.on("error", () => {
    // Ignore if WSL is not installed
  });

  const [pgOpen, redisOpen] = await Promise.all([
    isPortOpen("127.0.0.1", 5438),
    isPortOpen("127.0.0.1", 6382),
  ]);

  if (!pgOpen || !redisOpen) {
    console.log("[dev] Starting local PostgreSQL (5438) & Redis (6382) in WSL...");
    try {
      execFileSync("wsl.exe", ["-d", "Ubuntu", "-u", "root", "bash", "scripts/wsl-db-setup.sh"], {
        stdio: "inherit",
      });
    } catch (err) {
      console.warn(
        "[dev] Could not auto-start WSL database/Redis (run `npm run db:start` manually if needed):",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  return keepalive;
}

async function main() {
  const keepalive = await ensureWindowsWslServices();
  const nextBin = require.resolve("next/dist/bin/next");
  const extraArgs = process.argv.slice(2);

  const nextChild = spawn(process.execPath, [nextBin, "dev", ...extraArgs], {
    stdio: "inherit",
  });

  const cleanup = () => {
    if (keepalive && !keepalive.killed) {
      try {
        keepalive.kill();
      } catch {
        // Ignore cleanup failure
      }
    }
  };

  process.on("SIGINT", () => {
    if (!nextChild.killed) nextChild.kill("SIGINT");
  });
  process.on("SIGTERM", () => {
    if (!nextChild.killed) nextChild.kill("SIGTERM");
  });

  nextChild.on("exit", (code, signal) => {
    cleanup();
    if (signal) {
      process.kill(process.pid, signal);
    } else {
      process.exit(code ?? 0);
    }
  });
}

main();
