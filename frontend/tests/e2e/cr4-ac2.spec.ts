import { expect, test } from "@playwright/test";
import { TUESDAY_10AM, evictionPlan, fillUntilUpload, fixTime, plusDays, resetApp, reviewAndSubmit, startForm } from "./helpers";

// Feature 002 (specs/002-cr4-off-device-privacy):
// AC-2 / FR-028 / SC-011 — after submission, no app route, reload, Back,
// in-tab hash navigation, or back-forward cache restore shows the answers,
// the document name, or the confirmation number to the next user of the
// device. The staff list shows the sign-in gate and zero rows.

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

async function expectPageIsClean(page: import("@playwright/test").Page, confirmationNumber: string, where: string) {
  const text = await page.locator("body").innerText();
  const haystack = text.toLowerCase();
  const needles = [SENTINEL_FILE.toLowerCase(), "4321", "2026-11-02", plusDays(TUESDAY_10AM, COURT_DAYS).toLowerCase(), confirmationNumber.toLowerCase(), "we have your request"];
  for (const n of needles) {
    expect(haystack, `${where} should not contain "${n}"`).not.toContain(n);
  }
  await expect(page.getByTestId("staff-row"), `${where} should show no staff rows`).toHaveCount(0);
}

test("FR-028 / SC-011 AC-2 Back, reload, in-tab hash navigation, and bfcache do not re-reveal the submitted answers", async ({ page }) => {
  await fixTime(page, TUESDAY_10AM);
  await resetApp(page);
  await startForm(page);
  await fillUntilUpload(page, scenario);
  const upload = page.getByTestId("upload-step");
  await upload.locator('input[type="file"]').first().setInputFiles({ name: SENTINEL_FILE, mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await reviewAndSubmit(page);
  const confirmationNumber = (await page.getByTestId("confirmation-number").textContent())!.trim();

  // 1. Browser Back until it stops changing the URL.
  for (let i = 0; i < 10; i++) {
    const before = page.url();
    await page.goBack({ waitUntil: "load" }).catch(() => undefined);
    if (page.url() === before) break;
  }
  await expectPageIsClean(page, confirmationNumber, "after Back");

  // 2. In-tab hash navigation to every app route, no reload.
  for (const hash of ["#/", "#/confirmation", "#/staff"]) {
    await page.evaluate((h) => {
      window.location.hash = h;
    }, hash);
    await page.waitForTimeout(100);
    await expectPageIsClean(page, confirmationNumber, `after hash=${hash}`);
  }

  // 3. Direct navigation plus reload on each app route.
  for (const route of ["/#/", "/#/confirmation", "/#/staff", "/#/account"]) {
    await page.goto(route);
    await page.reload();
    await expectPageIsClean(page, confirmationNumber, `after reload at ${route}`);
  }

  // 4. Simulated back-forward cache restore.
  await page.goto("/#/confirmation");
  await page.reload();
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await page.waitForTimeout(100);
  await expectPageIsClean(page, confirmationNumber, "after bfcache restore");
});
