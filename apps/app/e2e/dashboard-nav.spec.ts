import { expect, test } from "@playwright/test";

test("dashboard link and identity go home", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "webkit-iphone", "desktop sidebar only");
  await page.goto("/e2e/nav");
  const header = page.locator("header").getByRole("link", { name: "Dashboard" });
  await expect(header).toHaveAttribute("href", "/dashboard");
  const sidebar = page.locator("aside").getByRole("link", { name: "Dashboard", exact: true });
  await expect(sidebar).toBeVisible();
  await expect(sidebar).toHaveAttribute("href", "/dashboard");
  await expect(page.getByRole("link", { name: "My cards" })).toHaveCount(0);
});

test("desktop sidebar shows profile settings without opening a menu", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "webkit-iphone", "desktop sidebar only");
  await page.goto("/e2e/nav");
  const link = page.getByRole("link", { name: "Profile settings" });
  await expect(link).toBeVisible();
  const box = await link.boundingBox();
  const viewport = page.viewportSize();
  expect(box).toBeTruthy();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);
});

test("phone menu button opens the account drawer", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "webkit-iphone", "phone drawer only");
  await page.goto("/e2e/nav");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(menu).toBeVisible();
  await expect(page.locator("header").getByRole("link", { name: "Dashboard" })).toBeVisible();
  await menu.click();
  await expect(page.getByRole("dialog", { name: "Account" }).getByRole("link", { name: "Dashboard", exact: true })).toBeVisible();
  const drawer = page.getByRole("dialog", { name: "Account" });
  const link = drawer.getByRole("link", { name: "Profile settings" });
  await expect(link).toBeVisible();
  const box = await link.boundingBox();
  const viewport = page.viewportSize();
  expect(box).toBeTruthy();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual((viewport?.width ?? 0) + 1);
  expect(box!.y + box!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);
  const portaled = await drawer.evaluate((node) => node.parentElement?.parentElement === document.body);
  expect(portaled).toBe(true);
});

test("sidebar stays up at laptop widths near 1000px", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "webkit-iphone", "desktop width");
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto("/e2e/nav");
  await expect(page.getByRole("link", { name: "Profile settings" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeHidden();
});

test("phones use the menu instead of the sidebar", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "webkit-iphone", "covered by the phone drawer test");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/e2e/nav");
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeVisible();
  await expect(page.locator("aside")).toBeHidden();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(overflow).toBe(false);
});
