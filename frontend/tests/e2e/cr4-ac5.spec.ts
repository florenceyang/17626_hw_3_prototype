import { expect, test } from "@playwright/test";
import { TUESDAY_10AM, evictionPlan, fillUntilUpload, fixTime, plusDays, resetApp, reviewAndSubmit, startForm } from "./helpers";
// (startForm waits for the first question to be visible; see helpers.ts.)

// Feature 002 (specs/002-cr4-off-device-privacy):
// AC-5 / FR-027 / SC-014 — for a logged-in applicant, the submitted
// request's answers, document metadata, dates and confirmation number are
// never stored on the device. The account record may hold only the
// nickname and a minimal status entry.

const SENTINEL_FILE = "ZZ-SENTINEL-notice.jpg";
const SCENARIO = evictionPlan(plusDays(TUESDAY_10AM, 3), {
  "Q-NOTICE-DATE": "2026-11-02",
  "Q-DANGER-AFRAID": "yes",
  "Q-DANGER-HOME": "no",
  "Q-SUBSIDY": "none",
  "Q-HOUSEHOLD-SIZE": 17,
  "Q-HAS-INCOME": "yes",
  "Q-INCOME-AMOUNT": 4321,
});

async function storageHaystack(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const parts: string[] = [];
    for (let i = 0; i < localStorage.length; i++) parts.push(`${localStorage.key(i)}=${localStorage.getItem(localStorage.key(i)!)}`);
    for (let i = 0; i < sessionStorage.length; i++) parts.push(`${sessionStorage.key(i)}=${sessionStorage.getItem(sessionStorage.key(i)!)}`);
    return parts.join("|");
  });
}

function expectNoAnswers(blob: string) {
  expect(blob, "document filename leaked").not.toContain(SENTINEL_FILE);
  expect(blob, "income amount leaked").not.toContain("4321");
  expect(blob, "notice date leaked").not.toContain("2026-11-02");
  expect(blob, "court date leaked").not.toContain(plusDays(TUESDAY_10AM, 3));
  expect(blob, "Q- key/value leaked").not.toMatch(/Q-[A-Z-]+/);
}

test("FR-027 / SC-014 AC-5 a logged-in applicant's submitted answers never touch device storage, before or after logout", async ({ page }) => {
  await fixTime(page, TUESDAY_10AM);
  await resetApp(page);

  // Create the account via the account page.
  await page.goto("/#/account");
  await page.getByTestId("nickname").fill("zztester");
  await page.getByRole("button", { name: "Create account" }).click();

  // Fill the form logged in, submit.
  await page.goto("/#/");
  await startForm(page);
  await fillUntilUpload(page, SCENARIO);
  await page.getByTestId("upload-step").locator('input[type="file"]').first().setInputFiles({
    name: SENTINEL_FILE,
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
  });
  await reviewAndSubmit(page);
  const confirmationNumber = (await page.getByTestId("confirmation-number").textContent())!.trim();

  // Storage scan while still logged in.
  let blob = await storageHaystack(page);
  expectNoAnswers(blob);
  expect(blob, "confirmation number allowed only in minimal status entry").toContain(confirmationNumber);

  // Log out via the account page.
  await page.goto("/#/account");
  await page.getByRole("button", { name: "Log out" }).click();
  blob = await storageHaystack(page);
  expectNoAnswers(blob);

  // Log back in, open account page: shows status entries only, no answers.
  await page.goto("/#/account");
  await page.getByTestId("nickname").fill("zztester");
  await page.getByRole("button", { name: "Log in" }).click();
  const accountText = await page.locator("body").innerText();
  expect(accountText, "account page must not leak answers").not.toContain(SENTINEL_FILE);
  expect(accountText, "account page must not leak income").not.toContain("4321");
  expect(accountText, "account page must not leak notice date").not.toContain("2026-11-02");
  await expect(page.getByTestId("account-status")).toContainText(confirmationNumber);
});
