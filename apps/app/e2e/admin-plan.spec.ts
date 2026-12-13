import { expect, test } from "@playwright/test";

test("subscription downgrade asks before deleting extra personas", async ({ page }) => {
  await page.goto("/e2e/admin-plan");
  const dialog = page.getByRole("dialog", { name: "Delete extra personas?" });
  await expect(async () => {
    await page.getByLabel("Subscription").selectOption("standard");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await expect(dialog).toContainText("Switching this user back to Standard will delete their additional personas beyond the original one.");
  await expect(dialog.getByRole("listitem")).toHaveText(["Consulting", "Conference"]);
  const portaled = await dialog.evaluate((node) => node.parentElement?.parentElement === document.body);
  expect(portaled).toBe(true);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
});
