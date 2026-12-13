import fs from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

function resolveBrowserChannelOrPath(): { channel?: string; executablePath?: string } {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH };
  }
  const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  if (process.platform === "win32" && fs.existsSync(chromePath)) {
    return { executablePath: chromePath };
  }
  const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  if (process.platform === "win32" && fs.existsSync(edgePath)) {
    return { executablePath: edgePath };
  }
  const localAppData = process.env.LOCALAPPDATA;
  if (process.platform === "win32" && localAppData) {
    const pwDir = path.join(localAppData, "ms-playwright");
    if (fs.existsSync(pwDir)) {
      const dirs = fs.readdirSync(pwDir).filter((d) => d.startsWith("chromium-")).sort().reverse();
      for (const dir of dirs) {
        for (const sub of ["chrome-win64\\chrome.exe", "chrome-win\\chrome.exe"]) {
          const candidate = path.join(pwDir, dir, sub);
          if (fs.existsSync(candidate)) {
            return { executablePath: candidate };
          }
        }
      }
    }
  }
  return {};
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "on-first-retry",
    launchOptions: resolveBrowserChannelOrPath(),
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npx next start --hostname 127.0.0.1 --port 3000",
    url: "http://127.0.0.1:3000/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
