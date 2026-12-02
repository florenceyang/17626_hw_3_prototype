import { COPY } from "../config/copy";
import { DOCUMENT_RULES_BY_TYPE } from "../config/documents";
import { navigate } from "../router";
import { useIntake } from "../state/intakeStore";

// T032/T047 + Feature 002:
// - FR-021 confirmation number and its purpose, documents received, callback.
// - FR-022 no eligibility outcome.
// - FR-011 no private answers shown here.
// - FR-028 only the in-memory receipt is read; reloads and direct navigation
//   show "No request to show" because the receipt is not persisted.
// - FR-030 adds the "will not be shown again on this device" instruction.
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

  const receivedTypes = receipt.documentsReceived;

  return (
    <section className="confirmation">
      <h1>{COPY.confirmation.title}</h1>

      <div className="card">
        <p className="conf-number" data-testid="confirmation-number">
          {receipt.confirmationNumber}
        </p>
        <p>{COPY.confirmation.numberPurpose}</p>
        {/* FR-030 */}
        <p className="notice" data-testid="confirmation-do-not-store">
          {COPY.confirmation.doNotStoreNotice}
        </p>
      </div>

      <h2>When we will call</h2>
      <p className="callback" data-testid="callback">
        {receipt.callbackMessage}
      </p>

      <h2>{COPY.confirmation.docsTitle}</h2>
      <div data-testid="docs-received">
        {receivedTypes.length === 0 ? (
          COPY.confirmation.none
        ) : (
          <ul>
            {receivedTypes.map((type) => (
              <li key={type}>{DOCUMENT_RULES_BY_TYPE[type]?.label ?? type}</li>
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
          onClick={() => navigate("account")}
        >
          Create an account or log in to check status
        </button>
      )}
    </section>
  );
}
