import { useEffect, useState } from "react";
import { COPY } from "../config/copy";
import { DOCUMENT_RULES_BY_TYPE } from "../config/documents";
import { QUESTIONS, QUESTIONS_BY_ID } from "../config/questions";
import { MockBanner } from "../components/MockBanner";
import { formatAnswer } from "../format";
import { OfficeError, clearOffice, listRequests } from "../state/officeClient";
import { clearLocalPrototypeData } from "../state/storage";
import type { HelpRequest } from "../types";

// T050/T073: mock staff list (FR-023, FR-026, FR-027). Shows urgency, unsure answers, missing documents and
// unverified court dates, plus every answer that is not private and each document (US6-AS3). Never shows an
// eligibility decision or private danger answer values.
// Rows come from the mock office store and appear only after the mock staff sign-in (US4-AS6, R13).
// The code is kept only in this component's state: a reload or leaving the page signs out.

const REFRESH_MS = 3000;
const QUESTION_ORDER = new Map(QUESTIONS.map((q, i) => [q.id, i]));

const READABILITY = { readable: "readable", unreadable: "unreadable", wrongPage: "wrong page" } as const;

function unsureLabels(r: HelpRequest): string[] {
  return Object.values(r.answers)
    .filter((a) => a.unsure)
    .map((a) => {
      const q = QUESTIONS_BY_ID[a.questionId];
      if (!q) return a.questionId;
      return q.private ? q.staffLabel ?? "A safety question" : q.prompt;
    });
}

function shownAnswers(r: HelpRequest) {
  return Object.values(r.answers)
    .filter((a) => !a.private && QUESTIONS_BY_ID[a.questionId])
    .sort((a, b) => (QUESTION_ORDER.get(a.questionId) ?? 0) - (QUESTION_ORDER.get(b.questionId) ?? 0));
}

function newestFirst(list: HelpRequest[]): HelpRequest[] {
  return [...list].sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
}

export function StaffList() {
  const [code, setCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [signInError, setSignInError] = useState<string | null>(null);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!code) return;
    let alive = true;
    const load = () =>
      listRequests(code)
        .then((list) => {
          if (!alive) return;
          setRequests(newestFirst(list));
          setLoadError(false);
        })
        .catch(() => alive && setLoadError(true));
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [code]);

  if (!code) {
    const signIn = async () => {
      const typed = codeInput.trim();
      try {
        const list = await listRequests(typed);
        setRequests(newestFirst(list));
        setSignInError(null);
        setCode(typed);
      } catch (e) {
        setSignInError(
          e instanceof OfficeError && e.status === 401
            ? "That staff code is not right."
            : "The office store is not available. Please try again.",
        );
      }
    };
    return (
      <section className="staff" data-testid="staff-signin">
        <MockBanner />
        <h1>Staff sign-in</h1>
        <p>Mock staff sign-in for the prototype. It is not real security. Requests are shown only after signing in.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void signIn();
          }}
        >
          <label htmlFor="staff-code">Staff code</label>
          <input
            id="staff-code"
            className="text-input"
            data-testid="staff-code"
            autoComplete="off"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
          />
          {signInError && (
            <p className="notice warn" role="alert">
              {signInError}
            </p>
          )}
          <div className="actions stacked">
            <button type="submit" className="primary">
              Sign in
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="staff">
      <MockBanner />
      <h1>Requests waiting for staff review</h1>
      <p>Staff list for the prototype. It shows requests held in the simulated office store, from any device.</p>
      {loadError && (
        <p className="notice warn" role="status">
          The office store is not available right now. The list will try again.
        </p>
      )}

      {requests.length === 0 && <p>No requests yet.</p>}

      <div className="staff-rows">
        {requests.map((r) => {
          const court = r.answers["Q-COURT-DATE"];
          const unsure = unsureLabels(r);
          const reasons = r.urgent.reasons.map((x) => (x === "date" ? "court date" : "danger reported"));
          return (
            <article key={r.id} className="staff-row" data-testid="staff-row" data-confirmation={r.confirmationNumber ?? ""}>
              <h2>{r.confirmationNumber}</h2>
              <p className="muted">Sent {r.submittedAt ? new Date(r.submittedAt).toLocaleString("en-US") : ""}</p>
              <dl>
                <dt>Urgent</dt>
                <dd data-testid="staff-urgent" data-urgent={String(r.urgent.isUrgent)}>
                  {r.urgent.isUrgent ? `Yes (${reasons.join(", ")})` : "No"}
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
                  {r.missingDocuments.length ? r.missingDocuments.map((t) => DOCUMENT_RULES_BY_TYPE[t].label).join(", ") : "None"}
                </dd>
                <dt>Court date</dt>
                <dd data-testid="staff-court">
                  {!court ? "Not given" : court.unsure ? COPY.notSure : `${formatAnswer(court)} (${COPY.reported})`}
                </dd>
                <dt>Answers</dt>
                <dd>
                  <ul data-testid="staff-answers">
                    {shownAnswers(r).map((a) => (
                      <li key={a.questionId} data-testid="staff-answer" data-question-id={a.questionId}>
                        {QUESTIONS_BY_ID[a.questionId].prompt}: {formatAnswer(a)}
                      </li>
                    ))}
                  </ul>
                </dd>
                <dt>Documents</dt>
                <dd data-testid="staff-documents">
                  {r.documents.length === 0 ? (
                    "None"
                  ) : (
                    <ul>
                      {r.documents.map((d, i) => (
                        <li key={i}>
                          {DOCUMENT_RULES_BY_TYPE[d.type]?.label ?? d.type}: {d.fileName} ({READABILITY[d.readability]})
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
                <dt>Status</dt>
                <dd>{COPY.confirmation.status}</dd>
              </dl>
            </article>
          );
        })}
      </div>

      <button
        type="button"
        className="secondary"
        onClick={() => {
          void clearOffice(code).then(() => setRequests([]), () => setLoadError(true));
          clearLocalPrototypeData();
        }}
      >
        Clear prototype data
      </button>
    </section>
  );
}
