// tests/e2e/playwright.config.js - the browser tests run against the built site,
// served by `python3 -m zg serve` (the server rebuilds _site when a source file
// is newer, so the suite always sees a fresh build). This folder is the only
// place Playwright lives; it is never a dependency of `zg all` or of the Node
// tests in tests/node.
import { defineConfig, devices } from "@playwright/test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "..");

const PORT = 8791; // anything free; the brief's default 8765 stays free for humans

export default defineConfig({
  testDir: here,
  fullyParallel: true,
  // A flaky browser pass gets exactly one second chance, and only in CI.
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `python3 -m zg serve --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    cwd: repoRoot,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
