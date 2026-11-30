import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MOCK_STAFF_CODE, handleOffice, memoryBackend, type OfficeBackend } from "../../server/officeStore";
import { StaffList } from "../../src/pages/StaffList";
import { saveAccounts } from "../../src/state/storage";
import type { HelpRequest } from "../../src/types";
import { ans, makeRequest } from "../unit/fixtures";

const ELIGIBILITY_WORDS = ["qualify", "eligible", "approved", "denied", "accepted"];

// T074: the staff list reads the mock office store (FR-027). fetch is routed to the real handler with a memory back end.
let backend: OfficeBackend;
beforeEach(() => {
  backend = memoryBackend();
  vi.stubGlobal("fetch", (input: string, init: RequestInit) => handleOffice(new Request(`http://test${input}`, init), backend));
});
afterEach(() => vi.unstubAllGlobals());

const put = (r: HelpRequest) => backend.put("default", r);

async function seed() {
  await put(
    makeRequest({
      id: "a",
      confirmationNumber: "LA-261117-AAAA",
      status: "waitingForStaffReview",
      submittedAt: "2026-11-17T15:00:00.000Z",
      urgent: { isUrgent: true, reasons: ["date", "danger"] },
      missingDocuments: ["lease"],
      answers: {
        "Q-COURT-DATE": ans("Q-COURT-DATE", "2026-11-20", { source: "reported" }),
        "Q-DANGER-AFRAID": ans("Q-DANGER-AFRAID", true, { private: true }),
        "Q-DANGER-HOME": ans("Q-DANGER-HOME", "unsure", { private: true }),
        "Q-HOUSEHOLD-SIZE": ans("Q-HOUSEHOLD-SIZE", "unsure"),
      },
    }),
  );
  await put(
    makeRequest({
      id: "b",
      confirmationNumber: "LA-261117-BBBB",
      status: "waitingForStaffReview",
      submittedAt: "2026-11-17T14:00:00.000Z",
    }),
  );
}

async function renderSignedIn() {
  render(<StaffList />);
  const user = userEvent.setup();
  await user.type(screen.getByTestId("staff-code"), MOCK_STAFF_CODE);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByRole("heading", { name: "Requests waiting for staff review" });
  return user;
}

const row = (n: string) => screen.getAllByTestId("staff-row").find((r) => r.dataset.confirmation === n)!;

describe("StaffList (mock)", () => {
  test("US4-AS4 each row shows urgency with reasons, unsure answers, missing documents, and an unverified court date", async () => {
    await seed();
    await renderSignedIn();
    const a = within(row("LA-261117-AAAA"));
    expect(a.getByTestId("staff-urgent")).toHaveTextContent("Yes (court date, danger reported)");
    expect(a.getByTestId("staff-unsure")).toHaveAttribute("data-count", "2");
    expect(a.getByTestId("staff-unsure")).toHaveTextContent("How many people live in your home");
    expect(a.getByTestId("staff-unsure")).toHaveTextContent("Safety concern: feeling unsafe at home");
    expect(a.getByTestId("staff-missing")).toHaveTextContent("Lease");
    expect(a.getByTestId("staff-court")).toHaveTextContent("November 20, 2026 (Reported by applicant, not verified)");

    const b = within(row("LA-261117-BBBB"));
    expect(b.getByTestId("staff-urgent")).toHaveTextContent("No");
    expect(b.getByTestId("staff-missing")).toHaveTextContent("None");
  });

  test("US4-AS4 rows are newest first", async () => {
    await seed();
    await renderSignedIn();
    expect(screen.getAllByTestId("staff-row").map((r) => r.dataset.confirmation)).toEqual([
      "LA-261117-AAAA",
      "LA-261117-BBBB",
    ]);
  });

  test("US4-AS5 / FR-026 the list is labeled as a mock and shows no eligibility decision", async () => {
    await seed();
    await renderSignedIn();
    expect(screen.getByTestId("mock-banner")).toBeInTheDocument();
    const text = document.body.textContent!.toLowerCase();
    for (const w of ELIGIBILITY_WORDS) expect(text).not.toContain(w);
  });

  test("FR-011 private danger answer values and prompts are not rendered", async () => {
    await seed();
    await renderSignedIn();
    expect(document.body.textContent).not.toMatch(/afraid|threatening/i);
  });

  test("storage: clear prototype data empties the office store and this browser's accounts", async () => {
    await seed();
    saveAccounts({ x: { nickname: "x", draft: null } });
    const user = await renderSignedIn();
    await user.click(screen.getByRole("button", { name: "Clear prototype data" }));
    await vi.waitFor(() => expect(screen.queryAllByTestId("staff-row")).toHaveLength(0));
    expect(await backend.all("default")).toEqual([]);
    expect(localStorage.getItem("lai.v1.accounts")).toBeNull();
  });

  test("US4-AS6 / FR-026 without the mock staff sign-in no rows are shown", async () => {
    await seed();
    render(<StaffList />);
    expect(screen.getByTestId("staff-signin")).toBeInTheDocument();
    expect(screen.getByTestId("mock-banner")).toBeInTheDocument();
    expect(screen.queryAllByTestId("staff-row")).toHaveLength(0);
    expect(document.body.textContent).not.toContain("LA-261117");
  });

  test("US4-AS6 a wrong staff code is refused", async () => {
    await seed();
    render(<StaffList />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId("staff-code"), "guess");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That staff code is not right.");
    expect(screen.queryAllByTestId("staff-row")).toHaveLength(0);
  });

  test("US6-AS3 each row lists every answer that is not private, and each document", async () => {
    await put(
      makeRequest({
        id: "c",
        confirmationNumber: "LA-261117-CCCC",
        status: "waitingForStaffReview",
        submittedAt: "2026-11-17T16:00:00.000Z",
        answers: {
          "Q-HOUSEHOLD-SIZE": ans("Q-HOUSEHOLD-SIZE", 17),
          "Q-NOTICE-DATE": ans("Q-NOTICE-DATE", "2026-11-02", { source: "reported" }),
        },
        documents: [{ type: "evictionNotice", fileName: "notice.jpg", mimeType: "image/jpeg", sizeBytes: 3, readability: "readable" }],
      }),
    );
    await renderSignedIn();
    const c = within(row("LA-261117-CCCC"));
    expect(c.getAllByTestId("staff-answer").map((li) => li.dataset.questionId)).toEqual(["Q-NOTICE-DATE", "Q-HOUSEHOLD-SIZE"]);
    expect(c.getByTestId("staff-answers")).toHaveTextContent("17");
    expect(c.getByTestId("staff-answers")).toHaveTextContent("November 2, 2026");
    expect(c.getByTestId("staff-documents")).toHaveTextContent("Eviction notice: notice.jpg (readable)");
  });
});
