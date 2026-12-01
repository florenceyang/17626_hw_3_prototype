import { expect, test } from "@playwright/test";
import { TUESDAY_10AM, evictionPlan, fillUntilUpload, fixTime, plusDays, resetApp, reviewAndSubmit, signInAsStaff, startForm } from "./helpers";

// Feature 002 (specs/002-cr4-off-device-privacy):
// AC-3 / FR-029 / FR-031 / SC-012 — the office receives the request on a
// different device; a failed submission loses nothing and retrying never
// produces a duplicate.

const SENTINEL_FILE = "ZZ-SENTINEL-notice.jpg";
const COURT_DAYS = 3;
const scenario = evictionPlan(plusDays(TUESDAY_10AM, COURT_DAYS), {
  "Q-NOTICE-DATE": "2026-11-02",
  "Q-DANGER-AFRAID": "yes",
  "Q-DANGER-HOME": "no",
  "Q-SUBSIDY": "none",
  "Q-HOUSEHOLD-SIZE": 17,
  "Q-HAS-INCOME": "yes",
  "Q-INCOME-AMOUNT": 4321,
});

async function submitOnce(page: import("@playwright/test").Page) {
  await fixTime(page, TUESDAY_10AM);
  await resetApp(page);
  await startForm(page);
  await fillUntilUpload(page, scenario);
  await page.getByTestId("upload-step").locator('input[type="file"]').first().setInputFiles({
    name: SENTINEL_FILE,
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
  });
  await reviewAndSubmit(page);
  return (await page.getByTestId("confirmation-number").textContent())!.trim();
}

test("FR-029 / SC-012 AC-3 normal case: a second context sees every submitted field after staff sign-in", async ({ browser }) => {
  const applicant = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, timezoneId: "America/New_York" });
  const office = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: "America/New_York" });
  try {
    const applicantPage = await applicant.newPage();
    const confirmationNumber = await submitOnce(applicantPage);

    const officePage = await office.newPage();
    await officePage.goto("/#/staff");
    await signInAsStaff(officePage);
    const row = officePage.locator(`[data-testid="staff-row"][data-confirmation="${confirmationNumber}"]`);
    await expect(row).toHaveCount(1);
    await expect(row.getByTestId("staff-urgent")).toHaveAttribute("data-urgent", "true");
    await expect(row.getByTestId("staff-urgent")).toContainText("court date");
    await expect(row.getByTestId("staff-urgent")).toContainText("danger reported");
    await expect(row.getByTestId("staff-missing")).toContainText("Eviction notice");
    await expect(row.getByTestId("staff-court")).toContainText("Reported by applicant, not verified");
    await expect(row.getByTestId("staff-unsure")).toHaveAttribute("data-count", "0");
  } finally {
    await applicant.close();
    await office.close();
  }
});

test("FR-031 / SC-012 AC-3 failure case: retry never duplicates and nothing leaks to storage after the failure", async ({ browser }) => {
  const applicant = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, timezoneId: "America/New_York" });
  const office = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: "America/New_York" });
  try {
    const applicantPage = await applicant.newPage();
    await fixTime(applicantPage, TUESDAY_10AM);
    await resetApp(applicantPage);

    // Reject the first POST to the office store with HTTP 500.
    let posts = 0;
    await applicantPage.route("**/api/office/requests", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      posts += 1;
      if (posts === 1) return route.fulfill({ status: 500, body: "boom" });
      return route.fallback();
    });

    await startForm(applicantPage);
    await fillUntilUpload(applicantPage, scenario);
    await applicantPage.getByTestId("upload-step").locator('input[type="file"]').first().setInputFiles({
      name: SENTINEL_FILE,
      mimeType: "image/jpeg",
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
    });
    await applicantPage.getByRole("button", { name: "Continue to review" }).click();
    await applicantPage.getByRole("button", { name: "Send my request" }).click();

    // Retry notice appears; storage still holds none of the answers.
    await expect(applicantPage.getByTestId("submit-error")).toBeVisible();
    const keys = await applicantPage.evaluate(() => Object.keys(localStorage));
    expect(keys).toEqual([]);

    // Second attempt succeeds. Office sees exactly one row.
    await applicantPage.getByTestId("submit-retry").click();
    await expect(applicantPage.getByTestId("confirmation-number")).toBeVisible();
    const confirmationNumber = (await applicantPage.getByTestId("confirmation-number").textContent())!.trim();

    const officePage = await office.newPage();
    await officePage.goto("/#/staff");
    await signInAsStaff(officePage);
    const row = officePage.locator(`[data-testid="staff-row"][data-confirmation="${confirmationNumber}"]`);
    await expect(row).toHaveCount(1);
  } finally {
    await applicant.close();
    await office.close();
  }
});
