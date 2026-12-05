import { expect, test } from "@playwright/test";

test("the unconfigured app displays setup and responsive navigation without sample data", async ({ page }) => {
  const exceptions: string[] = [];
  page.on("pageerror", error => exceptions.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard", exact: true })).toBeVisible();
  await expect(page.getByText("Workspace setup required.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "No tenders to display" })).toBeVisible();
  await expect(page.getByText("—", { exact: true })).toHaveCount(4);
  await page.getByRole("link", { name: "View setup guide" }).click();
  await expect(page.getByRole("heading", { name: "Connect Supabase" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Company profile" }).click();
  await expect(page.getByRole("heading", { name: "Company profile", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save company profile" })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto("/tenders/new");
  await expect(page.getByRole("button", { name: "Upload PDF" })).toBeDisabled();
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeDisabled();
  expect(exceptions).toEqual([]);
});
