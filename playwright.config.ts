import { defineConfig } from "@playwright/test";

const port = Number(process.env.BIDBRIEF_TEST_PORT || 3100);
const configured = Boolean(process.env.BIDBRIEF_E2E);
const existingUrl = process.env.BIDBRIEF_BROWSER_URL;

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: configured ? ["workflow.spec.ts", "guest.spec.ts"] : ["setup.spec.ts", "guest.spec.ts"],
  timeout: 150_000,
  workers: 1,
  use: {
    baseURL: existingUrl || `http://127.0.0.1:${port}`,
    browserName: "chromium",
    launchOptions: { executablePath: process.env.BIDBRIEF_CHROMIUM || undefined },
  },
  webServer: existingUrl ? undefined : {
    command: "node --import tsx tests/e2e-server.ts",
    url: `http://127.0.0.1:${port}/login`,
    timeout: 90_000,
    reuseExistingServer: false,
  },
});
