import { describe, expect, test } from "vitest";
import { MOCK_STAFF_CODE, handleOffice, memoryBackend, type OfficeBackend } from "../../server/officeStore";
import type { HelpRequest } from "../../src/types";
import { makeRequest } from "./fixtures";

// T064: mock office store (FR-027, contracts/office-store.md, plan R11–R13, R16). Fictional data only.

function call(backend: OfficeBackend, body: unknown, headers: Record<string, string> = {}) {
  return handleOffice(
    new Request("http://test/api/office", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
    backend,
  );
}

const sent = (overrides: Partial<HelpRequest> = {}) =>
  makeRequest({ status: "waitingForStaffReview", submittedAt: "2026-11-17T15:00:00.000Z", ...overrides });

async function list(backend: OfficeBackend, space?: string): Promise<HelpRequest[]> {
  const headers: Record<string, string> = { "x-staff-code": MOCK_STAFF_CODE };
  if (space) headers["x-office-space"] = space;
  return (await (await call(backend, { action: "list" }, headers)).json()).requests;
}

describe("mock office store", () => {
  test("FR-027 submit acknowledges with an LA-YYMMDD-XXXX number from submittedAt in office time", async () => {
    const backend = memoryBackend();
    const res = await call(backend, { action: "submit", request: sent({ submittedAt: "2026-11-18T03:00:00.000Z" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect((await res.json()).confirmationNumber).toMatch(/^LA-261117-[A-Z0-9]{4}$/);
  });

  test("US6-AS3 a repeated submit of the same request returns the same number and keeps one copy", async () => {
    const backend = memoryBackend();
    const first = await (await call(backend, { action: "submit", request: sent({ id: "r1" }) })).json();
    const again = await (await call(backend, { action: "submit", request: sent({ id: "r1", submittedAt: "2026-11-17T15:00:05.000Z" }) })).json();
    expect(again.confirmationNumber).toBe(first.confirmationNumber);
    expect(await list(backend)).toHaveLength(1);
  });

  test("FR-027 the stored copy keeps every answer and document's metadata", async () => {
    const backend = memoryBackend();
    const request = sent({
      answers: { "Q-HOUSEHOLD-SIZE": { questionId: "Q-HOUSEHOLD-SIZE", value: 17, unsure: false, private: false } },
      documents: [{ type: "evictionNotice", fileName: "notice.jpg", mimeType: "image/jpeg", sizeBytes: 3, readability: "readable" }],
    });
    await call(backend, { action: "submit", request });
    const [stored] = await list(backend);
    expect(stored.answers).toEqual(request.answers);
    expect(stored.documents).toEqual(request.documents);
    expect(stored.status).toBe("waitingForStaffReview");
  });

  test("FR-027 a malformed submission is rejected and nothing is stored", async () => {
    const backend = memoryBackend();
    expect((await call(backend, { action: "submit", request: { id: "x" } })).status).toBe(400);
    expect((await call(backend, "not an object")).status).toBe(400);
    expect(await list(backend)).toEqual([]);
  });

  test("US4-AS6 list and clear need the mock staff code", async () => {
    const backend = memoryBackend();
    await call(backend, { action: "submit", request: sent() });
    expect((await call(backend, { action: "list" })).status).toBe(401);
    expect((await call(backend, { action: "list" }, { "x-staff-code": "wrong" })).status).toBe(401);
    expect((await call(backend, { action: "clear" })).status).toBe(401);
    expect(await list(backend)).toHaveLength(1);
    expect((await call(backend, { action: "clear" }, { "x-staff-code": MOCK_STAFF_CODE })).status).toBe(200);
    expect(await list(backend)).toEqual([]);
  });

  test("FR-020 statuses give only number, date and 'Waiting for staff review' for the account", async () => {
    const backend = memoryBackend();
    const { confirmationNumber } = await (await call(backend, { action: "submit", request: sent({ id: "a", ownerNickname: "tester1" }) })).json();
    await call(backend, { action: "submit", request: sent({ id: "b", ownerNickname: "someone-else" }) });
    const res = await (await call(backend, { action: "statuses", nickname: "tester1" })).json();
    expect(res.statuses).toEqual([
      { confirmationNumber, submittedAt: "2026-11-17T15:00:00.000Z", status: "Waiting for staff review" },
    ]);
  });

  test("US5-AS3 link adds an anonymous request to an account's statuses", async () => {
    const backend = memoryBackend();
    const { confirmationNumber } = await (await call(backend, { action: "submit", request: sent() })).json();
    expect((await call(backend, { action: "link", nickname: "status-checker", confirmationNumber })).status).toBe(200);
    const res = await (await call(backend, { action: "statuses", nickname: "status-checker" })).json();
    expect(res.statuses.map((s: { confirmationNumber: string }) => s.confirmationNumber)).toEqual([confirmationNumber]);
    expect((await call(backend, { action: "link", nickname: "x", confirmationNumber: "LA-000000-NONE" })).status).toBe(404);
  });

  test("R16 office spaces are isolated from each other", async () => {
    const backend = memoryBackend();
    await call(backend, { action: "submit", request: sent() }, { "x-office-space": "one" });
    expect(await list(backend, "one")).toHaveLength(1);
    expect(await list(backend, "two")).toHaveLength(0);
    expect(await list(backend)).toHaveLength(0);
  });

  test("FR-027 a failing back end answers 503 so the applicant can retry", async () => {
    const broken: OfficeBackend = {
      get: () => Promise.reject(new Error("down")),
      put: () => Promise.reject(new Error("down")),
      all: () => Promise.reject(new Error("down")),
      clear: () => Promise.reject(new Error("down")),
    };
    expect((await call(broken, { action: "submit", request: sent() })).status).toBe(503);
  });
});
