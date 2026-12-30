// Browser tests: the real bundle (npm run dev → dev/build/hacasa-nova.js) on the mock home (dev/index.html), in
// Chromium, served by tests/server.mjs. `npm test` builds and runs them; TEST_PORT picks another port.
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.TEST_PORT) || 8199;
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.js",
  timeout: 60000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } }],
  // never reuse a server that is already running: it may belong to another checkout
  webServer: { command: "node tests/server.mjs", env: { PORT: String(PORT) }, url: `http://127.0.0.1:${PORT}/package.json`, reuseExistingServer: false },
});
