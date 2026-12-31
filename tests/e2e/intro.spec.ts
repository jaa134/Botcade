import type { Page } from "@playwright/test";
import { button, expect, library, pauseStartup, test } from "./fixtures";

const intro = (page: Page) => button(page, "Skip Botcade intro");

test.beforeEach(async ({ page }) => {
  await pauseStartup(page);
});

test("the intro starts before the app downloads and ends without a second wait", async ({ page }) => {
  const scripts = Promise.withResolvers<undefined>();

  await page.route("**/_nuxt/*.js", async (route) => {
    await scripts.promise;
    await route.continue();
  });

  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(intro(page)).toBeVisible();
    await expect(page.locator("main")).toHaveAttribute("data-ready", "false");
    await page.clock.fastForward(2000);
  } finally {
    scripts.resolve(undefined);
  }

  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  await page.clock.runFor(450);
  await expect(intro(page)).toHaveCount(0);
  await button(page, "Settings").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("the intro finishes automatically and stays dismissed in this tab", async ({ page }) => {
  await library(page);
  await expect(intro(page)).toBeVisible();
  await page.clock.runFor(1800);
  await expect(intro(page)).toHaveCount(0);

  await page.reload();
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  await expect(intro(page)).toHaveCount(0);
});

// Playwright pauses the dismissal timer. The browser runs CSS animations on a separate clock.
function findClippedParts(layer: Element) {
  const parts = layer.querySelectorAll("use, ellipse, rect, .meter");
  const animations = layer.getAnimations({ subtree: true });
  const errors: string[] = [];

  for (const animation of animations) animation.pause();

  for (const ms of [200, 400, 600, 1000]) {
    for (const animation of animations) animation.currentTime = ms;

    for (const part of parts) {
      const { width, height, left, top, right, bottom } = part.getBoundingClientRect();

      if (!width || !height || left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) {
        errors.push(`${part.getAttribute("href") ?? part.tagName} at ${ms}ms`);
      }
    }
  }

  return errors;
}

test("the artwork and lights fit when the viewport changes during startup", async ({ page }) => {
  await library(page);
  await expect(intro(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(intro(page).locator(".meter i")).toHaveCount(10);

  const viewports = [
    { width: 280, height: 653 },
    { width: 653, height: 280 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1366, height: 820 },
    { width: 3440, height: 1440 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expect(intro(page)).toHaveCSS("height", viewport.height + "px");

    const clipped = await intro(page).evaluate(findClippedParts);
    expect(clipped, `${viewport.width} × ${viewport.height}`).toEqual([]);
  }
});

test("a press skips the intro without activating the game underneath", async ({ page }) => {
  await library(page);
  await intro(page).click();
  await page.clock.runFor(450);
  await expect(intro(page)).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button(page, "Quick play")).toBeVisible();
});

test("Tab skips the intro and focuses the first library control", async ({ page, browserName }) => {
  await library(page);
  await expect(intro(page)).toBeVisible();

  // WebKit defaults to Option-Tab to include buttons in keyboard navigation.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await page.clock.runFor(450);
  await expect(intro(page)).toHaveCount(0);
  await expect(button(page, "Botcade")).toBeFocused();
});

test("reduced motion and direct game links bypass the intro", async ({ page }) => {
  await page.goto("/#tic-2");
  await expect(button(page, "Square 1 empty")).toBeEnabled();
  await expect(intro(page)).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await library(page);
  await expect(intro(page)).toHaveCount(0);
});
