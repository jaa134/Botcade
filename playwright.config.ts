import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4385";
const preview = "serve .output/public --listen tcp://127.0.0.1:4385 --no-clipboard";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 3,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 8000,
  },
  projects: [
    // Baselines use the fonts and browser in the pinned Playwright image.
    ...(process.env.BOTCADE_VISUAL === "1"
      ? [
          {
            name: "visual",
            testDir: "./tests/visual",
            snapshotPathTemplate: "{testDir}/baselines/{arg}{ext}",
            use: { browserName: "chromium" as const },
          },
        ]
      : []),
    { name: "chromium", use: { browserName: "chromium", viewport: { width: 1366, height: 820 } } },
    {
      name: "firefox",
      testIgnore: "**/accessibility.spec.ts",
      use: { browserName: "firefox", viewport: { width: 1024, height: 768 } },
    },
    {
      name: "mobile-webkit",
      testIgnore: "**/accessibility.spec.ts",
      use: { browserName: "webkit", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    command:
      process.env.PLAYWRIGHT_SKIP_BUILD === "1" ? preview : "npm run build && npm run verify:release && " + preview,
    url: baseURL,
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
