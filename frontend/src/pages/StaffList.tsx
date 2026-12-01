import { useCallback, useEffect, useState } from "react";
import { COPY } from "../config/copy";
import { DOCUMENT_RULES_BY_TYPE } from "../config/documents";
import { QUESTIONS_BY_ID } from "../config/questions";
import { MockBanner } from "../components/MockBanner";
import { formatAnswer } from "../format";
import { listOfficeRequests } from "../state/officeStore";
import { clearPrototypeData } from "../state/storage";
import { isStaffUnlocked, lockStaff, tryUnlock } from "../state/staffAuth";
import type { HelpRequest } from "../types";

// T050 + Feature 002: mock staff list, now gated by a mock staff sign-in
// (FR-029) and sourced from the off-device office store (FR-029). The row
// rendering (urgency / unsure / missing documents / unverified court date,
// FR-023/SC-009, FR-026, FR-011) is unchanged from V2.

function unsureLabels(r: HelpRequest): string[] {
  return Object.values(r.answers)
    .filter((a) => a.unsure)
    .map((a) => {
      const q = QUESTIONS_BY_ID[a.questionId];
      if (!q) return a.questionId;
      return q.private ? q.staffLabel ?? "A safety question" : q.prompt;
    });
}

export function StaffList() {
  const [unlocked, setUnlocked] = useState<boolean>(() => isStaffUnlocked());
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const items = await listOfficeRequests();
      setRequests([...items].sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? "")));
      setLoadError(null);
    } catch (err) {
      setLoadError((err as Error).message);
      setRequests([]);
    }
  }, []);

  useEffect(() => {
    if (unlocked) void reload();
    else setRequests([]);
  }, [unlocked, reload]);

  if (!unlocked) {
    return (
      <section className="staff">
        <MockBanner />
        <h1>{COPY.staff.signInTitle}</h1>
        <p>{COPY.staff.signInHint}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (tryUnlock(code)) {
              setError(null);
              setUnlocked(true);
            } else {
              setError(COPY.staff.badCode);
            }
          }}
        >
          <label htmlFor="staff-code">Staff code</label>
          <input
            id="staff-code"
            className="text-input"
            data-testid="staff-code"
            value={code}
            maxLength={40}
            autoComplete="off"
            onChange={(e) => setCode(e.target.value)}
          />
          {error && (
            <p className="notice warn" role="alert" data-testid="staff-code-error">
              {error}
            </p>
          )}
          <button type="submit" className="primary">
            {COPY.staff.signInButton}
          </button>
        </form>
        <p className="muted">{COPY.staff.emptyGated}</p>
      </section>
    );
  }

  return (
    <section className="staff">
      <MockBanner />
      <h1>Requests waiting for staff review</h1>
      <p>Staff list for the prototype. Requests are read from the mock office store.</p>

      {loadError && (
        <p className="notice warn" role="alert">
          Could not load requests: {loadError}
        </p>
      )}
      {!loadError && requests.length === 0 && <p>No requests yet.</p>}

      <div className="staff-rows">
        {requests.map((r) => {
          const court = r.answers?.["Q-COURT-DATE"];
          const unsure = unsureLabels(r);
          const reasons = (r.urgent?.reasons ?? []).map((x) => (x === "date" ? "court date" : "danger reported"));
          return (
            <article key={r.id} className="staff-row" data-testid="staff-row" data-confirmation={r.confirmationNumber ?? ""}>
              <h2>{r.confirmationNumber}</h2>
              <p className="muted">Sent {r.submittedAt ? new Date(r.submittedAt).toLocaleString("en-US") : ""}</p>
              <dl>
                <dt>Urgent</dt>
                <dd data-testid="staff-urgent" data-urgent={String(r.urgent?.isUrgent ?? false)}>
                  {r.urgent?.isUrgent ? `Yes (${reasons.join(", ")})` : "No"}
                </dd>
                <dt>Not sure</dt>
                <dd data-testid="staff-unsure" data-count={unsure.length}>
                  {unsure.length}
                  {unsure.length > 0 && (
                    <ul>
                      {unsure.map((u, i) => (
                        <li key={i}>{u}</li>
                      ))}
                    </ul>
                  )}
                </dd>
                <dt>Missing documents</dt>
                <dd data-testid="staff-missing">
                  {r.missingDocuments?.length
                    ? r.missingDocuments.map((t) => DOCUMENT_RULES_BY_TYPE[t]?.label ?? t).join(", ")
                    : "None"}
                </dd>
                <dt>Court date</dt>
                <dd data-testid="staff-court">
                  {!court ? "Not given" : court.unsure ? COPY.notSure : `${formatAnswer(court)} (${COPY.reported})`}
                </dd>
                <dt>Status</dt>
                <dd>{COPY.confirmation.status}</dd>
              </dl>
            </article>
          );
        })}
      </div>

      <div className="actions stacked">
        <button
          type="button"
          className="secondary"
          onClick={async () => {
            await clearPrototypeData();
            setRequests([]);
            setUnlocked(false);
          }}
        >
          Clear prototype data
        </button>
        <button
          type="button"
          className="link"
          data-testid="staff-sign-out"
          onClick={() => {
            lockStaff();
            setUnlocked(false);
          }}
        >
          {COPY.staff.signOut}
        </button>
      </div>
    </section>
  );
}
