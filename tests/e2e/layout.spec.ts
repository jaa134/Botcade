import type { Page } from "@playwright/test";
import { button, expect, library, openMatch, restoreProfile, setName, test } from "./fixtures";
import { newProfile } from "../../lib/profile";
import { startRps, throwSign, resolveThrow } from "../../app/games/rps/rules";
import { games, isSolo } from "../../lib/catalog";

async function checkLayout(page: Page, context: string) {
  const errors = await page.evaluate(async () => {
    await document.fonts.ready;
    const problems: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) problems.push("page scrolls sideways");

    const containers = [
      ".header-row",
      ".card-info",
      ".filters",
      ".history",
      ".stat-row",
      ".stats-table",
      ".roster-heading",
      ".match-header",
      ".players",
      ".versus",
      ".match-buttons",
      ".play-area",
      ".felt",
      ".score-rows b",
      ".modal-body",
      ".choices",
      ".game-list",
      ".table-actions",
      ".rack",
      ".card-rack",
      ".lanes",
      ".reserve",
      ".tableau",
      ".mine-bar",
      ".president",
      ".casino",
      ".scoreline",
    ];

    for (const element of document.querySelectorAll<HTMLElement>(containers.join(","))) {
      if (element.clientWidth + 2 < element.scrollWidth)
        problems.push("overflow in " + (element.className || element.tagName));
    }

    const groups = [
      ".brand, nav, .utilities",
      ".players, .play-area",
      ".match-header h1, .match-header button",
      ".versus, .turn, .match-buttons",
      ".tally",
      ".seat, .slot, .caption, .up-card, .pass-slots",
      ".card-info strong, .play-dot",
      ".choices strong, .choices .mini-bot > .lucide",
    ];

    for (const group of groups) {
      const boxes = Array.from(document.querySelectorAll(group), (el) => el.getBoundingClientRect());

      for (const [i, a] of boxes.entries()) {
        for (const b of boxes.slice(i + 1)) {
          const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);

          if (x > 1 && y > 1) problems.push("overlap in " + group);
        }
      }
    }

    return problems;
  });

  expect.soft(errors, context).toEqual([]);
}

test.describe("responsive layout", () => {
  test.use({ reducedMotion: "reduce" });

  test("library, roster, stats and dialogs fit phones, landscape and desktop", async ({ page }) => {
    await library(page);
    await expect(page.locator(".game-card")).toHaveCount(games.length);

    await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));

    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [741, 390],
      [801, 600],
      [1121, 800],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      await checkLayout(page, "library " + width);
    }

    await page.setViewportSize({ width: 320, height: 568 });
    await page.locator(".rps-card .pick-game").click();
    await checkLayout(page, "opponent picker");
    await button(page, "Close").click();
    await button(page, "Bots").click();
    await checkLayout(page, "bot roster");
    await button(page, "Challenge Sprout").click();
    await checkLayout(page, "game picker");
    await button(page, "Close").click();
    await button(page, "Stats").click();
    await checkLayout(page, "stats");
    const filter = page.getByRole("combobox", { name: "Filter by opponent" });

    // Allow room for the native dropdown arrow and both paddings.
    expect(await filter.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(100);

    await button(page, "Player profile").click();
    await checkLayout(page, "profile editor");
  });

  for (const id of ["checkers", "four", "tic", "chess", "reversi", "mancala", "boxes", "minesweeper"]) {
    test(`the full ${id} board stays visible when a phone rotates`, async ({ page }) => {
      await library(page);
      await page.setViewportSize({ width: 375, height: 667 });
      await page.locator("." + id + "-card .pick-game").click();
      if (id !== "minesweeper") await button(page, "Start game").click();
      const board = page.locator(".board, .paper, .kalah");

      await expect(board).toBeVisible();

      for (const [width, height] of [
        [375, 667],
        [667, 375],
        [320, 568],
        [568, 320],
        [844, 390],
      ] as const) {
        await page.setViewportSize({ width, height });
        const context = `${id} ${width}×${height}`;
        await checkLayout(page, context);

        await expect(board, context).toBeInViewport({ ratio: 0.99 });
        await expect(button(page, "Restart"), context).toBeInViewport({ ratio: 0.99 });

        const bounds = await board.boundingBox();
        expect(bounds!.width, context).toBeGreaterThanOrEqual(width < height ? 250 : 220);
      }
    });
  }

  // Separate categories so slow browser runs don't share one timeout across the whole library.
  for (const [category, group] of Map.groupBy(games, (game) => game.category)) {
    for (const width of [320, 390, 841, 1366]) {
      test(`${category} games fit at ${width}px with the longest player name`, async ({ page }) => {
        test.setTimeout(60_000);
        await page.setViewportSize({ width, height: width === 841 ? 420 : 800 });
        await library(page);
        await setName(page, "WWWWWWWWWWWWWWWW");

        for (const game of group) {
          await page.locator("." + game.id + "-card .pick-game").click();

          if (!isSolo(game.id)) {
            await page.locator(".choices").getByText("Sprout").click();
            await button(page, "Start game").click();
          }

          await expect(page.locator(".match-header h1")).toHaveText(game.title);
          await expect(button(page, "Restart")).toBeVisible();

          await checkLayout(page, game.title + " " + width);
          await page.getByRole("navigation").getByText("Games").click();
        }
      });
    }
  }
});

test("Hearts selection badges clear the heading and both rows on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openMatch(page, "Hearts");
  const cards = page.locator(".card-rack button");
  await cards.first().click();
  await cards.nth(8).click();

  await expect(cards.nth(8)).toHaveAttribute("aria-pressed", "true");

  await page.locator(".card-rack").evaluate(async (el) => {
    await Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished));
  });

  const gaps = await cards.evaluateAll((nodes) => {
    const rect = (i: number) => nodes[i]!.getBoundingClientRect();
    const badgeTop = (i: number) => rect(i).top + parseFloat(getComputedStyle(nodes[i]!, "::after").top);
    const heading = document.querySelector(".hand-title:has(+ .card-rack)")!;

    return [
      badgeTop(0) - heading.getBoundingClientRect().bottom,
      badgeTop(8) - rect(1).bottom,
      rect(1).left - rect(0).right,
    ];
  });

  for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(7);
});

test("nine rounds of Rock Paper Scissors stay inside the results strip on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let match = startRps();

  for (const botSign of [2, 0, 0, 2, 0, 0, 1, 1, 0]) {
    match = resolveThrow(throwSign(match, 0), botSign);
  }

  const profile = newProfile();
  profile.saves["rps-1"] = { state: match, bot: 1 };
  await restoreProfile(page, profile);
  await page.locator(".rps-card .resume").click();
  await button(page, "Resume game").click();

  await expect(page.locator(".history span")).toHaveCount(9);
  await expect(page.locator(".history span")).toHaveText(["W", "T", "T", "W", "T", "T", "L", "L", "T"]);

  await checkLayout(page, "round history");
});

test("Euchre keeps the start button visible and both bidding choices together on phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await library(page);
  await page.locator(".euchre-card .pick-game").click();
  const start = button(page, "Start game");

  await expect(start).toBeInViewport({ ratio: 0.99 });

  await start.click();
  await expect(page.locator(".card-rack button")).toHaveCount(5);

  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    const order = await page.getByRole("button", { name: /Order up/ }).boundingBox();
    const pass = await button(page, "Pass").boundingBox();

    expect(Math.abs(pass!.y - order!.y)).toBeLessThan(2);
    expect(pass!.x - (order!.x + order!.width)).toBeGreaterThanOrEqual(7);

    const cards = await page
      .locator(".card-rack button")
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect()));

    expect(cards.every((c) => c.width >= 46 && c.top === cards[0]!.top)).toBe(true);
  }

  await expect(page.locator(".card-rack")).toBeInViewport({ ratio: 0.99 });
});

test("Mobile match controls leave room for a thumb without shrinking the board", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openMatch(page, "Checkers");
  const help = await button(page, "How to play").boundingBox();

  expect(Math.min(help!.width, help!.height)).toBeGreaterThanOrEqual(44);

  const undo = await button(page, "Undo").boundingBox();
  const restart = await button(page, "Restart").boundingBox();
  expect(Math.min(undo!.height, restart!.height)).toBeGreaterThanOrEqual(42);
  expect(restart!.x - undo!.x - undo!.width).toBeGreaterThanOrEqual(10);
  expect((await page.locator(".board").boundingBox())!.width).toBeGreaterThanOrEqual(350);
});

test("Five Dice puts Roll below five large dice on narrow phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openMatch(page, "Five Dice");
  await button(page, "Roll dice · 3").click();

  // Each new die scales up during the roll. Measure its final tap area.
  await page.locator(".roll-bar").evaluate(async (bar) => {
    await Promise.all(bar.getAnimations({ subtree: true }).map((animation) => animation.finished));
  });

  const dice = await page.locator(".die").evaluateAll((items) => items.map((el) => el.getBoundingClientRect()));
  expect(dice).toHaveLength(5);
  expect(dice.every((d) => d.width >= 42 && d.y === dice[0]!.y)).toBe(true);

  const roll = await button(page, "Roll again · 2").boundingBox();
  expect(roll!.y - dice[0]!.bottom).toBeGreaterThanOrEqual(10);

  await checkLayout(page, "dice controls on a small phone");
});
