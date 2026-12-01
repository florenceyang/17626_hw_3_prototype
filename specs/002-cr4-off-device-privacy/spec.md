# Feature 002 — CR-4: Nothing the applicant told us stays on the device

Accumulated-mode spec for change request **A4-CR-4** (packet D3). This spec
states **only what changes** relative to feature `001-legal-aid-intake-form/`
and **what must not change**. It does not restate V2 behavior. Where V2 is
silent, V2 still applies. Where this spec says otherwise, this spec applies.

- **Change classification:** change of intent (V2 is silent about what happens
  to answers on the device after submission; it actively keeps them in
  `localStorage`).
- **Introduces:** new requirements **FR-027** through **FR-031** and new
  success criteria **SC-010** through **SC-014**, mapped to acceptance
  criteria **AC-1 … AC-5** in `docs/a4/quality-requirement.md`.
- **Targets softgoal G-408** (minimize applicant data left on device,
  satisfying G-403 and G-68). Takes priority over G-410 via **K15**
  (continuation of A3's K12).
- **Baseline:** Prototype V2 fails every acceptance criterion
  (`docs/a4/quality-requirement.md` §7).

## 1. What changes

### 1.1 New requirements

| ID | Requirement | AC |
| --- | --- | --- |
| **FR-027** | Once the office has acknowledged a submitted help request, the applicant's device MUST NOT persist any answer, document metadata or confirmation number from that request in any browser storage of the app's origin (`localStorage`, `sessionStorage`, IndexedDB, Cache Storage, cookies). The only exception is a logged-in applicant's account record, which may contain the nickname and a status entry (confirmation number + date + status). | AC-1, AC-5 |
| **FR-028** | After acknowledgment, no in-app route, reload, Back-button navigation, in-tab hash navigation or back-forward cache restore on the applicant's device SHALL render the submitted request's answers, document metadata or confirmation number. The in-memory intake state is reset at the same moment, keeping only a minimal confirmation receipt (confirmation number, callback message, document types received) for the currently-open confirmation screen. | AC-2 |
| **FR-029** | The submitted request SHALL be held by a mock office store that lives off the applicant's device and is reachable from a different device. The mock office store MUST operate in the deployed Prototype V3, not only in local development. The staff list SHALL read from this store and MUST require a mock staff sign-in before showing any row. | AC-3 |
| **FR-030** | The confirmation screen SHALL show the confirmation number once, with a plain-language instruction that the number will not be shown again on this device. The screen's content SHALL fit within the 360×640 phone viewport without scrolling. The confirmation number SHALL NOT be copied to the clipboard, downloaded, or sent anywhere automatically. | AC-4 |
| **FR-031** | Erasure of the applicant's answers SHALL happen only after the mock office store acknowledges the submission. If the store rejects or times out, the answers stay in memory (never in storage), the applicant sees a plain retry message, and retrying never produces a duplicate request in the store. | AC-3 |

### 1.2 New success criteria

| ID | Criterion | Linked AC |
| --- | --- | --- |
| **SC-010** | An automated Playwright scan of all browser storage areas of the app's origin after an anonymous submission finds zero matches for the sentinel answer values, the entered dates, the document filename, any `Q-` key, and the confirmation number. | AC-1 |
| **SC-011** | After submission, clicking Browser Back, reloading any app route, setting `location.hash` to any app route, and dispatching a back-forward cache restore each leaves the page free of answers, document names, and confirmation number. | AC-2 |
| **SC-012** | A second Playwright context (clean profile) reaches the staff sign-in gate on `#/staff` with zero rows, signs in with the mock staff code, and sees every submitted field from the first context's submission. The failure-and-retry case loses nothing and produces exactly one row. | AC-3 |
| **SC-013** | The confirmation screen contains both the confirmation number and an instruction that reads "will not be shown again on this device". Both fit inside 360×640 with no scroll. The storage scan finds no confirmation number. | AC-4 |
| **SC-014** | A logged-in applicant repeats SC-010 while logged in and again after logout. The saved draft of the submitted request is erased. Only the nickname and a minimal status entry (confirmation number, date, status) may remain on the device. | AC-5 |

### 1.3 Architectural changes

1. **Introduce an off-device mock office store.** This is served by a small
   server component bundled with the frontend:
   - A Vite plugin (`frontend/server/officeStorePlugin.ts`) that mounts
     `/api/office/requests` on `vite dev` and `vite preview`, backed by an
     in-process `Map<id, HelpRequest>`.
   - A parallel Vercel-compatible handler (`frontend/api/office/requests.ts`)
     for hosted deployment. The handler keeps the same contract and a
     per-instance in-memory map (the assumption in
     `docs/a4/quality-requirement.md` §5 is that the prototype is deployed on
     a host that can run a serverless function; in-memory volatility is
     acceptable for a mock).
   - This **overrides** Principle IV ("no server code, proxies, or API
     routes") of the V2 constitution for feature 002 only. Feature 001's
     client-side-only property is preserved for every flow that does not
     involve submitting a request or reading the staff list; see §2.
2. **Remove request writes from browser storage.** The `lai.v1.requests`
   `localStorage` key is no longer written or read. The storage adapter
   (`frontend/src/state/storage.ts`) keeps only its accounts functions.
3. **Receipt pattern on submission.** The intake store (`intakeStore.tsx`)
   submits via the office store client (`officeStore.ts`) and keeps only a
   minimal receipt in memory (`{ confirmationNumber, callbackMessage,
   documentsReceived, submittedAtIso }`). The full `HelpRequest` is held by
   the office store and never returned to the applicant's device again.
4. **Mock staff sign-in.** A fixed staff code (published in `README.md` for
   grading, default `STAFF-2026`) unlocks the staff list for the current tab
   only. The unlocked flag lives in `sessionStorage` under
   `lai.v2.staffUnlocked` and is explicitly cleared by Quick Exit and by the
   staff list's **Sign out** button. An applicant's browser never has this
   flag set unless the applicant deliberately types the code.
5. **Clear prototype data** now calls the store's `DELETE` endpoint in
   addition to clearing accounts; it remains behind the staff sign-in.
6. **Callback message and documents received are returned by the store**
   alongside the confirmation number, so the receipt is complete even though
   the receipt-holder does not know the answers.

## 2. What must not change

The following behavior from V2 and feature 001 remains in force unchanged
except where §1 explicitly overrides it.

- **Constitution Principles I (every artifact ties to a spec ID), II (tests
  named by spec ID), III (plain-language text), V (traceability check in
  CI)** apply to the files added by this feature. Principle IV is overridden
  **only** for the two new endpoints under `/api/office/*` and their bundled
  server plugin; no other network call is introduced.
- **FR-001 to FR-026** continue to hold. In particular:
  - **FR-003** Quick exit works in one action on every screen, including the
    confirmation screen. Quick exit additionally clears the staff-unlock
    flag.
  - **FR-011** Private danger answers given while a helper was present are
    never shown on later applicant screens.
  - **FR-014** A request is urgent when the court date is within 7 days or
    danger is reported; the urgency result produced by the submission must
    not change.
  - **FR-017** Missing required documents are recorded on the request.
  - **FR-018 / FR-019** Logged-in applicants can save and resume unsent
    drafts; drafts of unsent requests remain in the account's `localStorage`
    entry (nothing in this feature forbids a draft, only answers of
    **sent** requests).
  - **FR-020** Logged-in applicants see "Waiting for staff review" for each
    submitted request. The status value is now read from the office store,
    not from the device.
  - **FR-021** The confirmation screen shows the confirmation number, the
    documents received, and the callback time. **FR-030** adds a sentence
    without removing any of this.
  - **FR-023 / SC-009** The staff list shows each request's urgent flag,
    number of "not sure" answers, missing documents and unverified court
    date. **FR-029** gates the list behind a sign-in but does not change
    what the list shows once unlocked.
  - **FR-026** The staff list and the store are visibly labeled as
    simulated.
- **Performance boundary (AC-1).** Over 10 runs on the project's Playwright
  phone profile, the time from pressing "Send my request" to the confirmation
  number appearing has a median ≤ 1 s and a maximum ≤ 2 s. V2 baseline was
  59 ms median / 63 ms max with no network; the off-device round trip is
  local in dev and single-hop in production.
- **Existing US1–US5 and a11y e2e suites, unit tests, component tests** keep
  passing. They may change only where the mock staff sign-in or the
  off-device store requires it, and no assertion about applicant-visible
  behavior is removed.

## 3. Scope

- **In scope:** from the moment of submission onward, both anonymous and
  logged-in applicants; the staff list; the Confirmation screen; the mock
  office store; the mock staff sign-in; account status entries.
- **Out of scope:** pre-submission drafts (A4-CR-2's concern), browser
  history that the site was visited, phone photo gallery, browser autofill,
  forensic disk recovery, real authentication, real network security, real
  privacy policy wording, UI changes unrelated to the five acceptance
  criteria.

## 4. Open issues preserved from A3

- **K12** (G-10 vs G-68) — resolved in favor of G-68 by this feature; status
  updated.
- **K13 / K14** (nickname-only accounts) — unchanged by this feature.
- **K15** (G-410 vs G-408, new) — resolved in favor of G-408; a saved draft
  of a request that was **just submitted** is erased with it, but drafts of
  unsent requests remain allowed.
