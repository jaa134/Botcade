import { button, expect, library, test } from "./fixtures";
import { fieldKey, saveKey } from "../../lib/storage/profileStore";
import { legacyStorageKey, newProfile } from "../../lib/profile";
import { startLines } from "../../app/games/lines/rules";

test("a favorite in a second tab preserves a new FreeCell deal and updates the first tab", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await library(other);
  await page.goto("/#freecell");

  await expect(page.getByRole("heading", { name: "FreeCell", level: 1 })).toBeVisible();

  const saved = () => page.evaluate((key) => localStorage.getItem(key), saveKey("freecell"));
  const original = await saved();
  expect(original).toBeTruthy();

  await button(other, "Favorite Chess").click();
  await expect(other.locator(".freecell-card .resume")).toBeVisible();

  await page.getByRole("navigation").getByText("Games").click();
  await expect(button(page, "Favorite Chess")).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(page.locator(".freecell-card .resume")).toBeVisible();
  expect(await saved()).toBe(original);
});

test("a second tab taking a turn retires the first tab's copy of the same match", async ({ page, context }) => {
  const other = await context.newPage();

  for (const tab of [page, other]) {
    await tab.goto("/#minesweeper");
    await button(tab, "Flag").click();
  }

  await other.locator(".mine-grid button").first().click();
  await expect(page).toHaveURL(/#games$/);
  await expect(page.locator(".minesweeper-card .resume")).toBeVisible();
  await expect(other).toHaveURL(/#minesweeper$/);
});

test("legacy saves migrate once and a damaged match cannot hide its siblings", async ({ page }) => {
  await library(page);

  const legacy = {
    ...newProfile(),
    name: "Sky",
    saves: {
      "tic-2": { bot: 2, state: { id: "tic", turn: 1, result: null } },
      "four-2": { bot: 2, state: startLines("four") },
    },
  };

  await page.evaluate(([key, json]) => localStorage.setItem(key, json), [
    legacyStorageKey,
    JSON.stringify(legacy),
  ] as const);

  await page.reload();
  await expect(page.locator(".four-card .resume")).toBeVisible();
  await expect(page.locator(".tic-card .resume")).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), legacyStorageKey)).toBeNull();
  expect(await page.evaluate((key) => localStorage.getItem(key), fieldKey("name"))).toBe('"Sky"');

  await page.evaluate((key) => localStorage.setItem(key, "{"), saveKey("tic-2"));
  await page.reload();
  await expect(page.locator(".four-card .resume")).toBeVisible();

  await page.goto("/#tic-2");
  await expect(page.locator(".turn")).toContainText("Place an X");
  expect(await page.evaluate((key) => localStorage.getItem(key), saveKey("tic-2"))).toBeNull();
});

test("a quota error leaves the original profile available for migration on the next visit", async ({ page }) => {
  await library(page);
  const legacy = { ...newProfile(), name: "River", saves: { "tic-2": { bot: 2, state: startLines("tic") } } };

  await page.evaluate(([key, json]) => localStorage.setItem(key, json), [
    legacyStorageKey,
    JSON.stringify(legacy),
  ] as const);

  await page.addInitScript((stopAt) => {
    if (sessionStorage.getItem("interrupted")) return;

    const write = Storage.prototype.setItem;

    Storage.prototype.setItem = function (key, value) {
      if (key === stopAt) {
        sessionStorage.setItem("interrupted", "yes");
        throw new DOMException("Storage is full", "QuotaExceededError");
      }

      write.call(this, key, value);
    };
  }, saveKey("tic-2"));

  await page.reload();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.locator(".tic-card .resume")).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), legacyStorageKey)).toBe(JSON.stringify(legacy));

  await button(page, "Favorite Chess").click();
  await page.reload();
  await expect(button(page, "Favorite Chess")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".tic-card .resume")).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), legacyStorageKey)).toBeNull();
});
