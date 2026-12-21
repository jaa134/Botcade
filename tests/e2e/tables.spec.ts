import type { Locator } from "@playwright/test";
import { button, expect, openMatch, test } from "./fixtures";

function labels(items: Locator) {
  return items.evaluateAll((elements) => elements.map((el) => el.getAttribute("aria-label")));
}

test("Fleet Hunt keeps the opening layout, spends sonar once, then lets you fire", async ({ page }) => {
  await openMatch(page, "Fleet Hunt");
  const ships = page.locator(".sea .ship");

  await expect(ships).toHaveCount(9);

  const before = await labels(ships);
  await page.reload();
  await expect(ships).toHaveCount(9);
  expect(await labels(ships)).toEqual(before);

  await button(page, "Launch fleet").click();
  const target = page.getByRole("group", { name: "Target grid" });
  await expect(target.locator(".ship")).toHaveCount(0);

  await button(page, "Sonar · 1").click();
  await target.getByRole("button", { name: "A1", exact: true }).click();
  await expect(target.locator(".scanned")).toHaveCount(4);
  await expect(button(page, "Fire")).toBeEnabled();
  await expect(button(page, "Sonar · 0")).toBeDisabled();

  await target.getByRole("button", { name: "A1", exact: true }).click();
  await expect(button(page, "Fire")).toBeEnabled();
  await expect(target.getByRole("button", { name: /A1 (hit|miss)/ })).toBeDisabled();
  await expect(page.locator(".shot").first()).toContainText(/You · A1 · (Hit|Miss)/);
  await expect(page.locator(".shot").last()).toContainText("Byte · ");
});

test("Dominoes restores the rack, plays a tile and shows the bot reply", async ({ page }) => {
  await openMatch(page, "Dominoes");
  const rack = page.locator(".rack button");

  await expect(rack).toHaveCount(7);

  const before = await labels(rack);
  await page.reload();
  await expect(rack).toHaveCount(7);
  expect(await labels(rack)).toEqual(before);

  // A non-double leaves two numbers to match, so a bot reply is guaranteed.
  const index = before.findIndex((label) => {
    const [left, right] = label!.replace("Play ", "").split("–");
    return left !== right;
  });

  await rack.nth(Math.max(0, index)).click();
  await expect(rack).toHaveCount(6);
  await expect(page.locator(".chain .domino-tile")).toHaveCount(2);
  await expect(page.locator(".ends button")).toHaveCount(2);
});

test("Crazy Eights restores the hand and handles a matching card, wild eight or draw", async ({ page }) => {
  await openMatch(page, "Crazy Eights");
  const rack = page.locator(".card-rack button");

  await expect(rack).toHaveCount(7);

  const before = await labels(rack);
  await page.reload();
  await expect(rack).toHaveCount(7);
  expect(await labels(rack)).toEqual(before);

  const playable = page.locator(".card-rack button:enabled");

  if (await playable.count()) {
    const wild = (await playable.first().getAttribute("aria-label"))!.startsWith("8 ");
    await playable.first().click();
    if (wild) await button(page, "Call Hearts").click();

    await expect(rack).toHaveCount(6);
  } else {
    await button(page, "Draw card").click();
    await expect(rack).toHaveCount(8);
  }

  await expect(page.locator(".turn h2")).toHaveText(/^(Your turn|No match)$/);
});

test("Rock Paper Scissors resolves the throw and restores both signs and score", async ({ page }) => {
  await openMatch(page, "Rock Paper Scissors");
  await button(page, "Rock").click();
  const signs = page.locator(".duel img");

  await expect(signs).toHaveCount(2);

  const reply = await signs.last().getAttribute("alt");
  const outcome = reply === "Rock" ? "T" : reply === "Paper" ? "L" : "W";
  await expect(page.locator(".history span")).toHaveText(outcome);

  await page.reload();
  await expect(signs.first()).toHaveAttribute("alt", "Rock");
  await expect(signs.last()).toHaveAttribute("alt", reply!);

  await expect(page.locator(".duel strong:last-child")).toHaveText([
    outcome === "W" ? "1" : "0",
    outcome === "L" ? "1" : "0",
  ]);
});

test("Hearts passes three cards, plays a trick and makes the last trick read-only", async ({ page }) => {
  await openMatch(page, "Hearts");
  const rack = page.locator(".card-rack button");

  await expect(rack).toHaveCount(13);

  const cards = await labels(rack);
  await page.reload();
  await expect(rack).toHaveCount(13);
  expect(await labels(rack)).toEqual(cards);

  const pass = page.getByRole("button", { name: /Pass left/ });
  await expect(pass).toBeDisabled();

  for (let i = 0; i < 3; i++) await rack.nth(i).click();

  await expect(page.locator(".pass-slots .playing-card")).toHaveCount(3);

  await pass.click();
  await expect(page.locator(".received")).toHaveCount(3);

  await page.locator(".card-rack button:enabled").first().click();
  await expect(rack).toHaveCount(12);

  await button(page, "View last trick").click();
  await expect(page.locator(".slot .playing-card")).toHaveCount(4);
  await expect(page.locator(".card-rack button:enabled")).toHaveCount(0);

  await button(page, "Back to current trick").click();
  await expect(page.locator(".card-rack button:enabled").first()).toBeVisible();
});

test("Euchre orders trump alone, sits the partner out and plays a three-card trick", async ({ page }) => {
  await openMatch(page, "Euchre");
  const rack = page.locator(".card-rack button");

  await expect(rack).toHaveCount(5);

  const cards = await labels(rack);
  await page.reload();
  await expect(rack).toHaveCount(5);
  expect(await labels(rack)).toEqual(cards);

  await page.getByRole("checkbox", { name: "Go alone" }).check();
  await page.getByRole("button", { name: /Order up/ }).click();
  await expect(page.locator(".seat2")).toContainText("Out");
  await expect(page.locator(".ribbon")).toContainText(/You called .+ alone/);

  await page.locator(".card-rack button:enabled").first().click();
  await button(page, "View last trick").click();
  await expect(page.locator(".slot .playing-card")).toHaveCount(3);
  await expect(rack).toHaveCount(4);
});
