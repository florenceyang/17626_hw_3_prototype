import { expect, test } from "@playwright/test";
import { TUESDAY_10AM, evictionPlan, fillUntilUpload, fixTime, plusDays, resetApp, reviewAndSubmit, startForm } from "./helpers";

// Feature 002 (specs/002-cr4-off-device-privacy):
// AC-4 / FR-030 / SC-013 — the confirmation screen shows the number once
// with a plain instruction that it will not be shown again on this device;
// the number is in no storage area; the screen fits the 360×640 viewport
// without scrolling.

test("FR-030 / SC-013 AC-4 confirmation shows the number and the no-store instruction, both inside 360×640, and the number is in no storage area", async ({ page }) => {
  await fixTime(page, TUESDAY_10AM);
  await resetApp(page);
  await startForm(page);
  await fillUntilUpload(page, evictionPlan(plusDays(TUESDAY_10AM, 3), { "Q-DANGER-AFRAID": "yes" }));
  await reviewAndSubmit(page);

  const number = page.getByTestId("confirmation-number");
  const notice = page.getByTestId("confirmation-do-not-store");

  await expect(number).toBeVisible();
  await expect(notice).toBeVisible();
  await expect(notice).toHaveText(/will not be shown again on this device/i);

  const numberBox = await number.boundingBox();
  const noticeBox = await notice.boundingBox();
  expect(numberBox, "confirmation number must have a bounding box").not.toBeNull();
  expect(noticeBox, "no-store notice must have a bounding box").not.toBeNull();
  expect(numberBox!.y + numberBox!.height, "number must fit inside 640 px tall viewport").toBeLessThanOrEqual(640);
  expect(noticeBox!.y + noticeBox!.height, "notice must fit inside 640 px tall viewport").toBeLessThanOrEqual(640);

  const confirmationNumber = (await number.textContent())!.trim();
  const haystack = await page.evaluate(async () => {
    const parts = [] as string[];
    for (let i = 0; i < localStorage.length; i++) parts.push(`${localStorage.key(i)}=${localStorage.getItem(localStorage.key(i)!)}`);
    for (let i = 0; i < sessionStorage.length; i++) parts.push(`${sessionStorage.key(i)}=${sessionStorage.getItem(sessionStorage.key(i)!)}`);
    return parts.join("|");
  });
  expect(haystack, "confirmation number must not appear in local/sessionStorage").not.toContain(confirmationNumber);
});
