import { test as base, expect, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";
import type { HelpRequest } from "../../src/types";

// T015 (R2, SC-006). Fictional data only.

// T066 (R16): every test gets its own partition of the shared mock office store, so parallel tests never
// see each other's requests. The header is set on the test's browser context; a second context standing in
// for the office computer must use the same `officeSpace`.
export const MOCK_STAFF_CODE = "demo-staff";

export const test = base.extend<{ officeSpace: string }>({
  officeSpace: async ({}, use, testInfo) => {
    await use(`t-${testInfo.testId}-r${testInfo.repeatEachIndex}-${testInfo.retry}`);
  },
  context: async ({ context, officeSpace }, use) => {
    await context.setExtraHTTPHeaders({ "x-office-space": officeSpace });
    await use(context);
  },
});
export { expect };

/** Opens #/staff and uses the mock staff sign-in (US4-AS6, R13). */
export async function staffSignIn(page: Page): Promise<void> {
  await page.goto("/#/staff");
  await page.getByTestId("staff-code").fill(MOCK_STAFF_CODE);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Requests waiting for staff review" })).toBeVisible();
}

/** Reads the office store directly, as staff, for this test's space. */
export async function officeRequests(request: APIRequestContext, officeSpace: string): Promise<HelpRequest[]> {
  const res = await request.post("/api/office", {
    data: { action: "list" },
    headers: { "x-staff-code": MOCK_STAFF_CODE, "x-office-space": officeSpace },
  });
  expect(res.status()).toBe(200);
  return (await res.json()).requests;
}

/**
 * US6-AS1 (AC-1): every browser storage area of the app's origin, as one JSON string:
 * localStorage, sessionStorage, IndexedDB (all stores' records), Cache Storage (keys and URLs), and cookies.
 */
export async function dumpStorage(page: Page, context: BrowserContext = page.context()): Promise<{ json: string; localKeys: string[] }> {
  const web = await page.evaluate(async () => {
    const area = (s: Storage) => Object.fromEntries(Object.keys(s).map((k) => [k, s.getItem(k)]));
    const idb: Record<string, Record<string, unknown[]>> = {};
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    for (const info of dbs) {
      if (!info.name) continue;
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open(info.name!);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      idb[info.name] = {};
      for (const store of Array.from(db.objectStoreNames)) {
        idb[info.name][store] = await new Promise<unknown[]>((resolve, reject) => {
          const req = db.transaction(store).objectStore(store).getAll();
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      db.close();
    }
    const cacheNames = "caches" in window ? await caches.keys() : [];
    const cacheEntries: Record<string, string[]> = {};
    for (const name of cacheNames) cacheEntries[name] = (await (await caches.open(name)).keys()).map((r) => r.url);
    return { localStorage: area(localStorage), sessionStorage: area(sessionStorage), indexedDB: idb, cacheEntries };
  });
  const cookies = await context.cookies();
  return { json: JSON.stringify({ ...web, cookies }), localKeys: Object.keys(web.localStorage) };
}

export const ELIGIBILITY_WORDS = ["qualify", "eligible", "approved", "denied", "accepted"];

/** Tuesday 17 November 2026, 10:00 New York time: inside office hours. */
export const TUESDAY_10AM = "2026-11-17T10:00:00";
export const TUESDAY_9PM = "2026-11-17T21:00:00";
export const SATURDAY_10AM = "2026-11-21T10:00:00";

/** Fix the browser clock to a New York wall-clock time (EST, UTC-5 in November 2026). */
export async function fixTime(page: Page, isoInNewYork: string): Promise<void> {
  await page.clock.setFixedTime(new Date(`${isoInNewYork}-05:00`));
}

/** YYYY-MM-DD for `days` after the date part of a New York ISO time. */
export function plusDays(isoInNewYork: string, days: number): string {
  const [y, m, d] = isoInNewYork.slice(0, 10).split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

export async function resetApp(page: Page): Promise<void> {
  await page.goto("/#/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/#/");
  await page.reload();
}

export async function startForm(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByTestId("question")).toBeVisible();
}

export async function currentQuestionId(page: Page): Promise<string | null> {
  const q = page.getByTestId("question");
  if ((await q.count()) === 0) return null;
  return q.getAttribute("data-question-id");
}

/**
 * Answer the visible question and press Continue.
 * Choice and yes/no values are the option values ("eviction", "helper", "yes", "no", "voucher" …).
 */
export async function answerCurrent(page: Page, value: string | number): Promise<void> {
  const q = page.getByTestId("question");
  const kind = await q.getAttribute("data-kind");
  if (kind === "choice" || kind === "yesNo") {
    await q.locator(`input[type="radio"][value="${value}"]`).check();
  } else {
    await q.locator("input").first().fill(String(value));
  }
  await page.getByRole("button", { name: "Continue" }).click();
}

export async function chooseUnsure(page: Page): Promise<void> {
  await page.getByTestId("unsure").click();
  await page.getByRole("button", { name: "Continue" }).click();
}

/** Passes the private-answers screen if it is showing. */
export async function passPrivateGate(page: Page): Promise<boolean> {
  const gate = page.getByTestId("private-gate");
  if (await gate.isVisible()) {
    await page.getByRole("button", { name: "I'm alone now, continue" }).click();
    return true;
  }
  return false;
}

export type Plan = Record<string, string | number>; // value, or "unsure"

/**
 * Answer questions in order using `plan` (question id → value or "unsure") until the upload step.
 * Questions missing from `plan` are answered "unsure".
 */
export async function fillUntilUpload(page: Page, plan: Plan): Promise<string[]> {
  const seen: string[] = [];
  for (let i = 0; i < 30; i++) {
    if (await page.getByTestId("upload-step").isVisible()) return seen;
    if (await passPrivateGate(page)) continue;
    const id = await currentQuestionId(page);
    if (!id) throw new Error("No question, gate, or upload step visible");
    seen.push(id);
    const v = plan[id] ?? "unsure";
    if (v === "unsure") await chooseUnsure(page);
    else await answerCurrent(page, v);
  }
  throw new Error("Form did not reach the upload step");
}

/** Advance until the given question is showing, answering earlier ones from `plan`. */
export async function goToStep(page: Page, questionId: string, plan: Plan = {}): Promise<void> {
  for (let i = 0; i < 30; i++) {
    if (await passPrivateGate(page)) continue;
    const id = await currentQuestionId(page);
    if (id === questionId) return;
    if (!id) throw new Error(`Did not reach ${questionId}`);
    const v = plan[id] ?? "unsure";
    if (v === "unsure") await chooseUnsure(page);
    else await answerCurrent(page, v);
  }
  throw new Error(`Did not reach ${questionId}`);
}

/** From the upload step: continue to review, then submit. */
export async function reviewAndSubmit(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Continue to review" }).click();
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByTestId("confirmation-number")).toBeVisible();
}

export function evictionPlan(courtDate: string, extra: Plan = {}): Plan {
  return {
    "Q-PROBLEM-TYPE": "eviction",
    "Q-HELPER": "alone",
    "Q-NOTICE-DATE": "2026-11-02",
    "Q-COURT-DATE": courtDate,
    "Q-DANGER-AFRAID": "no",
    "Q-DANGER-HOME": "no",
    "Q-SUBSIDY": "none",
    "Q-HOUSEHOLD-SIZE": 3,
    "Q-HAS-INCOME": "no",
    ...extra,
  };
}

export async function expectNoEligibilityWords(page: Page): Promise<void> {
  const text = (await page.locator("body").innerText()).toLowerCase();
  for (const word of ELIGIBILITY_WORDS) expect(text, `found "${word}"`).not.toContain(word);
}
