import { legacyStorageKey, type Profile } from "../../lib/profile";
import { expect, test as base, type Page } from "@playwright/test";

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
}
