import { button, expect, library, openMatch, restoreProfile, test } from "./fixtures";
import { newProfile, soloSeat } from "../../lib/profile";
import { bid, startTricks, playTrick, predictTricks, trickMoves } from "../../app/games/tricks/rules";
import { cardText } from "../../lib/games/cards";
import { startEights } from "../../app/games/eights/rules";
import { startPatience } from "../../app/games/patience/rules";

test("Euchre keeps the dealer and partner visible from bidding through a paused trick and reload", async ({ page }) => {
  await library(page);
  await button(page, "Settings").click();
  const pause = page.getByRole("switch", { name: "Pause after each trick" });

  await expect(pause).not.toBeChecked();

  await pause.click();
  await button(page, "Close").click();
  await openMatch(page, "Euchre");
  const dealer = page.locator(".ribbon .dealer-tag");

  await expect(dealer).toHaveText("Dealer · Nova");
  await expect(page.locator(".seat3 [aria-label=Dealer]")).toBeVisible();
  await expect(page.locator(".seat2")).toContainText("Partner");
  await expect(page.locator(".turn")).toContainText("Nova picks up");

  await button(page, "How to play").click();
  await expect(page.locator(".rule-goal")).toContainText("10");
  await expect(page.locator(".rule-step")).toContainText("Nova picks up");

  await button(page, "Close").click();
  await page.getByRole("button", { name: /Order up/ }).click();
  await page.locator(".card-rack button:enabled").first().click();

  await expect(button(page, "Next trick")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("progressbar")).toHaveCount(0);

  const summary = await page.locator(".caption").innerText();
  expect(summary).toMatch(/won with/);
  await expect(page.locator(".slot.winning")).toHaveCount(1);
  await expect(page.locator(".hand-facts")).toContainText(/Us 1 · Them 0|Us 0 · Them 1/);

  await page.reload();
  await expect(dealer).toHaveText("Dealer · Nova");
  await expect(page.locator(".caption")).toHaveText(summary);

  await button(page, "Next trick").click();
  await expect(page.locator(".ribbon")).toContainText("Trick 2 / 5");

  await button(page, "View last trick").click();
  await expect(page.locator(".caption")).toContainText(summary);
  await expect(page.locator(".turn h2")).toHaveText("Last trick");
});

test("Being the Euchre dealer explains picking up and discarding one of six", async ({ page }) => {
  let state = startTricks("euchre", 1);
  for (let n = 0; n < 3; n++) state = bid(state, null);
  const profile = newProfile();
  profile.saves["euchre-2"] = { bot: 2, state };
  await restoreProfile(page, profile);
  await page.goto("/#euchre-2");

  await expect(page.locator(".ribbon")).toContainText("Dealer · You");
  await expect(page.locator(".turn")).toContainText("You pick up " + cardText(state.up));

  await page.getByRole("button", { name: /Order up/ }).click();
  await expect(page.locator(".turn")).toContainText("You picked up " + cardText(state.up));
  await expect(page.locator(".card-rack button:enabled")).toHaveCount(6);

  await page.locator(".card-rack .received").click();
  await expect(page.locator(".ribbon")).toContainText("Trick 1 / 5");
  await expect(page.locator(".card-rack button")).toHaveCount(5);
});

test("Oh Hell can pause before scoring and review the final trick", async ({ page }) => {
  const profile = newProfile();
  profile.pauseAfterTrick = true;
  let state = startTricks("ohhell");
  for (const bid of [0, 0, 0, 0]) state = predictTricks(state, bid);
  for (let i = 0; i < 4; i++) state = playTrick(state, trickMoves(state)[0]!);
  profile.saves["ohhell-2"] = { bot: 2, state };
  await restoreProfile(page, profile);
  await page.goto("/#ohhell-2");

  await expect(page.locator(".trick-guide")).toContainText(/Exact bid|Hand over/);

  await button(page, "See hand scores").click();
  await expect(page.locator(".round-panel .summary")).toContainText("You bid 0");

  await page.locator(".round-panel summary").click();
  await expect(page.locator(".recap .playing-card")).toHaveCount(4);
  await expect(page.locator(".recap .won")).toHaveCount(1);

  await button(page, "Deal next hand").click();
  await expect(page.locator(".ribbon")).toContainText("Dealer · You");
});

test("Minesweeper stays in flag mode when the last flag is removed", async ({ page }) => {
  await page.goto("/#minesweeper");
  await button(page, "Flag").click();
  const corner = page.locator(".mine-grid button").first();
  await corner.click();
  await corner.click();

  await expect(button(page, "Flag")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".mine-bar strong")).toContainText("0 / 10");
  await expect(page.locator(".field")).toContainText("Switch to Reveal");
});

test("Solitaire explains which cards can start a foundation or an empty column", async ({ page }) => {
  const profile = newProfile();
  const state = startPatience("solitaire");

  state.columns = [[7], [], [], [], [], [], []];
  state.hidden = state.columns.map(() => 0);
  profile.saves.solitaire = { bot: soloSeat, state };
  await restoreProfile(page, profile);
  await page.goto("/#solitaire");
  await button(page, "Column 1, 9 of clubs").click();
  await button(page, "Clubs foundation, empty").click();

  await expect(page.locator(".patience .table-note")).toContainText("ace of clubs");

  await button(page, "Empty column 2").click();
  await expect(page.locator(".patience .table-note")).toContainText("Only a king");
});

test("Choosing a wild eight switches the prompt to suit selection and allows cancellation", async ({ page }) => {
  const state = startEights();
  state.hands[1] = [0, 13, 26, 39, 2, 9, 45];
  state.discard = [3];
  state.active = 0;
  state.hands[2] = [1, 4, 5, 7, 8, 10, 11];

  state.stock = Array.from({ length: 52 }, (_, i) => i).filter(
    (c) => ![...state.hands[1], ...state.hands[2], ...state.discard].includes(c),
  );

  const profile = newProfile();
  profile.saves["eights-2"] = { bot: 2, state };
  await restoreProfile(page, profile);
  await page.goto("/#eights-2");
  await button(page, "8 of hearts").click();

  await expect(page.locator(".turn h2")).toHaveText("Choose a suit");
  await expect(page.locator(".card-rack button:enabled")).toHaveCount(0);
  await expect(button(page, "Call Hearts")).toBeVisible();

  await button(page, "Cancel").click();
  await expect(page.locator(".turn h2")).toHaveText("Your turn");
  await expect(button(page, "2 of clubs")).toBeEnabled();
});
