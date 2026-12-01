# Feature 002 — Implementation plan

Plan for `spec.md` in this directory. Covers only what this feature adds or
changes. Everything else continues from `../001-legal-aid-intake-form/plan.md`.

## Stack additions

- **Vite plugin** (`frontend/server/officeStorePlugin.ts`) exposing three
  routes on the dev and preview servers:
  - `POST /api/office/requests` — body is a submitted `HelpRequest`, returns
    `{ confirmationNumber, callbackMessage, documentsReceived,
    submittedAtIso }`. Idempotent on `id`.
  - `GET /api/office/requests` — returns an array of submitted
    `HelpRequest`s, newest first. Used only by the staff list.
  - `DELETE /api/office/requests` — empties the store. Used by staff "Clear
    prototype data" and by test setup.
- **Vercel-compatible function** (`frontend/api/office/requests.ts`) with
  the same contract for hosted deployment. The function uses a module-level
  `Map` (acceptable mock behavior; data loss on cold start is explicitly
  called out as an accepted trade-off in `docs/a4/quality-requirement.md`
  §5).
- No other dependencies are added.

## Client-side changes

### New modules

- `src/state/officeStore.ts` — async client wrapping the three endpoints.
  Exposes `submitToOffice(request)`, `listOfficeRequests()`,
  `clearOfficeRequests()`, and a typed `OfficeReceipt`.
- `src/state/staffAuth.ts` — `isStaffUnlocked()`, `tryUnlock(code)`,
  `lockStaff()`. Backed by `sessionStorage['lai.v2.staffUnlocked']`.

### Modified modules

- `src/state/storage.ts` — delete `REQUESTS_KEY`, `loadRequests`,
  `saveRequest`. `clearPrototypeData` keeps clearing `ACCOUNTS_KEY` and
  additionally calls `clearOfficeRequests()` (and `lockStaff()`).
- `src/state/intakeStore.tsx` — `submit` becomes async, calls
  `submitToOffice(request)`, dispatches `submitted` only when the store
  acknowledges. On failure, dispatches `submitFailed(error)` and keeps the
  draft in memory. `lastSubmitted` is replaced by `receipt: OfficeReceipt |
  null`. In `completeLogin`, the post-login "attach to account" branch no
  longer copies the request into storage; it calls the store to update the
  request's `ownerNickname` (POST with the same id).
- `src/pages/Confirmation.tsx` — reads `receipt` instead of the full
  request. Adds the FR-030 instruction line. Uses the receipt's
  `documentsReceived` list for the "Documents we received" block.
- `src/pages/StaffList.tsx` — gates everything behind
  `isStaffUnlocked()`. The sign-in form accepts the mock code shown in the
  README and uses `tryUnlock`. On unlock, fetches via `listOfficeRequests()`.
  Adds a **Sign out** button that calls `lockStaff()`. **Clear prototype
  data** calls `clearPrototypeData()` which now covers the office store.
- `src/pages/IntakeForm.tsx` — surfaces the submit error state with a
  **Try again** button that re-dispatches submit.
- `src/config/copy.ts` — adds `confirmation.doNotStoreNotice`,
  `staff.signInTitle`, `staff.signInHint`, `staff.badCode`, `staff.signOut`,
  `submit.retryTitle`, `submit.retryBody`.
- `src/state/accounts.ts` — `statusesFor` continues to return items from the
  local `submittedConfirmationNumbers`, but each item's `status` is
  refreshed via `listOfficeRequests()` when the Account page mounts (async).
  If the store does not have the confirmation number, the status is
  "Not available from this device" (no answers are shown).
- `vite.config.ts` — register `officeStorePlugin()`. Remove the "static
  build only" comment and replace with a pointer to `spec.md` §1.3.

## Tests

- **Unit** — `tests/unit/storage.test.ts` is reduced to accounts behavior.
  New `tests/unit/officeStore.test.ts` covers client success, failure, and
  deduplication against a `fetch` mock.
- **Component** — `tests/component/StaffList.test.tsx` is rewritten: seed
  the store via `fetch` mocking, test the sign-in gate, then the row
  rendering (which continues to assert FR-023/SC-009 / FR-026 / FR-011).
- **E2E** — new specs, each pinned to FR-027…FR-031 and SC-010…SC-014:
  - `tests/e2e/cr4-ac1.spec.ts` — scan every storage area after
    submission and after reload. Also measures the submit→confirmation
    latency over 10 runs.
  - `tests/e2e/cr4-ac2.spec.ts` — back/forward/hash/reload/bfcache after
    submission.
  - `tests/e2e/cr4-ac3.spec.ts` — two contexts (applicant + staff), plus
    the failure+retry case via `page.route`.
  - `tests/e2e/cr4-ac4.spec.ts` — FR-030 instruction, viewport fit, storage
    scan for confirmation number.
  - `tests/e2e/cr4-ac5.spec.ts` — logged-in applicant storage scan before
    and after logout; account page shows only status entries.
- **Helpers** — `tests/e2e/helpers.ts#resetApp` is updated to also call
  `fetch('/api/office/requests', { method: 'DELETE' })`. Existing `us4` and
  `a11y` specs are updated to perform the staff sign-in before asserting on
  the list.

## Non-functional constraints carried from `spec.md`

- No regression on FR-001–FR-026.
- Performance boundary verified as part of AC-1.
- Traceability check (`npm run trace`) must still pass; every new test
  title cites at least one of the new FR or SC IDs.
