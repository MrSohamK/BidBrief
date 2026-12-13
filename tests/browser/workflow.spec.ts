import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { companyClause, fictionalPdf, tenderClause, textPage } from "../fictional-pdf";

const pass = "Fictional-test-password-123!";
const newPassword = "Fictional-reset-password-456!";
const port = Number(process.env.BIDBRIEF_TEST_PORT || 3100);
const mailpit = process.env.BIDBRIEF_MAILPIT || "http://127.0.0.1:54324";
const emailFor = (label: string) => `fictional-${label}-${crypto.randomUUID()}@example.test`;

async function emailLink(request: APIRequestContext, email: string, subject: RegExp) {
  let link = "";
  await expect.poll(async () => {
    const list = await request.get(`${mailpit}/api/v1/messages`);
    const { messages } = await list.json() as { messages: { ID: string; To: { Address: string }[]; Subject: string }[] };
    const message = messages?.find(item => item.To.some(address => address.Address === email) && subject.test(item.Subject));
    if (!message) return "";
    const content = await request.get(`${mailpit}/api/v1/message/${message.ID}`);
    const { HTML } = await content.json() as { HTML: string };
    link = HTML?.match(/href="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&") ?? "";
    return link;
  }, { timeout: 15_000 }).toContain("/verify");
  return link;
}

async function signUp(page: Page, request: APIRequestContext, email: string) {
  await page.goto("/signup");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(pass);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByText("Check your email to confirm your account.", { exact: false })).toBeVisible();
  await page.goto(await emailLink(request, email, /confirm/i));
  await expect(page.getByRole("heading", { name: "Company profile", exact: true })).toBeVisible();
}

async function upload(page: Page, filename: string, pdf: Uint8Array) {
  await page.getByLabel("Choose PDF", { exact: true }).setInputFiles({ name: filename, mimeType: "application/pdf", buffer: Buffer.from(pdf) });
  await page.getByRole("button", { name: "Upload PDF", exact: true }).click();
}

test("an MSME can analyse PDFs, verify evidence, cite a tender, export a report, and regain access", async ({ page, request, browser }) => {
  const email = emailFor("company");
  await signUp(page, request, email);
  await page.getByLabel("Company name").fill("Fictional Engineering MSME");
  await page.getByRole("button", { name: "Save company profile" }).click();
  await expect(page.getByText("Company profile saved.", { exact: false })).toBeVisible();

  await page.goto("/documents?upload=1");
  await page.getByLabel("Document category").selectOption("Financial statement");
  await page.route("**/storage/v1/object/bidbrief-pdfs/**", async route => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fulfill({ status: 503, headers: { "Access-Control-Allow-Origin": "*" }, json: { message: "Fixture storage outage." } });
  });
  await upload(page, "Fictional financial statement.pdf", fictionalPdf([textPage(companyClause)]));
  await expect(page.getByText("The PDF could not be uploaded to private storage.", { exact: false })).toBeVisible();
  await page.unroute("**/storage/v1/object/bidbrief-pdfs/**");
  await page.route("**/api/documents", route => route.fulfill({ status: 503, json: { error: "The upload could not be registered. Try again." } }));
  await page.getByRole("button", { name: "Upload PDF", exact: true }).click();
  await expect(page.getByText("The upload could not be registered. Try again.", { exact: true })).toBeVisible();
  await page.unroute("**/api/documents");
  await page.getByRole("button", { name: "Upload PDF", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Fictional financial statement.pdf" })).toBeVisible();
  const companyDocUrl = page.url();
  const signed = await page.request.post("/api/documents", { data: { action: "open", id: new URL(companyDocUrl).pathname.split("/").at(-1) } });
  expect(signed.ok()).toBe(true);
  const original = await request.get((await signed.json()).url);
  expect((await original.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await request.post(`http://127.0.0.1:${port + 1}/fixture/fail`, { data: { failure: "rate" } });
  await page.getByRole("button", { name: "Start analysis" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Gemini’s rate limit" })).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Resume analysis" }).click();
  await expect(page.getByText(companyClause, { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Verify fact" }).click();
  await expect(page.getByText("Verified", { exact: true })).toBeVisible();

  await page.goto("/tenders/new");
  await upload(page, "Fictional district tender.pdf", fictionalPdf([
    textPage("Fictional tender package for testing only."),
    textPage("Tender title: Fictional district procurement tender.", "Bid submission closes on 20/12/2027 at 3:00 PM IST.", tenderClause),
  ]));
  await expect(page.getByRole("button", { name: "Start analysis" })).toBeVisible();
  await page.getByRole("button", { name: "Start analysis" }).click();
  await expect(page.getByRole("heading", { name: "Fictional district procurement tender" })).toBeVisible({ timeout: 30_000 });
  const tenderUrl = page.url();
  await page.getByRole("link", { name: "Ask tender" }).click();
  await page.getByRole("button", { name: "What is the minimum annual turnover required?" }).click();
  await expect(page.getByText(tenderClause, { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("PDF page 2", { exact: true })).toBeVisible();

  await request.post(`http://127.0.0.1:${port + 1}/fixture/fail`, { data: { failure: "embedding" } });
  await page.getByLabel("Ask a question about this tender").fill("Show the turnover clause.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Used keyword retrieval for this answer.")).toBeVisible();

  await request.post(`http://127.0.0.1:${port + 1}/fixture/fail`, { data: { failure: "invalid_citation" } });
  await page.getByLabel("Ask a question about this tender").fill("What is the turnover minimum for this tender?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("The information is not available in the uploaded document.")).toBeVisible();
  await expect(page.getByText("PDF page 99")).toHaveCount(0);

  await page.getByRole("link", { name: "Bid readiness" }).click();
  await page.getByRole("button", { name: "Run readiness check" }).click();
  await expect(page.getByText("MEETS", { exact: true })).toHaveCount(2);
  await page.getByRole("link", { name: "View report" }).click();
  await expect(page.getByRole("heading", { name: "Requirements met" })).toBeVisible();
  await expect(page.getByText("1 extracted requirement assessed.", { exact: true })).toBeVisible();
  const pdf = await page.pdf({ path: test.info().outputPath("readiness.pdf"), format: "A4", printBackground: true });
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to BidBrief" })).toBeVisible();

  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await expect(page.getByLabel("Email address")).toHaveValue(email);
  await page.getByRole("button", { name: "Send recovery link" }).click();
  await expect(page.getByText("If the address is registered, a recovery email will arrive shortly.", { exact: false })).toBeVisible();
  await page.goto(await emailLink(request, email, /reset/i));
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("link", { name: "Fictional district procurement tender" }).first()).toBeVisible();

  const other = await browser.newPage();
  await signUp(other, request, emailFor("unrelated"));
  await other.getByLabel("Company name").fill("Fictional Unrelated MSME");
  await other.getByRole("button", { name: "Save company profile" }).click();
  await expect(other.getByText("Company profile saved.", { exact: false })).toBeVisible();
  expect((await other.goto(tenderUrl))?.status()).toBe(404);
  expect((await other.goto(companyDocUrl))?.status()).toBe(404);
  await other.close();

  await page.goto(companyDocUrl);
  await page.getByRole("link", { name: "Replace PDF" }).click();
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "Fictional replacement financial statement.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(fictionalPdf([textPage(companyClause)])),
  });
  await page.getByRole("button", { name: "Replace document" }).click();
  await expect(page.getByRole("heading", { name: "Fictional replacement financial statement.pdf" })).toBeVisible();
  const replacementUrl = page.url();
  expect((await page.goto(companyDocUrl))?.status()).toBe(404);
  await page.goto(tenderUrl + "?tab=readiness");
  await expect(page.getByText("Company evidence has changed.", { exact: false })).toBeVisible();
  await page.goto(replacementUrl);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No company documents" })).toBeVisible();

  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "No tenders to display" })).toBeVisible();
  await page.getByRole("button", { name: "End guest session" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to BidBrief" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Fictional district procurement tender", exact: true })).toBeVisible();
});
