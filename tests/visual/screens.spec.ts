import type { Page } from "@playwright/test";
import { button, expect, library, pauseStartup, restoreProfile, test } from "../e2e/fixtures";
import { isSolo } from "../../lib/catalog";
import { newProfile, pairing, soloSeat } from "../../lib/profile";
import { positions } from "./positions";

async function openPosition(page: Page, screen: keyof typeof positions) {
  const state = positions[screen];
  const bot = isSolo(state.id) ? soloSeat : 2;
  const key = pairing(state.id, bot);
  const profile = newProfile();
  profile.saves[key] = { bot, state };
  await restoreProfile(page, profile);

  if (state.turn === 2) await page.clock.install();

  await page.goto("/#" + key);
  await expect(page.locator(".play-area")).toBeVisible();

  if (screen === "euchre" || screen === "president") await expect(page.locator(".scoreboard")).toBeAttached();

  if (screen === "president") {
    // Pause the queued reply once the match has actually mounted.
    await expect(page.getByRole("progressbar")).toBeVisible();
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(new Date(now + 200));
  }

  if (screen === "freecell") {
    await button(page, "Column 1, 5 of spades").click();
    await expect(page.locator(".reserve .target")).toHaveCount(4);
    await page.mouse.move(0, 0);
  }
}

async function compare(page: Page, name: string, fullPage = false) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  });

  await expect(page).toHaveScreenshot(name + ".png", {
    fullPage,
    animations: "disabled",
    maxDiffPixelRatio: 0.001,
  });
}

for (const [device, viewport] of Object.entries({
  desktop: { width: 1366, height: 820 },
  phone: { width: 390, height: 844 },
})) {
  test.describe(device, () => {
    test.use({ viewport, reducedMotion: "reduce" });

    test("intro", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await pauseStartup(page);
      await library(page);

      // Capture the settled artwork before the automatic fade.
      await page.addStyleTag({ content: ".intro, .intro * { animation: none !important; }" });
      await expect(button(page, "Skip Botcade intro")).toBeVisible();
      await compare(page, "intro-" + device);
    });

    test("library", async ({ page }) => {
      await library(page);
      await compare(page, "library-" + device);
    });

    test("settings", async ({ page }) => {
      await library(page);
      await button(page, "Settings").click();
      await expect(page.getByRole("radio", { name: /normal/i })).toBeChecked();
      await page.mouse.move(0, 0);
      await compare(page, "settings-" + device);
    });

    test("checkers", async ({ page }) => {
      await page.goto("/#checkers-2");
      await expect(page.locator(".checker")).toHaveCount(24);
      await compare(page, "checkers-" + device);
    });

    for (const screen of Object.keys(positions) as (keyof typeof positions)[]) {
      test(screen, async ({ page }) => {
        await openPosition(page, screen);
        await compare(page, screen + "-" + device, screen !== "euchre");
      });
    }
  });
}
