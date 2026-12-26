import { button, clickInPlace, expect, expectBotReply, observeWorkerReplies, openMatch, test } from "./fixtures";

test("Gameplay speed persists, slows a real reply and can change during a match", async ({ page }) => {
  await openMatch(page, "Tic-Tac-Toe");
  await button(page, "Settings").click();
  const speed = page.getByRole("group", { name: "Gameplay speed" });
  const slow = speed.getByRole("radio", { name: /slow/i });
  const fast = speed.getByRole("radio", { name: /fast/i });

  await expect(speed.getByRole("radio", { name: /normal/i })).toBeChecked();
  await slow.check();
  await button(page, "Close").click();
  await page.reload();
  await expect(button(page, "Square 1 empty")).toBeEnabled();
  await button(page, "Settings").click();
  await expect(slow).toBeChecked();
  await button(page, "Close").click();

  const start = await page.evaluate(() => performance.now());
  await button(page, "Square 1 empty").click();
  await expectBotReply(page);
  expect((await page.evaluate(() => performance.now())) - start).toBeGreaterThanOrEqual(1750);
  await expect(page.locator(".tic button:enabled")).toHaveCount(7);

  await page.locator(".tic button:enabled").first().click();
  await expect(page.getByRole("progressbar", { name: "Byte is thinking…" })).toBeVisible();
  await button(page, "Settings").click();
  await expect(page.locator(".bot-activity")).toHaveCount(0);
  await fast.check();
  await button(page, "Close").click();

  await expect(page.locator(".tic button:enabled")).toHaveCount(5);
  await expect(page.getByRole("progressbar")).toHaveCount(0);
});

test("Ace calculates a chess reply in a real worker", async ({ page }) => {
  await openMatch(page, "Chess", "Ace");
  const replies = await observeWorkerReplies(page);

  await button(page, "e2 white Pawn").click();
  await button(page, "e4").click();
  await expectBotReply(page);

  const moves = await replies();
  expect(moves).toHaveLength(1);
  expect(moves[0]).toMatchObject({ id: "chess", turn: 1, moves: ["e4", expect.any(String)] });
  await expect(page.locator(".turn h2")).toHaveText("Your turn");
});

test("a browser without a worker completes one reply and still supports Undo", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "Worker", { value: undefined }));
  await openMatch(page, "Four in a Row");
  await button(page, "Column 4 row 1 empty").click();

  await expectBotReply(page);
  await expect(page.locator(".four .disc.p2")).toHaveCount(1);

  await button(page, "Undo").click();
  await expect(page.locator(".four .disc.p2")).toHaveCount(0);
});

test("the scorecard stays in place while a bot rolls on a short phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await openMatch(page, "Five Dice");
  await button(page, "Roll dice · 3").click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const row = page.locator(".score-rows button").last();
  const top = () => row.evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();

  await clickInPlace(row);
  const activity = page.getByRole("progressbar");
  await expect(activity).toBeInViewport();
  expect(Math.abs((await top()) - before)).toBeLessThan(2);

  const dice = await page.locator(".hand").boundingBox();
  const indicator = await activity.boundingBox();
  expect(indicator!.y).toBeGreaterThan(dice!.y + dice!.height);

  await expectBotReply(page);
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
});

test("bidding and playing a trick keep the scrolled hand under the same controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await openMatch(page, "Euchre");
  const hand = page.locator(".card-rack");
  await expect(hand.locator("button")).toHaveCount(5);
  await expect(page.locator(".scoreboard")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const top = () => hand.evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();

  await clickInPlace(page.getByRole("button", { name: /Order up/ }));
  await expectBotReply(page);
  expect(Math.abs((await top()) - before)).toBeLessThan(2);

  await clickInPlace(hand.locator("button:enabled").first());
  await expectBotReply(page);
  expect(Math.abs((await top()) - before)).toBeLessThan(2);
  await expect(button(page, "View last trick")).toBeInViewport();
});

test("a silent worker times out once and the original bot takes its turn", async ({ page }) => {
  await page.addInitScript(() => {
    class SilentWorker {
      postMessage() {
        // Accept the request without replying.
      }

      terminate() {
        document.documentElement.dataset.workerStopped = "true";
      }
    }

    Object.defineProperty(window, "Worker", { value: SilentWorker });
  });

  await openMatch(page, "Tic-Tac-Toe");
  await page.clock.install();
  await button(page, "Square 1 empty").click();
  await expect(page.getByRole("progressbar")).toBeVisible();

  await page.clock.fastForward(16_000);
  await expect(page.locator(".tic button:enabled")).toHaveCount(7);
  await expect(page.locator("html")).toHaveAttribute("data-worker-stopped", "true");
  await expect(page.getByRole("progressbar")).toHaveCount(0);

  await page.clock.fastForward(16_000);
  await expect(page.locator(".tic button:enabled")).toHaveCount(7);
  await expect(page.locator(".turn h2")).toHaveText("Your turn");
});
