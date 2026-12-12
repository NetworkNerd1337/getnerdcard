import { expect, test } from "@playwright/test";

test("landing, login dialog, and auth redirects", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /your network, on one card/i })).toBeVisible();
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByRole("img", { name: /connect\. share\. network/i })).toBeVisible();
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.goto("/no-such-card-zzz");
  await expect(page.getByRole("heading", { name: /is not here/i })).toBeVisible();
});
