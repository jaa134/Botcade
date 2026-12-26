import { playChess, startChess } from "../../app/games/chess/rules";
import { newProfile } from "../../lib/profile";
import { button, expect, expectBotReply, observeWorkerReplies, openMatch, restoreProfile, test } from "./fixtures";

const openings = [
  { title: "Chess", moves: ["e2 white Pawn", "e4"], result: "e4 white Pawn" },
  { title: "Checkers", moves: ["a3 coral piece", "b4"], result: "b4 coral piece" },
  { title: "Four in a Row", moves: ["Column 4 row 1 empty"], result: "Column 4 row 6 coral" },
  { title: "Tic-Tac-Toe", moves: ["Square 5 empty"], result: "Square 5 X" },
  { title: "Dots & Boxes", moves: ["Draw A1 to B1"], result: "Purple A1 to B1" },
  { title: "Reversi", moves: ["Place black disc on d3"], result: "Black d3" },
  { title: "Mancala", moves: ["Your pit 1, 4 stones"], result: "Your pit 1, 0 stones" },
];

for (const { title, moves, result } of openings) {
  test(title + " plays a move, receives a bot response and undoes the entire turn", async ({ page }) => {
    await openMatch(page, title);
    const replies = await observeWorkerReplies(page);
    const undo = button(page, "Undo");

    await expect(undo).toBeDisabled();

    for (const name of moves) await button(page, name).click();

    await expect(button(page, result)).toBeVisible();
    await expectBotReply(page);
    await expect(page.locator(".turn h2")).toHaveText("Your turn");
    await expect(undo).toBeEnabled();

    const game = new URL(page.url()).hash.slice(1).split("-")[0];
    const movesFromWorker = await replies();
    expect(movesFromWorker.length).toBeGreaterThan(0);
    for (const state of movesFromWorker) expect(state?.id).toBe(game);
    expect(movesFromWorker.at(-1)?.turn).toBe(1);

    await undo.click();
    await expect(undo).toBeDisabled();
    await expect(button(page, moves[0]!)).toBeEnabled();
    await expect(button(page, result)).toHaveCount(0);
  });
}

test("Mancala grants a bonus move before the bot acts", async ({ page }) => {
  await openMatch(page, "Mancala");
  await button(page, "Your pit 3, 4 stones").click();

  await expect(page.locator(".turn h2")).toHaveText("Bonus turn");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(button(page, "Your store, 1 stone")).toBeVisible();
  await expect(page.locator(".mancala button:enabled")).toHaveCount(5);

  await button(page, "Undo").click();
  await expect(page.locator(".mancala button:enabled")).toHaveCount(6);
});

test("rules pause a pending bot and undo cancels the next reply", async ({ page }) => {
  await openMatch(page, "Tic-Tac-Toe");

  // Advance the application clock without relying on a real-time sleep.
  await page.clock.install();
  await button(page, "Square 1 empty").click();
  await button(page, "How to play").click();
  await page.clock.fastForward(2000);

  await expect(page.locator(".turn h2")).toHaveText("Byte is thinking…");

  await button(page, "Got it").click();
  await expect(page.locator(".tic button:enabled")).toHaveCount(7);

  await page.locator(".tic button:enabled").first().click();
  await button(page, "Undo").click();
  await page.clock.fastForward(2000);

  await expect(page.locator(".tic button:enabled")).toHaveCount(7);
});

test("Five Dice restores a held die and records one score for each player", async ({ page }) => {
  await openMatch(page, "Five Dice");
  await button(page, "Roll dice · 3").click();
  const first = page.locator(".die").first();
  await first.click();
  const face = await first.getAttribute("aria-label");
  await page.reload();

  await expect(first).toHaveAttribute("aria-pressed", "true");

  await button(page, "Roll again · 2").click();
  await expect(first).toHaveAttribute("aria-label", face!);

  await button(page, "Roll again · 1").click();
  await expect(button(page, "Roll again · 0")).toBeDisabled();

  await page.locator(".score-rows button").filter({ hasText: "Any roll" }).click();
  await expectBotReply(page);
  await expect(button(page, "Roll dice · 3")).toBeEnabled();

  for (const side of ["first", "last"]) {
    const values = await page.locator(".score-rows button b:" + side + "-of-type").allTextContents();
    expect(values.filter((v) => v !== "—")).toHaveLength(1);
  }
});

test("a reload during a paused bot turn resumes exactly one reply", async ({ page }) => {
  await openMatch(page, "Four in a Row");
  await button(page, "Column 3 row 1 empty").click();
  await button(page, "How to play").click();

  await expect(page.locator(".turn h2")).toHaveText("Byte is thinking…");

  await page.reload();
  await expect(page.locator(".turn h2")).toHaveText("Your turn");
  await expect(button(page, "Column 3 row 6 coral")).toBeVisible();
  await expect(page.locator(".four .disc.p2")).toHaveCount(1);
  await expect(button(page, "Undo")).toBeDisabled();
});

test("a returning chess player can cancel promotion and choose a knight", async ({ page }) => {
  const state = ["a4", "h5", "a5", "h4", "a6", "h3", "axb7", "hxg2"].reduce(playChess, startChess());
  const profile = newProfile();

  profile.saves["chess-2"] = { bot: 2, state };
  await restoreProfile(page, profile);
  await page.locator(".chess-card .pick-game").click();
  await button(page, "Resume game").click();
  await button(page, "b7 white Pawn").click();
  await button(page, "a8 black Rook").click();
  const modal = page.getByRole("dialog", { name: "Promote your pawn" });

  await expect(modal.locator(".promote button")).toHaveCount(4);

  await button(page, "Close").click();
  await expect(button(page, "b7 white Pawn")).toBeVisible();

  await button(page, "a8 black Rook").click();
  await modal.getByRole("button", { name: "Knight" }).click();
  await expect(button(page, "a8 white Knight")).toBeVisible();

  await button(page, "Undo").click();
  await expect(button(page, "b7 white Pawn")).toBeVisible();
  await expect(button(page, "a8 black Rook")).toBeVisible();
});
