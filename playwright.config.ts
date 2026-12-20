import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4385";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 8000,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium", viewport: { width: 1366, height: 820 } } },
    { name: "firefox", use: { browserName: "firefox", viewport: { width: 1024, height: 768 } } },
    {
      name: "mobile-webkit",
      use: { browserName: "webkit", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    command: "npm run build && serve .output/public --listen tcp://127.0.0.1:4385 --no-clipboard",
    url: baseURL,
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
