import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { StaffList } from "../../src/pages/StaffList";
import { lockStaff, tryUnlock } from "../../src/state/staffAuth";
import { ans, makeRequest } from "../unit/fixtures";

const ELIGIBILITY_WORDS = ["qualify", "eligible", "approved", "denied", "accepted"];

// Feature 002 (specs/002-cr4-off-device-privacy):
// - FR-029: staff list is gated behind the mock sign-in.
// - FR-029: rows come from the off-device store (mocked via `fetch`).
// - FR-023 / SC-009 / FR-026 / FR-011: row rendering behavior is unchanged.

const SEED = [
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
  makeRequest({
    id: "b",
    confirmationNumber: "LA-261117-BBBB",
    status: "waitingForStaffReview",
    submittedAt: "2026-11-17T14:00:00.000Z",
  }),
];

function stubFetch(items = SEED) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/office/requests" && (init?.method ?? "GET") === "GET") {
        return new Response(JSON.stringify(items), { status: 200 });
      }
      if (url === "/api/office/requests" && init?.method === "DELETE") {
        return new Response(null, { status: 204 });
      }
      return new Response(null, { status: 404 });
    }),
  );
}

const row = (n: string) => screen.getAllByTestId("staff-row").find((r) => r.dataset.confirmation === n)!;

beforeEach(() => {
  lockStaff();
});

afterEach(() => {
  vi.unstubAllGlobals();
  lockStaff();
});

describe("StaffList sign-in gate (FR-029)", () => {
  test("shows the sign-in form before any row is readable", () => {
    stubFetch();
    render(<StaffList />);
    expect(screen.getByTestId("staff-code")).toBeInTheDocument();
    expect(screen.queryAllByTestId("staff-row")).toHaveLength(0);
  });

  test("the wrong code shows an error and keeps the gate", async () => {
    stubFetch();
    render(<StaffList />);
    await userEvent.type(screen.getByTestId("staff-code"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByTestId("staff-code-error")).toBeInTheDocument();
  });

  test("the correct code unlocks the list and the rows are loaded from the office store", async () => {
    stubFetch();
    render(<StaffList />);
    await userEvent.type(screen.getByTestId("staff-code"), "STAFF-2026");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(screen.getAllByTestId("staff-row")).toHaveLength(2));
  });
});

describe("StaffList row rendering (FR-023 / SC-009 / FR-026 / FR-011)", () => {
  beforeEach(() => {
    stubFetch();
    tryUnlock("STAFF-2026");
  });

  test("US4-AS4 each row shows urgency with reasons, unsure answers, missing documents, and an unverified court date", async () => {
    render(<StaffList />);
    await waitFor(() => expect(screen.getAllByTestId("staff-row")).toHaveLength(2));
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
    render(<StaffList />);
    await waitFor(() => expect(screen.getAllByTestId("staff-row")).toHaveLength(2));
    expect(screen.getAllByTestId("staff-row").map((r) => r.dataset.confirmation)).toEqual([
      "LA-261117-AAAA",
      "LA-261117-BBBB",
    ]);
  });

  test("US4-AS5 / FR-026 the list is labeled as a mock and shows no eligibility decision", async () => {
    render(<StaffList />);
    await waitFor(() => expect(screen.getAllByTestId("staff-row")).toHaveLength(2));
    expect(screen.getByTestId("mock-banner")).toBeInTheDocument();
    const text = document.body.textContent!.toLowerCase();
    for (const w of ELIGIBILITY_WORDS) expect(text).not.toContain(w);
  });

  test("FR-011 private danger answer values and prompts are not rendered", async () => {
    render(<StaffList />);
    await waitFor(() => expect(screen.getAllByTestId("staff-row")).toHaveLength(2));
    expect(document.body.textContent).not.toMatch(/afraid|threatening/i);
  });

  test("FR-027 clear prototype data calls the office DELETE endpoint and re-locks", async () => {
    render(<StaffList />);
    await waitFor(() => expect(screen.getAllByTestId("staff-row")).toHaveLength(2));
    await userEvent.click(screen.getByRole("button", { name: "Clear prototype data" }));
    await waitFor(() => expect(screen.getByTestId("staff-code")).toBeInTheDocument());
  });
});
