import { expect, test } from "@playwright/test";
import { TUESDAY_10AM, evictionPlan, fillUntilUpload, fixTime, plusDays, resetApp, reviewAndSubmit, startForm } from "./helpers";

// Feature 002 (specs/002-cr4-off-device-privacy):
// AC-1 / FR-027 / SC-010 — after submission, no answer, document metadata
// or confirmation number is held in any browser storage area of the app's
// origin. The performance boundary (AC-1): median ≤ 1 s / max ≤ 2 s over 10
// runs for the submit→confirmation latency.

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

interface StorageDump {
  local: Record<string, string>;
  session: Record<string, string>;
  idb: string[];
  caches: string[];
  cookies: Array<{ name: string; value: string }>;
}

async function dumpStorage(page: import("@playwright/test").Page, context: import("@playwright/test").BrowserContext): Promise<StorageDump> {
  const web = await page.evaluate(async () => {
    const local: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      local[k] = localStorage.getItem(k) ?? "";
    }
    const session: Record<string, string> = {};
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i)!;
      session[k] = sessionStorage.getItem(k) ?? "";
    }
    let idb: string[] = [];
    if ("databases" in indexedDB && typeof (indexedDB as unknown as { databases?: () => Promise<Array<{ name?: string }>> }).databases === "function") {
      try {
        const list = await (indexedDB as unknown as { databases: () => Promise<Array<{ name?: string }>> }).databases();
        idb = list.map((d) => d.name ?? "");
      } catch {
        idb = [];
      }
    }
    let caches: string[] = [];
    if (typeof window.caches !== "undefined") {
      try {
        caches = await window.caches.keys();
      } catch {
        caches = [];
      }
    }
    return { local, session, idb, caches };
  });
  const cookies = await context.cookies();
  return { ...web, cookies: cookies.map((c) => ({ name: c.name, value: c.value })) };
}

function flatten(dump: StorageDump): string {
  return [
    JSON.stringify(dump.local),
    JSON.stringify(dump.session),
    dump.idb.join(","),
    dump.caches.join(","),
    JSON.stringify(dump.cookies),
  ].join("|");
}

function expectNoLeak(dump: StorageDump, confirmationNumber: string) {
  const blob = flatten(dump);
  // (a) stored values
  expect(blob, "document filename leaked").not.toContain(SENTINEL_FILE);
  expect(blob, "income amount leaked").not.toContain("4321");
  expect(blob, "household size leaked").not.toContain('"17"');
  expect(blob, "household size value leaked").not.toMatch(/\b17\b/);
  // (b) dates
  expect(blob, "notice date leaked").not.toContain("2026-11-02");
  const courtDate = plusDays(TUESDAY_10AM, COURT_DAYS);
  expect(blob, "court date leaked").not.toContain(courtDate);
  // (c) Q- keys/values
  expect(blob, "Q- key or value leaked").not.toMatch(/Q-[A-Z-]+/);
  // (d) confirmation number
  expect(blob, "confirmation number leaked").not.toContain(confirmationNumber);
  // No lai.* key may remain for an anonymous applicant
  const laiLocal = Object.keys(dump.local).filter((k) => k.startsWith("lai."));
  expect(laiLocal, "no lai.* key should remain in localStorage for an anonymous applicant").toEqual([]);
}

test("FR-027 / SC-010 AC-1 anonymous submission leaves no answer, document metadata, date, Q- key, or confirmation number in any storage area", async ({ page, context }) => {
  await fixTime(page, TUESDAY_10AM);
  await resetApp(page);
  await startForm(page);
  await fillUntilUpload(page, scenario);
  // Upload one eviction-notice photo as the sentinel document.
  const upload = page.getByTestId("upload-step");
  const input = upload.locator('input[type="file"]').first();
  await input.setInputFiles({ name: SENTINEL_FILE, mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await reviewAndSubmit(page);
  const confirmationNumber = (await page.getByTestId("confirmation-number").textContent())!.trim();

  const dump1 = await dumpStorage(page, context);
  expectNoLeak(dump1, confirmationNumber);

  await page.reload();
  const dump2 = await dumpStorage(page, context);
  expectNoLeak(dump2, confirmationNumber);
});

test("FR-027 / SC-010 AC-1 timing boundary: median ≤ 1 s and max ≤ 2 s over 10 submissions", async ({ page }) => {
  await fixTime(page, TUESDAY_10AM);
  const samples: number[] = [];
  for (let i = 0; i < 10; i++) {
    await resetApp(page);
    await startForm(page);
    await fillUntilUpload(page, scenario);
    await page.getByRole("button", { name: "Continue to review" }).click();
    const start = Date.now();
    await page.getByRole("button", { name: "Send my request" }).click();
    await expect(page.getByTestId("confirmation-number")).toBeVisible();
    samples.push(Date.now() - start);
  }
  samples.sort((a, b) => a - b);
  const median = samples[Math.floor(samples.length / 2)];
  const max = samples[samples.length - 1];
  test.info().annotations.push({ type: "timing", description: `median=${median}ms max=${max}ms samples=${samples.join(",")}` });
  expect(median).toBeLessThanOrEqual(1000);
  expect(max).toBeLessThanOrEqual(2000);
});
