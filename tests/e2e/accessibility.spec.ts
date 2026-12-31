import { AxeBuilder } from "@axe-core/playwright";
import { button, expect, library, pauseStartup, test } from "./fixtures";

const samples = [
  "intro",
  "library",
  "picker",
  "settings",
  "bots",
  "stats",
  "checkers-2",
  "chess-2",
  "minesweeper",
  "euchre-2",
  "freecell",
  "fleet-2",
  "dice-2",
];

for (const sample of samples) {
  test(`accessibility · ${sample}`, async ({ page }) => {
    if (sample === "intro") {
      await pauseStartup(page);
      await library(page);
      await expect(button(page, "Skip Botcade intro")).toBeVisible();
      await page.clock.resume();
    } else if (sample === "library" || sample === "picker" || sample === "settings") {
      await library(page);

      if (sample === "library") await expect(button(page, "Skip Botcade intro")).toHaveCount(0);

      if (sample === "settings") await button(page, "Settings").click();

      if (sample === "picker") {
        await page.locator(".chess-card .pick-game").click();
        await expect(page.getByRole("dialog")).toBeVisible();
      }
    } else {
      await page.goto("/#" + sample);
      if (sample === "bots" || sample === "stats") await expect(page.locator(".page-title")).toBeVisible();
      else await expect(button(page, "How to play")).toBeVisible();
    }

    await page.evaluate(() => document.fonts.ready);

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(
      violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((n) => n.target),
        problem: nodes[0]?.failureSummary,
      })),
    ).toEqual([]);
  });
}
