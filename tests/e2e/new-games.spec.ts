import {
  button,
  clickInPlace,
  expect,
  expectBotReply,
  expectSoloMove,
  library,
  observeWorkerReplies,
  openMatch,
  restoreProfile,
  test,
} from "./fixtures";
import { newProfile, soloSeat } from "../../lib/profile";
import { startBlackjack } from "../../app/games/blackjack/rules";
import { startPresident } from "../../app/games/president/rules";
import { startPatience } from "../../app/games/patience/rules";

test("Gin Rummy commits to a draw, prevents returning it and gets a reply", async ({ page }) => {
  await openMatch(page, "Gin Rummy");
  await button(page, "Take discard").click();
  const rack = page.locator(".gin-hand");

  await expect(rack.locator("button")).toHaveCount(11);
  await expect(rack.locator("button:disabled")).toHaveCount(1);

  await page.reload();
  await expect(rack.locator("button:disabled")).toHaveCount(1);

  await rack.locator("button:enabled").first().click();
  await button(page, "Discard").click();
  await expectBotReply(page);
  await expect(rack.locator("button")).toHaveCount(10);

  // A strong opening deal can let the bot knock on its very first reply.
  const draw = button(page, "Draw from stock").and(page.locator(":enabled"));
  await expect(draw.or(button(page, "Deal next hand"))).toBeVisible();
});

test("Blackjack hides the dealer’s card, doubles once and settles a hand", async ({ page }) => {
  const profile = newProfile();
  const state = startBlackjack();

  Object.assign(state, { phase: "player", turn: 1, hands: { 1: [2, 5], 2: [8, 7] }, dealer: [24, 6], stock: [3, 9] });
  profile.saves["blackjack-2"] = { bot: 2, state };
  await restoreProfile(page, profile);
  await page.locator(".blackjack-card .pick-game").click();
  await button(page, "Resume game").click();

  await expect(page.getByLabel("Face-down card")).toHaveCount(1);

  await button(page, "Double").click();
  await expectBotReply(page);
  await expect(page.locator(".lane").last()).toContainText("×2");
  await expect(button(page, "Deal next hand")).toBeVisible();
  await expect(page.locator(".lane").last()).toContainText("+2");
  await expect(page.getByLabel("Face-down card")).toHaveCount(0);

  await button(page, "Deal next hand").click();
  await expect(page.locator(".scoreline")).toContainText("Hand 2 / 5");
});

test("Oh Hell takes a bid, plays all four cards and scores the first trick", async ({ page }) => {
  await openMatch(page, "Oh Hell");
  await button(page, "Bid 0").click();
  await expectBotReply(page);
  await page.locator(".card-rack button:enabled").click();
  await expectBotReply(page);

  await expect(page.locator(".round-panel tbody tr")).toHaveCount(4, { timeout: 10000 });
  await expect(page.locator(".round-panel tbody tr").first().locator("td").first()).toHaveText("0");

  await button(page, "Deal next hand").click();
  await expect(page.locator(".card-rack button")).toHaveCount(2);
});

test("President opens with the three of clubs and restores the smaller hand", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 667 });
  const state = startPresident();
  const first = state.seat;

  [state.hands[first], state.hands[0]] = [state.hands[0]!, state.hands[first]!];
  state.seat = 0;
  state.leader = 0;
  state.turn = 1;
  const profile = newProfile();
  profile.saves["president-3"] = { bot: 3, state };
  await restoreProfile(page, profile);
  await page.goto("/#president-3");

  const replies = await observeWorkerReplies(page);
  await expect(button(page, "Pass")).toBeDisabled();
  await expect(page.locator(".scoreboard")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const play = button(page, "Play cards");
  const top = () => play.evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();

  await clickInPlace(button(page, "3 of clubs"));
  await expect(play).toBeEnabled();
  await clickInPlace(play);

  await expect(page.getByRole("progressbar", { name: "Dash is thinking…" })).toBeInViewport();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
  await expectBotReply(page);
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
  await expect(page.locator(".turn h2")).toHaveText(/Your turn|Your lead/);
  await expect(page.locator(".card-rack button")).toHaveCount(12);
  await expect(page.locator(".president > span")).not.toHaveText(/You played/);

  const seats = (await replies()).map((state) => state?.id === "president" && state.last?.seat);
  expect(seats).toEqual([1, 2, 3]);

  await page.reload();
  await expect(page.locator(".card-rack button")).toHaveCount(12);
  await expect(page.locator(".turn h2")).toHaveText(/Your turn|Your lead/, { timeout: 8500 });
});

test("Minesweeper starts solo, supports touch flags and resumes after reload", async ({ page }) => {
  await library(page);
  await button(page, "Solo").click();
  await page.locator(".minesweeper-card .pick-game").click();

  await expect(page).toHaveURL(/#minesweeper$/);
  await expect(page.locator(".mine-grid button")).toHaveCount(81);

  await button(page, "Flag").click();
  await page.locator(".mine-grid button").first().click();
  await button(page, "Reveal").click();
  await page.locator(".mine-grid button").nth(40).click();

  await expect(button(page, "Row 5 column 5, Clear")).toBeVisible();
  await expectSoloMove(page);

  await page.reload();
  await expect(button(page, "Row 1 column 1, Flagged")).toBeVisible();
  await expect(button(page, "Row 5 column 5, Clear")).toBeVisible();
  await expect(page.locator(".solo-summary")).toContainText("1 move");
});

test("FreeCell moves a card to a cell, supports undo and restores the move", async ({ page }) => {
  await page.goto("/#freecell");
  const card = page.locator(".column").first().locator(".strip").last();
  const original = await card.getAttribute("aria-label");

  await card.click();
  await button(page, "Free cell 1, empty").click();
  await expectSoloMove(page);
  const name = "Free cell 1, " + original!.split(", ")[1];

  await expect(button(page, name)).toBeVisible();

  await button(page, "Undo").click();
  await expect(button(page, "Free cell 1, empty")).toBeVisible();

  await card.click();
  await button(page, "Free cell 1, empty").click();
  await expect(button(page, name)).toBeVisible();

  await page.reload();
  await expect(button(page, name)).toBeVisible();
});

test("Klondike draws from stock, undoes, finishes a deal and tracks it only in solo stats", async ({ page }) => {
  const profile = newProfile();
  const state = startPatience("solitaire");

  state.foundations = Array.from({ length: 4 }, (_, i) => [
    i * 13 + 12,
    ...Array.from({ length: 11 }, (_, r) => i * 13 + r),
  ]);

  state.columns = [[11], [24], [37], [], [], [], []];
  state.hidden = state.columns.map(() => 0);
  state.stock = [50];
  profile.saves.solitaire = { state, bot: soloSeat };
  await restoreProfile(page, profile);
  await page.locator(".solitaire-card .pick-game").click();
  await button(page, "Draw from stock").click();

  await expect(button(page, "Waste, K of hearts")).toBeVisible();
  await expectSoloMove(page);

  await button(page, "Undo").click();
  await button(page, "Draw from stock").click();
  await button(page, "Finish").click();

  await expect(page.locator(".turn")).toContainText("You won!");
  await expect(button(page, "Change bot")).toHaveCount(0);

  await button(page, "Stats").click();
  const filter = page.getByLabel("Filter by opponent");
  await filter.selectOption({ label: "Solo" });

  await expect(page.locator(".stat-row h2")).toHaveText(["1", "1", "0"]);

  await filter.selectOption({ label: "Pip" });
  await expect(page.locator(".stat-row h2")).toHaveText(["0", "0", "0"]);
  await expect(page.locator(".stats-table")).not.toContainText("Solitaire");
});
