import type { Browser, BrowserContext, Page, TestInfo } from "@playwright/test";
import {
  expect,
  test,
  TUESDAY_10AM,
  answerCurrent,
  dumpStorage,
  evictionPlan,
  fillUntilUpload,
  fixTime,
  officeRequests,
  plusDays,
  resetApp,
  staffSignIn,
  startForm,
} from "./helpers";

// T065: User Story 6 - Leave nothing behind on a shared device (P1, A4-CR-4, FR-027).
// Common conditions: the phone profile (360 × 640, touch, America/New_York), clock fixed to Tuesday 10:00,
// a fresh browser context, one request per run. Fictional sentinel values only.

const NOTICE = "2026-11-02";
const COURT = plusDays(TUESDAY_10AM, 3); // 2026-11-20
const FILE = "ZZ-SENTINEL-notice.jpg";
const SCENARIO = evictionPlan(COURT, {
  "Q-DANGER-AFRAID": "yes",
  "Q-HOUSEHOLD-SIZE": 17,
  "Q-HAS-INCOME": "yes",
  "Q-INCOME-AMOUNT": 4321,
});

/** "17" or "4321" as a whole value, not inside another number, word or confirmation number. */
const whole = (v: string) => new RegExp(`(^|[^\\w-])${v}([^\\w-]|$)`);

async function fillScenario(page: Page): Promise<void> {
  await fillUntilUpload(page, SCENARIO);
  await page.getByTestId("file-evictionNotice").setInputFiles({
    name: FILE,
    mimeType: "image/jpeg",
    buffer: Buffer.from("fictional test image"),
  });
  await expect(page.getByText(`Received: ${FILE}`)).toBeVisible();
  await page.getByRole("button", { name: "Continue to review" }).click();
  await expect(page.getByTestId("review-step")).toBeVisible();
}

/** Runs the whole scenario from the welcome screen and returns the confirmation number. */
async function submitScenario(page: Page): Promise<string> {
  await page.goto("/#/");
  await startForm(page);
  await fillScenario(page);
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByTestId("confirmation-number")).toBeVisible();
  return (await page.getByTestId("confirmation-number").textContent())!;
}

/** AC-1 search (a) to (d). `number` is null while no number has been issued yet. */
async function expectNoTraceInStorage(page: Page, number: string | null, anonymous: boolean): Promise<void> {
  const { json, localKeys } = await dumpStorage(page);
  expect(json, "file name").not.toContain(FILE);
  expect(json, "4321").not.toMatch(whole("4321"));
  expect(json, "17").not.toMatch(whole("17"));
  expect(json, "notice date").not.toContain(NOTICE);
  expect(json, "court date").not.toContain(COURT);
  expect(json, "question ids").not.toContain("Q-");
  if (number) expect(json, "confirmation number").not.toContain(number);
  if (anonymous) expect(localKeys.filter((k) => k.startsWith("lai."))).toEqual([]);
}

/** AC-2: what a person who is not staff can see on this page now. */
async function expectNothingShown(page: Page, number: string, step: string): Promise<void> {
  const text = page.url().startsWith("about:") ? "" : await page.locator("body").innerText();
  for (const v of [FILE, "ZZ-SENTINEL", NOTICE, COURT, "November 2, 2026", "November 20, 2026", number, "We have your request"]) {
    expect(text, `${step}: ${v}`).not.toContain(v);
  }
  expect(text, `${step}: 4321`).not.toMatch(whole("4321"));
  expect(text, `${step}: 17`).not.toMatch(whole("17"));
  expect(await page.getByTestId("staff-row").count(), `${step}: staff rows`).toBe(0);
}

async function officeContext(browser: Browser, testInfo: TestInfo, officeSpace: string): Promise<BrowserContext> {
  const use = testInfo.project.use;
  return browser.newContext({
    baseURL: use.baseURL,
    viewport: use.viewport,
    hasTouch: use.hasTouch,
    timezoneId: use.timezoneId,
    extraHTTPHeaders: { "x-office-space": officeSpace },
  });
}

test.beforeEach(async ({ page }) => {
  await fixTime(page, TUESDAY_10AM);
  await resetApp(page);
});

test("US6-AS1 / FR-027 / SC-010 after submitting, no storage area holds an answer, date, file name, question id or the number", async ({ page }) => {
  const number = await submitScenario(page);
  await expectNoTraceInStorage(page, number, true);
  await page.reload();
  await expectNoTraceInStorage(page, number, true);
});

test("US6-AS2 / FR-027 / SC-010 Back, in-tab navigation, direct routes, reloads and bfcache restores show nothing", async ({ page }) => {
  // 1. Browser Back until it stops changing the page.
  let number = await submitScenario(page);
  for (let i = 0; i < 15; i++) {
    const before = page.url();
    await page.goBack().catch(() => null);
    await page.waitForLoadState();
    await expectNothingShown(page, number, `back ${i + 1}`);
    if (page.url() === before) break;
  }

  // 2. Hash changes without reloading, straight from the confirmation screen.
  number = await submitScenario(page);
  for (const hash of ["#/", "#/confirmation", "#/staff"]) {
    await page.evaluate((h) => (window.location.hash = h), hash);
    await expect(page).toHaveURL(new RegExp(`${hash.replace("/", "\\/")}$`));
    await expectNothingShown(page, number, `hash ${hash}`);
  }
  await expect(page.getByTestId("staff-signin")).toBeVisible();

  // 3. Open each route directly, and reload on each.
  number = await submitScenario(page);
  for (const route of ["#/", "#/confirmation", "#/staff", "#/account"]) {
    await page.goto(`/${route}`);
    await expectNothingShown(page, number, `open ${route}`);
    await page.reload();
    await expectNothingShown(page, number, `reload ${route}`);
  }
  await page.goto("/#/confirmation");
  await expect(page.getByRole("heading", { name: "No request to show" })).toBeVisible();

  // 4. A back-forward cache restore (pageshow with persisted: true) on the confirmation screen.
  number = await submitScenario(page);
  await Promise.all([
    page.waitForEvent("load"),
    page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))),
  ]);
  await expectNothingShown(page, number, "bfcache restore");
});

for (let run = 1; run <= 10; run++) {
  test(`US6-AS3 / FR-027 / SC-011 run ${run}: a second profile signed in as staff gets every field without a refresh`, async ({
    page,
    browser,
    officeSpace,
  }, testInfo) => {
    const office = await officeContext(browser, testInfo, officeSpace);
    const staff = await office.newPage();
    await staffSignIn(staff); // signed in before the request exists: it must appear without a manual refresh
    await expect(staff.getByTestId("staff-row")).toHaveCount(0);

    const number = await submitScenario(page);
    const row = staff.locator(`[data-testid="staff-row"][data-confirmation="${number}"]`);
    await expect(row).toBeVisible({ timeout: 10_000 });
    await expect(staff.getByTestId("staff-row")).toHaveCount(1);

    const expected: Record<string, string> = {
      "Q-PROBLEM-TYPE": "Eviction or housing",
      "Q-HELPER": "I'm filling this in myself",
      "Q-NOTICE-DATE": "November 2, 2026",
      "Q-COURT-DATE": "November 20, 2026",
      "Q-DANGER-AFRAID": "Yes",
      "Q-DANGER-HOME": "No",
      "Q-SUBSIDY": "None",
      "Q-HOUSEHOLD-SIZE": "17",
      "Q-HAS-INCOME": "Yes",
      "Q-INCOME-AMOUNT": "4321",
    };
    const answers = row.getByTestId("staff-answer");
    await expect(answers).toHaveCount(Object.keys(expected).length);
    for (const [id, value] of Object.entries(expected)) {
      await expect(row.locator(`[data-testid="staff-answer"][data-question-id="${id}"]`)).toContainText(`: ${value}`);
    }
    // FR-014 urgency, FR-023 / SC-009 flags, FR-017 missing documents.
    await expect(row.getByTestId("staff-urgent")).toHaveAttribute("data-urgent", "true");
    await expect(row.getByTestId("staff-urgent")).toContainText("court date, danger reported");
    await expect(row.getByTestId("staff-unsure")).toHaveAttribute("data-count", "0");
    await expect(row.getByTestId("staff-missing")).toContainText("Lease");
    await expect(row.getByTestId("staff-missing")).toContainText("proof of income");
    await expect(row.getByTestId("staff-missing")).toContainText("deadline");
    await expect(row.getByTestId("staff-missing")).not.toContainText("Eviction notice");
    await expect(row.getByTestId("staff-court")).toContainText("November 20, 2026 (Reported by applicant, not verified)");
    await expect(row.getByTestId("staff-documents")).toContainText(`Eviction notice: ${FILE} (readable)`);
    await expect(staff.getByTestId("mock-banner")).toBeVisible(); // FR-026
    await office.close();
  });

  test(`US6-AS3 / FR-027 / SC-011 run ${run}: when the store does not acknowledge, nothing is stored or lost, and a retry makes one copy`, async ({
    page,
    browser,
    request,
    officeSpace,
  }, testInfo) => {
    await page.goto("/#/");
    await startForm(page);
    await fillScenario(page);
    const send = page.getByRole("button", { name: "Send my request" });

    // a) The store rejects the submission.
    await page.route("**/api/office", (route) => route.fulfill({ status: 503, contentType: "application/json", body: "{}" }));
    await send.click();
    await expect(page.getByTestId("send-error")).toContainText("We could not send your request");
    await expect(page.getByTestId("review-step")).toBeVisible();
    await expectNoTraceInStorage(page, null, true);
    expect(await officeRequests(request, officeSpace)).toHaveLength(0);

    // b) The store keeps the request but its acknowledgment is lost on the way back.
    await page.unroute("**/api/office");
    await page.route("**/api/office", async (route) => {
      await route.fetch();
      await route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    });
    await send.click();
    await expect(page.getByTestId("send-error")).toBeVisible();
    await expectNoTraceInStorage(page, null, true);
    expect(await officeRequests(request, officeSpace)).toHaveLength(1);

    // c) The failure is removed and the applicant retries.
    await page.unroute("**/api/office");
    await send.click();
    await expect(page.getByTestId("confirmation-number")).toBeVisible();
    const number = (await page.getByTestId("confirmation-number").textContent())!;
    await expectNoTraceInStorage(page, number, true);

    const stored = await officeRequests(request, officeSpace);
    expect(stored).toHaveLength(1);
    expect(stored[0].confirmationNumber).toBe(number);
    expect(stored[0].answers["Q-INCOME-AMOUNT"]?.value).toBe(4321);

    const office = await officeContext(browser, testInfo, officeSpace);
    const staff = await office.newPage();
    await staffSignIn(staff);
    await expect(staff.getByTestId("staff-row")).toHaveCount(1);
    await expect(staff.locator(`[data-testid="staff-row"][data-confirmation="${number}"]`)).toBeVisible();
    await office.close();
  });
}

test("US6-AS4 / FR-021 / SC-012 the number and the write-it-down instruction fit in the first 640 px and are stored nowhere", async ({ page }) => {
  const downloads: string[] = [];
  page.on("download", (d) => downloads.push(d.suggestedFilename()));
  const number = await submitScenario(page);
  expect(number).toMatch(/^LA-261117-[A-Z0-9]{4}$/);
  const instruction = page.getByTestId("write-down");
  await expect(instruction).toHaveText("Write this number down now. We will not show it again on this phone or computer.");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  for (const el of [page.getByTestId("confirmation-number"), instruction]) {
    const box = (await el.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(640);
  }
  // The rest of FR-021 is unchanged.
  await expect(page.getByTestId("docs-received")).toHaveText("Eviction notice");
  await expect(page.getByTestId("callback")).toHaveText("Expect a call today");
  await expect(page.getByTestId("status")).toHaveText("Waiting for staff review");
  await expectNoTraceInStorage(page, number, true);
  expect(downloads).toEqual([]);
});

test("US6-AS5 / FR-027 / FR-018 / FR-020 a logged-in applicant's submitted request and draft leave the device", async ({ page }) => {
  await startForm(page);
  await answerCurrent(page, "eviction");
  await answerCurrent(page, "alone");
  await page.getByTestId("save-later").click();
  await page.getByTestId("nickname").fill("zztester");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Your answers are saved.")).toBeVisible();

  await page.reload();
  await page.goto("/#/account");
  await page.getByTestId("nickname").fill("zztester");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.getByRole("button", { name: "Continue my form" }).click();
  await expect(page.getByTestId("question")).toHaveAttribute("data-question-id", "Q-NOTICE-DATE");
  await fillScenario(page);
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByTestId("confirmation-number")).toBeVisible();
  const number = (await page.getByTestId("confirmation-number").textContent())!;

  // While still logged in.
  await expectNoTraceInStorage(page, number, false);
  const accounts = await page.evaluate(() => JSON.parse(localStorage.getItem("lai.v1.accounts") ?? "{}"));
  expect(accounts).toEqual({ zztester: { nickname: "zztester", draft: null } });

  // After logging out.
  await page.getByRole("button", { name: "See my status" }).click();
  await expect(page.getByTestId("account-status")).toContainText(`${number}: Waiting for staff review`);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByTestId("nickname")).toBeVisible();
  await expectNoTraceInStorage(page, number, false);

  // Logging in again: the account page shows only number and status, read from the office store.
  await page.goto("/#/account");
  await page.getByTestId("nickname").fill("zztester");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByTestId("account-status")).toHaveText(`${number}: Waiting for staff review`);
  await expect(page.getByRole("button", { name: "Continue my form" })).toHaveCount(0);
  const text = await page.locator("body").innerText();
  for (const v of [FILE, NOTICE, COURT, "November 2, 2026", "November 20, 2026"]) expect(text).not.toContain(v);
  expect(text).not.toMatch(whole("4321"));
  expect(text).not.toMatch(whole("17"));
});

test("US6-AS2 / US5-AS3 the account link keeps the number only while the account screen stays open", async ({ page }) => {
  const number = await submitScenario(page);
  await page.getByTestId("confirmation-account").click();
  await expect(page.getByTestId("nickname")).toBeVisible();
  await expectNothingShown(page, number, "account prompt");
  // Leaving the account screen drops the number: a later account does not get the request.
  await page.getByTestId("decline-account").click();
  await page.goto("/#/account");
  await page.getByTestId("nickname").fill("later-person");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("You have not sent a request yet.")).toBeVisible();
  await expectNothingShown(page, number, "later account");
});

test("SC-010 sending takes a median of 1 s or less and at most 2 s, over 10 runs", async ({ page }) => {
  test.setTimeout(120_000);
  const times: number[] = [];
  for (let i = 0; i < 10; i++) {
    await page.goto("/#/");
    await startForm(page);
    await fillScenario(page);
    const started = Date.now();
    await page.getByRole("button", { name: "Send my request" }).click();
    await expect(page.getByTestId("confirmation-number")).toBeVisible();
    times.push(Date.now() - started);
  }
  const sorted = [...times].sort((a, b) => a - b);
  const median = (sorted[4] + sorted[5]) / 2;
  test.info().annotations.push({ type: "send times (ms)", description: `${times.join(", ")}; median ${median}` });
  expect(median).toBeLessThanOrEqual(1000);
  expect(Math.max(...times)).toBeLessThanOrEqual(2000);
});
