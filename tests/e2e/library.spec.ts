import { button, expect, library, openMatch, setName, test } from "./fixtures";

test("category filters show the right games and favorites survive a return visit", async ({ page }) => {
  await library(page);

  for (const [label, count] of [
    ["Board", 9],
    ["Cards", 9],
    ["Solo", 3],
    ["Dice & more", 2],
    ["All games", 21],
  ] as const) {
    await button(page, label).click();
    await expect(page.locator(".pick-game")).toHaveCount(count);
  }

  const favorite = button(page, "Favorite Chess");
  await favorite.click();
  await button(page, "Favorites").click();

  await expect(page.locator(".pick-game")).toHaveText(/Chess/);

  await page.reload();
  await expect(favorite).toHaveAttribute("aria-pressed", "true");

  await button(page, "Favorites").click();
  await favorite.click();
  await expect(page.getByText("No favorites yet")).toBeVisible();

  await button(page, "Browse games").click();
  await expect(page.locator(".pick-game")).toHaveCount(21);
});

test("profile, sound and hints carry into a match chosen from the bot roster", async ({ page }) => {
  await library(page);
  await setName(page, "  Archer  ");
  await button(page, "Mute sound").click();
  await button(page, "Settings").click();

  await expect(page.getByRole("switch", { name: "Sound effects" })).not.toBeChecked();

  await page.getByRole("switch", { name: "Show legal moves" }).click();
  await button(page, "Close").click();
  await page.reload();

  await expect(button(page, "Enable sound")).toBeVisible();

  await button(page, "Bots").click();
  await button(page, "Challenge Dash").click();
  await page.getByRole("dialog").getByRole("button", { name: "Chess" }).click();

  await expect(page).toHaveURL(/#chess-3$/);
  await expect(page.locator(".person strong")).toHaveText(["Archer", "Dash"]);

  await button(page, "e2 white Pawn").click();
  await expect(button(page, "e2 white Pawn")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".legal")).toHaveCount(0);

  await button(page, "Settings").click();
  await page.getByRole("switch", { name: "Show legal moves" }).click();
  await button(page, "Close").click();

  await expect(page.locator(".legal")).toHaveCount(2);
});

test("quick play opens a real table and browser back returns to the library", async ({ page }) => {
  await library(page);
  await button(page, "Quick play").click();

  await expect(page).toHaveURL(/#[a-z]+-[0-5]$/);
  await expect(page.locator(".play-area")).toBeVisible();

  await button(page, "How to play").click();
  await expect(page.getByRole("dialog").getByRole("listitem").first()).toBeVisible();

  await button(page, "Got it").click();
  await page.goBack();
  await expect(page.locator(".pick-game")).toHaveCount(21);
});

test("restart requires confirmation, clears just this pairing and does not affect stats", async ({ page }) => {
  await openMatch(page, "Tic-Tac-Toe", "Pip");
  await button(page, "Square 1 empty").click();

  await expect(page.locator(".tic button:enabled")).toHaveCount(7);

  await page.getByRole("navigation").getByText("Games").click();
  await page.locator(".tic-card .pick-game").click();
  await expect(button(page, "Resume game")).toBeVisible();

  await page.locator(".choices").getByText("Ace").click();
  await button(page, "Start game").click();
  await button(page, "Square 5 empty").click();

  await expect(page.locator(".tic button:enabled")).toHaveCount(7);

  await button(page, "Restart").click();
  await button(page, "Keep playing").click();
  await expect(button(page, "Square 5 X")).toBeVisible();

  await button(page, "Restart").click();
  await page.getByRole("dialog").getByRole("button", { name: "Restart" }).click();
  await expect(page.locator(".tic button:enabled")).toHaveCount(9);

  await page.getByRole("navigation").getByText("Games").click();
  await page.locator(".tic-card .pick-game").click();
  await button(page, "Resume game").click();

  await expect(page).toHaveURL(/#tic-0$/);
  await expect(button(page, "Square 1 X")).toBeVisible();

  await button(page, "Stats").click();
  await expect(page.locator(".stat-row h2")).toHaveText(["0", "0", "0"]);
});

test("a completed match counts once and opponent filtering survives a rematch", async ({ page }) => {
  await openMatch(page, "Tic-Tac-Toe", "Dash");
  const rematch = button(page, "Rematch");

  for (let turn = 0; turn < 5; turn++) {
    await page.locator(".tic button:enabled").first().click();
    await expect(page.locator(".tic button:enabled").first().or(rematch)).toBeVisible();

    if (await rematch.isVisible()) break;
  }

  await expect(rematch).toBeVisible();

  const outcome = await page.locator(".turn h2").innerText();
  const won = outcome === "You won!";
  const drawn = outcome === "It’s a draw";

  expect(["You won!", "Dash won", "It’s a draw"]).toContain(outcome);

  await rematch.click();
  await expect(page.locator(".tic button:enabled")).toHaveCount(9);

  await button(page, "Stats").click();
  await expect(page).toHaveURL(/#stats$/);

  await page.reload();
  const filter = page.getByLabel("Filter by opponent");
  await filter.selectOption({ label: "Ace" });

  await expect(page.locator(".stat-row h2")).toHaveText(["0", "0", "0"]);

  await filter.selectOption({ label: "Dash" });
  await expect(page.locator(".stat-row h2")).toHaveText(["1", won ? "1" : "0", drawn ? "1" : "0"]);

  const row = page.getByRole("row").filter({ hasText: "Tic-Tac-Toe" });

  await expect(row.getByRole("cell")).toHaveText([
    won ? "1" : "0",
    won || drawn ? "0" : "1",
    drawn ? "1" : "0",
    won ? "100%" : "0%",
  ]);

  await row.getByRole("button").click();
  await expect(page).toHaveURL(/#tic-3$/);
});

test("an unreadable saved profile leaves the site playable", async ({ page }) => {
  await library(page);
  await page.evaluate(() => localStorage.setItem("botcade.v1", "{"));
  await page.reload();

  await expect(page.getByRole("alert")).toBeVisible();

  await button(page, "Favorite Chess").click();
  await page.reload();
  await expect(button(page, "Favorite Chess")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("back and forward restore Mancala and Dots & Boxes across the library", async ({ page }) => {
  await page.goto("/#mancala-2");
  await expect(page.getByRole("group", { name: "Mancala board" })).toBeVisible();

  await page.getByRole("navigation").getByText("Games").click();
  await page.locator(".boxes-card .pick-game").click();
  await button(page, "Start game").click();

  await expect(page.getByRole("group", { name: "Dots and Boxes board" })).toBeVisible();

  await page.goBack();
  await expect(page.locator(".game-card")).toHaveCount(21);
  await expect(page).toHaveURL(/#games$/);

  await page.goBack();
  await expect(page.getByRole("group", { name: "Mancala board" })).toBeVisible();
  await expect(page).toHaveURL(/#mancala-2$/);

  await page.goForward();
  await expect(page.locator(".game-card")).toHaveCount(21);
  await expect(page).toHaveURL(/#games$/);

  await page.goForward();
  await expect(page.getByRole("group", { name: "Dots and Boxes board" })).toBeVisible();
  await expect(page).toHaveURL(/#boxes-2$/);
});
