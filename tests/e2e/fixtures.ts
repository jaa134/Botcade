import type { Match } from "../../lib/games";
import { legacyStorageKey, type Profile } from "../../lib/profile";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

export { expect };

export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    page.on("response", (response) => {
      if (response.status() >= 400) errors.push(response.status() + " " + response.url());
    });

    await use(page);
    expect(errors).toEqual([]);
  },
});

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

export async function pauseStartup(page: Page) {
  const start = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
}

export async function library(page: Page) {
  await page.goto("/");

  // Wait for Vue to attach handlers to the prerendered library.
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
}

export async function openMatch(page: Page, title: string, opponent = "Byte") {
  await library(page);
  await page.locator(".pick-game").filter({ hasText: title }).click();
  const picker = page.getByRole("dialog", { name: "Choose a bot" });
  await picker.getByRole("button", { name: new RegExp("^" + opponent) }).click();
  await button(page, "Start game").click();

  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
}

// Locator.click() can scroll before pointerdown. For position checks, press
// the already visible control without letting the test driver move the page.
export async function clickInPlace(control: Locator) {
  await expect(control).toBeInViewport({ ratio: 0.99 });
  const bounds = await control.boundingBox();
  if (!bounds) throw new Error("Expected a visible game control");

  await control.page().mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
}

type ObservedWindow = Window & { botReplies?: (Match | null)[] };

// Listen to real worker messages. A successful main-thread recovery would
// also move the board, so checking the final screen alone isn't enough.
export async function observeWorkerReplies(page: Page) {
  await page.evaluate(() => {
    const replies: (Match | null)[] = [];
    (window as ObservedWindow).botReplies = replies;

    window.Worker = class extends Worker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener("message", ({ data }) => replies.push(data));
      }
    };
  });

  return () => page.evaluate(() => (window as ObservedWindow).botReplies ?? []);
}

// Wait for the whole chain of replies in the live match. Reloading here would
// turn reactive selections into plain JSON and hide worker handoff failures.
export async function expectBotReply(page: Page) {
  const activity = page.getByRole("progressbar");

  await expect(activity).toBeVisible();
  await expect(activity).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator(".turn")).not.toContainText("Bot paused");
}

export async function expectSoloMove(page: Page) {
  await expect(page.locator(".solo-summary")).toContainText("1 move");
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(button(page, "Restart")).toBeEnabled();
}

export async function setName(page: Page, name: string) {
  await button(page, "Player profile").click();
  await page.getByLabel("Display name").fill(name);
  await button(page, "Save profile").click();
}

export async function restoreProfile(page: Page, profile: Profile) {
  await library(page);

  await page.evaluate(([key, json]) => localStorage.setItem(key, json), [
    legacyStorageKey,
    JSON.stringify(profile),
  ] as const);

  await page.reload();
  await expect(page.locator('main[data-ready="true"]')).toBeVisible();
  await expect(button(page, "Skip Botcade intro")).toHaveCount(0);
}
