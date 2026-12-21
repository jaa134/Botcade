import { button, expect, test } from "./fixtures";

test("a keyboard player enters the chessboard once and keeps their place through a bot turn", async ({ page }) => {
  await page.goto("/#chess-2");
  const board = page.getByRole("group", { name: "Chess board" });
  await button(page, "Restart").focus();
  await page.keyboard.press("Tab");

  await expect(button(page, "a8 black Rook")).toBeFocused();

  await page.keyboard.press("End");
  await expect(button(page, "h1 white Rook")).toBeFocused();

  for (const key of ["ArrowUp", "ArrowLeft", "ArrowLeft", "ArrowLeft"]) await page.keyboard.press(key);

  await expect(button(page, "e2 white Pawn")).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");

  await expect(button(page, "e4 white Pawn")).toBeEnabled();
  await expect(button(page, "e4 white Pawn")).toBeFocused();
  await expect(board.locator('button[tabindex="0"]')).toHaveCount(1);

  await page.keyboard.press("Shift+Tab");
  await expect(button(page, "Restart")).toBeFocused();
});

for (const [hash, name] of [
  ["checkers-2", "Checkers board"],
  ["four-2", "Four in a Row board"],
  ["tic-2", "Tic-Tac-Toe board"],
  ["minesweeper", "Mine field"],
  ["boxes-2", "Dots and Boxes board"],
  ["reversi-2", "Reversi board"],
  ["mancala-2", "Mancala board"],
  ["fleet-2", "Your grid"],
] as const) {
  test(name + " has one tab stop and skips unavailable cells", async ({ page }) => {
    await page.goto("/#" + hash);
    const board = page.getByRole("group", { name });
    const stop = board.locator('button[tabindex="0"]');

    await expect(stop).toHaveCount(1);

    await stop.focus();
    const first = await stop.getAttribute("aria-label");
    await page.keyboard.press("ArrowRight");

    await expect(stop).not.toHaveAttribute("aria-label", first!);
    await expect(stop).toBeEnabled();
    await expect(stop).toBeFocused();

    await page.keyboard.press("Home");
    await expect(stop).toHaveAttribute("aria-label", first!);

    await page.keyboard.press("Tab");
    await expect(board.locator(":focus")).toHaveCount(0);
  });
}

test("Escape dismisses rules and restores focus to the opener", async ({ page }) => {
  await page.goto("/#checkers-2");
  const opener = button(page, "How to play");
  await opener.focus();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("dialog")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});
