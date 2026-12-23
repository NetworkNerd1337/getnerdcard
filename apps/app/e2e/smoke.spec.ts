import { expect, test } from "@playwright/test";

test("landing, login dialog, and auth redirects", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /log in or create your nerdcard/i })).toBeVisible();
  await expect(page.getByRole("img", { name: /illustrated network engineer/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create your NerdCard" })).toBeVisible();
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByRole("img", { name: /connect\. share\. network/i })).toBeVisible();
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.goto("/no-such-card-zzz");
  await expect(page.getByRole("heading", { name: /is not here/i })).toBeVisible();
});

test("a public card stays dark in the light theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("nc-theme", "light"));
  await page.goto("/e2e/card");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const card = page.locator(".card-face");
  await expect(card).toHaveCSS("background-color", "rgb(7, 24, 46)");
  await expect(card).toHaveCSS("color", "rgb(231, 242, 251)");
});
