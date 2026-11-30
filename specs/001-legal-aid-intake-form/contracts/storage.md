# Contract: In-Browser Storage

Revised for A4-CR-4 (FR-027). Browser storage holds only mock accounts and their **unsent**
drafts. Submitted requests live in the mock office store
([office-store.md](./office-store.md)), never on the applicant's device.

| Key | Value | Written when | Read by |
|---|---|---|---|
| `lai.v1.accounts` | JSON object mapping nickname to `{ nickname, draft }` | Account created, or draft saved | Account screens (FR-018, FR-019) |

## Rules

- **Version prefix**: the `v1` in each key is the schema version. A change that breaks the
  schema uses a new prefix and ignores old data.
- **Anonymous drafts**: never written to storage (R4).
- **Submitted requests**: never written to storage. When the office store acknowledges a
  logged-in applicant's request, that account's draft is set to `null` (FR-027, US6-AS5). If the
  store does not acknowledge, nothing new is written; the draft stays in memory (US6-AS3).
- **Status entries**: not stored on the device. The account page reads them from the office
  store (FR-020, R15).
- **Legacy V2 data**: on start-up the app removes `lai.v1.requests` and strips
  `submittedConfirmationNumbers` from stored accounts (R15).
- **No other browser storage**: the app writes nothing to sessionStorage, IndexedDB, Cache
  Storage, or cookies. Office-store responses carry `Cache-Control: no-store`.
- **Uploaded files**: only metadata is kept in drafts and sent to the office store, never file
  contents (R4).
- **Quick exit**: clears in-memory state only. It does not erase accounts or their unsent
  drafts.
- **Prototype reset**: the staff list's "Clear prototype data" button (after the mock staff
  sign-in) clears the office store and removes `lai.v1.accounts` from this browser.
- **Bad stored data**: if stored JSON cannot be parsed, the app treats the key as empty and does
  not crash.
