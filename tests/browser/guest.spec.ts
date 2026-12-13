import { expect, test, type Page } from "@playwright/test";
import { companyClause, fictionalPdf, tenderClause, textPage } from "../fictional-pdf";

async function upload(page: Page, filename: string, pdf: Uint8Array) {
  await page.getByLabel("Choose PDF").setInputFiles({ name: filename, mimeType: "application/pdf", buffer: Buffer.from(pdf) });
  await page.getByRole("button", { name: "Upload PDF", exact: true }).click();
  await expect(page.getByRole("button", { name: "Start analysis" })).toBeVisible();
}

test("guest uses the original workflow with uploaded PDFs and loses workspace data on reload", async ({ page, context }) => {
  const writes: string[] = [];
  page.on("request", request => {
    if (request.method() === "POST") writes.push(new URL(request.url()).pathname);
  });
  await page.goto("/signup");
  await expect(page.getByRole("link", { name: "Continue as guest" })).toHaveAttribute("href", "/demo");
  await page.goto("/login");
  await page.getByRole("link", { name: "Continue as guest" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Get ready for your next bid." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "No tenders to display" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Workspace" }).getByRole("link")).toHaveText(["Overview", "Tenders", "Company profile", "Documents"]);

  await page.getByRole("link", { name: "Create company profile", exact: true }).click();
  await page.getByLabel("Company name").fill("Guest Browser Test Company");
  await page.getByRole("button", { name: "Save company profile" }).click();
  await page.getByRole("link", { name: "Upload supporting documents" }).click();
  await page.getByLabel("Document category").selectOption("Financial statement");
  await upload(page, "Guest financial statement.pdf", fictionalPdf([textPage(companyClause)]));
  await page.getByRole("button", { name: "Start analysis" }).click();
  await expect(page.getByText(companyClause, { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Verify fact" }).click();
  await expect(page.getByText("Verified", { exact: true })).toBeVisible();
  const documentPath = new URL(page.url()).pathname;

  await page.locator(".topbar").getByRole("link", { name: "Upload tender" }).click();
  await upload(page, "Guest tender.pdf", fictionalPdf([
    textPage("Fictional tender package for browser tests."),
    textPage("Tender title: Fictional district procurement tender.", tenderClause),
  ]));
  await page.getByRole("button", { name: "Start analysis" }).click();
  await expect(page.getByRole("heading", { name: "Fictional district procurement tender" })).toBeVisible({ timeout: 30_000 });
  const tenderPath = new URL(page.url()).pathname;
  await page.getByRole("link", { name: "Ask tender" }).click();
  await page.getByLabel("Ask a question about this tender").fill("What is the turnover threshold?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator(".chat-answer")).toContainText(tenderClause);
  await expect(page.locator(".chat-answer")).toContainText("PDF page 2");

  await page.getByRole("link", { name: "Bid readiness" }).click();
  await page.getByRole("button", { name: "Run readiness check" }).click();
  await expect(page.locator(".readiness-summary").getByText("MEETS", { exact: true })).toBeVisible();
  await expect(page.getByText("Verified FY 2024-25 turnover", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "View report" }).click();
  await expect(page.getByRole("heading", { name: "Requirements met" })).toBeVisible();
  await page.evaluate(() => { window.print = () => { document.body.dataset.printRequested = "true"; }; });
  await page.getByRole("button", { name: "Print / save PDF" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-print-requested", "true");
  expect((await page.pdf()).subarray(0, 5).toString()).toBe("%PDF-");
  expect(writes.length).toBeGreaterThan(0);
  expect([...new Set(writes)]).toEqual(["/api/guest"]);
  expect((await context.cookies()).map(cookie => cookie.name)).toEqual(["bidbrief-guest"]);
  const blocked = await context.request.post("/api/documents", { data: { action: "delete", id: tenderPath.split("/").at(-1) } });
  expect(blocked.status()).toBe(401);

  // A second tab shares the mode cookie but starts with its own empty workspace.
  const other = await context.newPage();
  await other.goto(tenderPath);
  await expect(other.getByText("Tender unavailable", { exact: true })).toBeVisible();
  await other.close();

  await page.reload();
  await expect(page.getByText("Report unavailable", { exact: true })).toBeVisible();
  await page.goto(documentPath);
  await expect(page.getByText("Document unavailable", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Overview" }).click();
  await expect(page.getByRole("heading", { name: "No tenders to display" })).toBeVisible();
  await page.getByRole("button", { name: "End guest session" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to BidBrief" })).toBeVisible();
  expect((await context.cookies()).some(cookie => cookie.name === "bidbrief-guest")).toBe(false);
});
