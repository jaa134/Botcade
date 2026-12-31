import type { APIRequestContext } from "@playwright/test";
import { expect, test } from "./fixtures";

// Link unfurlers and home-screen shortcuts must work with the original static HTML.
test.use({ javaScriptEnabled: false });

async function pngSize(request: APIRequestContext, path: string) {
  const response = await request.get(path);
  await expect(response).toBeOK();
  expect(response.headers()["content-type"]).toContain("image/png");

  const bytes = await response.body();
  expect(bytes.toString("ascii", 12, 16)).toBe("IHDR");

  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test("shared game links have a public preview without running the app", async ({ page, request }) => {
  await page.goto("/#chess-2");
  const site = "https://botcade.jacob-alspaw.com/";
  const image = new URL("social-preview.png", site);
  const [width, height] = await pngSize(request, image.pathname);
  const og = (key: string) => page.locator(`meta[property="og:${key}"]`);

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", site);
  await expect(og("url")).toHaveAttribute("content", site);
  await expect(og("title")).toHaveAttribute("content", await page.title());
  await expect(og("image")).toHaveAttribute("content", image.href);
  await expect(og("image:width")).toHaveAttribute("content", String(width));
  await expect(og("image:height")).toHaveAttribute("content", String(height));
  await expect(og("image:alt")).toHaveAttribute("content", /Botcade/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image.href);
});

test("the static library stays visible without JavaScript", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".intro")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Game library" })).toBeVisible();
});

test("tab and home-screen icons are available at their declared sizes", async ({ page, request }) => {
  await page.goto("/");
  const link = (rel: string) => page.locator(`link[rel="${rel}"]`);

  await expect(link("icon").and(page.locator('[sizes="any"]'))).toHaveAttribute("href", "/favicon.svg");
  await expect(link("mask-icon")).toHaveAttribute("href", "/icons/pinned-tab.svg");
  await expect(link("apple-touch-icon")).toHaveAttribute("href", "/apple-touch-icon.png");
  expect(await pngSize(request, "/apple-touch-icon.png")).toEqual([180, 180]);

  for (const size of [16, 32, 48]) {
    const dimensions = `${size}x${size}`;
    const path = `/favicon-${dimensions}.png`;

    await expect(page.locator(`link[rel="icon"][sizes="${dimensions}"]`)).toHaveAttribute("href", path);
    expect(await pngSize(request, path)).toEqual([size, size]);
  }

  await expect(link("manifest")).toHaveAttribute("href", "/site.webmanifest");

  const manifest = await (await request.get("/site.webmanifest")).json();
  expect(manifest.name).toBe("Botcade");

  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: "192x192", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
    ]),
  );

  for (const { src, sizes } of manifest.icons) {
    expect((await pngSize(request, src)).join("x")).toBe(sizes);
  }
});
