import { expect, test } from "@playwright/test";

test("landing, login dialog, and auth redirects", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /log in or create your nerdcard/i })).toBeVisible();
  await expect(page.getByRole("img", { name: /illustrated network engineer/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create your NerdCard" })).toBeVisible();
  // Until the scripts have loaded, Login is a plain link to the sign-in page.
  await expect(async () => {
    await page.goto("/");
    await page.getByRole("link", { name: "Login", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Sign in" })).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=/);
  // The dev server reloads the open page when it compiles a route for the first time, which cancels a navigation.
  await expect(async () => {
    await page.goto("/no-such-card-zzz");
    await expect(page.getByRole("heading", { name: /is not here/i })).toBeVisible({ timeout: 1_000 });
  }).toPass();
});

test("Login leads to signing in without scripts", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("link", { name: "Login", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await context.close();
});

test("the not-found page keeps the light theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("nc-theme", "light"));
  await page.goto("/no-such-card-zzz");
  await expect(page.getByRole("heading", { name: /is not here/i })).toBeVisible();
  // The page starts light and React rebuilds it a moment later, so look again after that.
  await page.waitForTimeout(1_500);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("a public card stays dark in the light theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("nc-theme", "light"));
  await page.goto("/e2e/card");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const card = page.locator(".card-face");
  await expect(card).toHaveCSS("background-color", "rgb(7, 24, 46)");
  await expect(card).toHaveCSS("color", "rgb(231, 242, 251)");
});

test("a logo with a transparent background gets a plate that keeps it readable", async ({ page }) => {
  await page.goto("/e2e/profile");
  const editor = page.locator("section", { has: page.getByRole("heading", { name: "Company logo" }) });
  const choose = async (ink: string, background: string) => {
    const data = await page.evaluate(([color, fill]) => {
      const canvas = document.createElement("canvas");
      canvas.width = 300;
      canvas.height = 100;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, 300, 100);
      ctx.fillStyle = color;
      ctx.fillRect(50, 30, 200, 40);
      return canvas.toDataURL("image/png");
    }, [ink, background]);
    await editor.locator("input[type=file]").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from(data.split(",")[1], "base64") });
  };
  // A file chosen before the scripts have loaded is not noticed.
  await expect(async () => {
    await choose("#111111", "transparent");
    await expect(editor.getByLabel("White")).toBeChecked({ timeout: 1_000 });
  }).toPass();
  await choose("#ffffff", "transparent");
  await expect(editor.getByLabel("Dark")).toBeChecked();
  await choose("#ffffff", "#cc2200");
  await expect(editor.getByLabel("Dark")).toHaveCount(0);
  await expect(editor.getByRole("button", { name: "Save logo" })).toBeVisible();
});
