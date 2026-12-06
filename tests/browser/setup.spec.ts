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

test("guests can review a tender, try cited Q&A, and run a sample readiness check", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/signup");
  await expect(page.getByRole("link", { name: "Continue as guest" })).toHaveAttribute("href", "/demo");

  await page.goto("/login");
  await page.getByRole("link", { name: "Continue as guest" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByText("Guest workspace.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Open sample tender" }).click();
  await expect(page.getByRole("heading", { name: "Eligibility and submission requirements" })).toBeVisible();
  await page.getByRole("link", { name: "Ask tender", exact: true }).click();
  await page.getByRole("button", { name: "How much annual turnover is required?" }).click();
  await expect(page.locator(".chat-answer")).toContainText("PDF page 5");
  await expect(page.locator(".chat-answer")).toContainText("INR 50 lakh");

  await page.getByRole("link", { name: "Bid readiness", exact: true }).click();
  await expect(page.getByRole("link", { name: "View report" })).toHaveCount(0);
  await page.getByRole("button", { name: "Run readiness check" }).click();
  for (const result of ["MEETS", "DOES NOT MEET", "NEEDS VERIFICATION", "NOT PROVIDED"]) {
    const count = page.locator(".readiness-summary > div").filter({ has: page.getByText(result, { exact: true }) });
    await expect(count.locator("strong")).toHaveText("1");
  }
  await page.getByRole("link", { name: "View report" }).click();
  await expect(page.getByRole("button", { name: "Print / save PDF" })).toBeVisible();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Company evidence" }).click();
  await expect(page.getByRole("heading", { name: "Company evidence", level: 1 })).toBeVisible();
  await expect(page.getByText("₹62 lakh in FY 2025–26")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("link", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/signup$/);
});
