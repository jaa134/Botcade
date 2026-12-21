import { expect, library, restoreProfile, test } from "../e2e/fixtures";
import { newProfile } from "../../lib/profile";
import type { Tricks } from "../../app/games/tricks/rules";

// One saved bidding screen keeps the cards consistent across screenshot reviews.
const euchre: Tricks = {
  id: "euchre",
  deal: 0,
  turn: 1,
  result: null,
  seat: 0,
  dealer: 3,
  hands: [
    [7, 8, 9, 10, 46],
    [20, 21, 33, 50, 51],
    [12, 23, 24, 35, 36],
    [22, 25, 47, 48, 49],
  ],
  phase: "order",
  trick: [],
  previous: [],
  scores: [0, 0, 0, 0],
  taken: [0, 0, 0, 0],
  points: [0, 0, 0, 0],
  heartsBroken: false,
  up: 37,
  bids: [-1, -1, -1, -1],
  trump: -1,
  maker: -1,
  alone: false,
  passed: [],
};

for (const [device, viewport] of Object.entries({
  desktop: { width: 1366, height: 820 },
  phone: { width: 390, height: 844 },
})) {
  test.describe(device, () => {
    test.use({ viewport, reducedMotion: "reduce" });

    for (const screen of ["library", "checkers", "euchre"]) {
      test(screen, async ({ page }) => {
        if (screen === "library") await library(page);

        if (screen === "checkers") {
          await page.goto("/#checkers-2");
          await expect(page.locator(".checker")).toHaveCount(24);
        }

        if (screen === "euchre") {
          const profile = newProfile();
          profile.saves["euchre-2"] = { bot: 2, state: euchre };
          await restoreProfile(page, profile);
          await page.goto("/#euchre-2");

          await expect(page.locator(".card-rack .playing-card")).toHaveCount(5);
          await expect(page.locator(".scoreboard")).toBeAttached();
        }

        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((image) => image.decode()));
        });

        await expect(page).toHaveScreenshot(`${screen}-${device}.png`, {
          animations: "disabled",
          maxDiffPixelRatio: 0.001,
        });
      });
    }
  });
}
