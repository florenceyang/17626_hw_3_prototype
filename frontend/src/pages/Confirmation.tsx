import { COPY } from "../config/copy";
import { DOCUMENT_RULES_BY_TYPE } from "../config/documents";
import { navigate } from "../router";
import { useIntake } from "../state/intakeStore";

// T032/T047/T071: FR-021 (number and its purpose, documents received, callback), FR-022 (no eligibility outcome),
// FR-011 (no private answers are shown here at all), FR-027 (the number is shown once, from an in-memory
// receipt; the write-down instruction sits right under it, inside the first 640 px: US6-AS4).
export function Confirmation() {
  const intake = useIntake();
  const { receipt, loggedInNickname } = intake.state;

  if (!receipt) {
    return (
      <section>
        <h1>No request to show</h1>
        <button type="button" className="primary" onClick={() => navigate("welcome")}>
          Go to the start
        </button>
      </section>
    );
  }

  return (
    <section className="confirmation">
      <h1>{COPY.confirmation.title}</h1>

      <div className="card">
        <p className="conf-number" data-testid="confirmation-number">
          {receipt.confirmationNumber}
        </p>
        <p className="write-down" data-testid="write-down">
          <strong>{COPY.confirmation.writeDown}</strong>
        </p>
        <p>{COPY.confirmation.numberPurpose}</p>
      </div>

      <h2>When we will call</h2>
      <p className="callback" data-testid="callback">
        {receipt.callbackMessage}
      </p>

      <h2>{COPY.confirmation.docsTitle}</h2>
      <div data-testid="docs-received">
        {receipt.receivedTypes.length === 0 ? (
          COPY.confirmation.none
        ) : (
          <ul>
            {receipt.receivedTypes.map((type) => (
              <li key={type}>{DOCUMENT_RULES_BY_TYPE[type].label}</li>
            ))}
          </ul>
        )}
      </div>

      <h2>{COPY.confirmation.statusTitle}</h2>
      <p className="status" data-testid="status">
        {COPY.confirmation.status}
      </p>
      <p>{COPY.confirmation.statusExplain}</p>

      {loggedInNickname && (
        <button type="button" className="link" onClick={() => navigate("account")}>
          See my status
        </button>
      )}
      {!loggedInNickname && (
        <button
          type="button"
          className="link"
          data-testid="confirmation-account"
          onClick={() => {
            intake.requestLink();
            navigate("account");
          }}
        >
          Create an account or log in to check status
        </button>
      )}
    </section>
  );
}
