import { expect, test } from "@playwright/test";

test("login dialog is visible inside the viewport", async ({ page }) => {
  const login = page.getByRole("link", { name: "Login", exact: true });
  const dialog = page.getByRole("dialog", { name: "Sign in" });
  await expect(async () => {
    await page.goto("/");
    await login.click();
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass();
  const email = page.getByLabel("Email");
  const password = page.getByLabel("Password");
  await expect(dialog).toBeVisible();
  await expect(email).toBeVisible();
  await expect(password).toBeVisible();
  await expect(email).toBeFocused();
  const portaled = await dialog.evaluate((node) => node.parentElement?.parentElement === document.body);
  expect(portaled).toBe(true);
  const background = await dialog.evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(background).toBe("rgb(4, 16, 31)");
  const fontSize = await email.evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  expect(fontSize).toBeGreaterThanOrEqual(16);

  const viewport = page.viewportSize();
  expect(viewport).toBeTruthy();
  for (const field of [email, password]) {
    const box = await field.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual((viewport?.width ?? 0) + 1);
    expect(box!.y + box!.height).toBeLessThanOrEqual((viewport?.height ?? 0) + 1);
  }
});
