# Quality requirement (Step 3)

Packet D3, request A4-CR-4. Written against Prototype V2 (branch `v2`, commit `7e4a3d4`). Goal, FR and file names follow `docs/a4/change-request-analysis.md` (Steps 1 and 2).

## 1. Selected change request

**A4-CR-4. Carmen, intake paralegal:**

> "A lot of our clients use a phone borrowed from family or a computer at the library. After they've sent their request, I don't want what they told us sitting on that device for the next person to find."

**Stated reason:** a relative or the next library patron who finds a client's answers could learn about the eviction or the danger the client reported.

## 2. Requirement

**QR-CR4 (new requirement; assign the next free FR number).** Once the office has acknowledged a submitted help request, the applicant's device MUST NOT keep anything the applicant told us, and the app MUST NOT show it again on that device.

In detail:

1. **Nothing in device storage.** After the acknowledgment, no answer (including `Q-DANGER-*`) and no document metadata from that request is held in any browser storage of the app's origin: `localStorage`, `sessionStorage`, IndexedDB, Cache Storage or cookies.
2. **Nothing on the app's pages.** After the acknowledgment, no app route, reload or Back step on that device shows those answers. The in-memory request is reset at the same moment, keeping only the confirmation number for the open confirmation screen.
3. **The office copy lives off the device.** The submitted request is held by a mock office store that is not the applicant browser's storage. The staff list reads that store, and shows rows only after a mock staff sign-in.
4. **The applicant still gets the confirmation number.** The confirmation screen shows it once, with a plain instruction to write it down because it will not be shown again on this device.
5. **No request is lost.** Answers are erased only after the office store acknowledges the request. If it does not, the answers stay in memory (never in storage) and the applicant can retry.

**Scope.** From the moment of submission onward, for anonymous and logged-in applicants. In-progress drafts before submission are A4-CR-2's concern and are unchanged, except that a draft of the request just submitted is erased with it. Out of scope because the app cannot control them: browser history showing that the site was visited, the phone's photo gallery, browser autofill, and forensic recovery.

## 3. Acceptance criteria

All automated checks run in the repository's phone profile (Chromium, 360 × 640, touch). Unless stated otherwise the scenario is the one used for the V2 baseline: eviction path, court date in 3 days, danger answer "yes", with a distinctive sentinel value typed into every free-text field (for example `ZZ-SENTINEL-1`).

### AC-1 Nothing the applicant told us remains in device storage

- **What is measured:** the browser storage of the app's origin (`localStorage`, `sessionStorage`, IndexedDB, Cache Storage, cookies) on the applicant's device, after an anonymous applicant submits and the confirmation screen is shown.
- **How the criterion is measured:** automated Playwright e2e test. Run the scenario, submit anonymously, wait for the confirmation screen, then dump every storage area of the origin and search the dump for (a) each sentinel value, (b) the notice and court dates entered, (c) any key or value containing `Q-`, and (d) any document file name. Repeat the search after a reload.
- **Target:** zero matches, and no `lai.*` key at all remains for an anonymous applicant.
- **Minimum acceptable:** zero matches for (a) to (d). A key that holds no applicant-supplied data (for example a language setting) may remain.
- **Boundary:** submission must not get slower or less reliable: the confirmation screen appears as it does on V2, and all existing `us1` to `us5` e2e suites still pass. FR-003 is unchanged: quick exit still works in one action on every screen, including the confirmation screen.

### AC-2 The next person cannot reach the answers through the app

- **What is measured:** what the app shows on the same device and browser after submission, to a person who is not staff: every app route, a reload, and the Back button.
- **How the criterion is measured:** automated Playwright e2e test in the same browser context as the submission. After the confirmation screen: (1) press Back as many times as there were steps; (2) reload; (3) open `#/`, `#/confirmation`, `#/staff` and `#/account` directly; (4) simulate a back-forward cache restore (`pageshow` with `persisted`). After each step, assert that the page text and the URL contain no sentinel value, no danger answer, no entered date and no document name.
- **Target:** no step shows any answer; after a reload or direct visit, `#/confirmation` shows the neutral start page, not "We have your request"; `#/staff` shows no rows without the mock staff sign-in.
- **Minimum acceptable:** no step shows any answer or the confirmation number, and `#/staff` shows no rows without the mock staff sign-in. A reloaded `#/confirmation` may still show a message with no request data.
- **Boundary:** before submission, Back must keep working as on V2 (answers are kept while the applicant moves between questions), and FR-011 still hides the private danger answers on the review screen.

### AC-3 The office still receives the whole request

- **What is measured:** the request as seen by staff on a different device, and what happens when the office store does not acknowledge.
- **How the criterion is measured:** automated Playwright e2e test with two browser contexts. Context A (applicant) runs the scenario and submits. Context B (clean profile, mock staff sign-in) opens the staff list and the request. Compare every submitted answer, the urgency flag and the missing-document flags with what was entered. Second case: make the mock office store reject the submission, then assert that the applicant sees a retry message, that storage is still empty of answers (AC-1 search), and that a retry delivers the request.
- **Target:** in 10 of 10 runs, context B shows every submitted field with no reload needed, and the failure case loses nothing.
- **Minimum acceptable:** in 10 of 10 runs, context B shows every submitted field after at most one manual refresh, and the failure case loses nothing. No lost or partial request is acceptable.
- **Boundary:** FR-023 and SC-009 (staff list, urgent requests first) and G-95 (missing documents tracked on the record) behave as on V2. The mock office store stays a mock: no real backend, no real personal data.

### AC-4 The applicant still gets the confirmation number

- **What is measured:** the confirmation screen shown to the applicant straight after submission (FR-021), given that the number will not be stored on the device.
- **How the criterion is measured:** automated component and e2e test: the confirmation screen contains the confirmation number and the instruction to write it down because it will not be shown again on this device, and both are inside the 360 × 640 viewport without scrolling. The AC-1 search is extended to the confirmation number. Manual check: three people unfamiliar with the form submit a test request and are asked afterwards what their number is for and what happens next.
- **Target:** number and instruction visible without scrolling; the number is in no storage area; 3 of 3 people can say that staff will contact them and that they should keep the number.
- **Minimum acceptable:** number and instruction are on the confirmation screen (scrolling allowed) and the number is in no storage area.
- **Boundary:** no new step before Submit, and the number is never copied to the clipboard, downloaded or sent anywhere automatically. The instruction text keeps the plain-language level of the rest of the form (G-155).

### AC-5 A logged-in applicant's submitted request is not left on the device either

- **What is measured:** device storage and the account page for an applicant who is logged in when submitting, including the saved draft of that request (FR-018) and the status list (FR-020).
- **How the criterion is measured:** automated Playwright e2e test. Create an account, save a draft part-way, resume, finish the scenario and submit. Run the AC-1 storage search while still logged in, and again after logging out. Open `#/account` logged in and logged out, and search the page for the sentinel values.
- **Target:** zero matches in storage in both states; the status list shows only confirmation number, date and status, read from the mock office store after login; after logout no data from the account's requests remains on the device.
- **Minimum acceptable:** zero matches for answers and document metadata in both states, and the saved draft of the submitted request is gone. A status entry holding only confirmation number, date and status may remain on the device.
- **Boundary:** FR-018 and FR-019 are unchanged for drafts that have not been submitted: a logged-in applicant can still save and resume. FR-020 still shows the status of the request.

## 4. Supporting analysis

### Obstacle refinement

- **Softgoal added:** G-408 Minimize[ApplicantDataLeftOnDevice] (after submission), contributing to G-403 and G-68. G-69 (Avoid ContactWithLegalAidRevealed Via OtherTrace) is brought into the sprint model.
- **Obstacle:** SubmittedAnswersRetainedOnSharedDevice. Likelihood High (reproduced, check 4), criticality Major (the exposure cannot be undone).
- **Refinement into the conditions that each let the next person find the answers:**

| Sub-obstacle | Where it happens in V2 | Resolved by |
| --- | --- | --- |
| Answers persisted in device storage | `lai.v1.requests` written on submit (`state/storage.ts`, contracts/storage.md) | AC-1 |
| Answers shown again by an app page | `#/staff` reads the same browser's storage; `#/confirmation` and `lastSubmitted` stay in memory | AC-2 |
| Answers kept through the account | saved draft and submitted list in `state/accounts.ts` | AC-5 |
| Resolution creates MockStaffListLosesRequests | staff list has no other source than the device | AC-3 |
| Resolution creates ConfirmationNumberLostAfterLeaving | number only on the confirmation screen | AC-4 |

### Data flow and STRIDE (information disclosure)

```mermaid
flowchart LR
  A[Applicant] -->|answers, document metadata| F[Intake form in browser]
  F -->|V2: full request on submit| L[(Device storage: lai.v1.requests)]
  L -->|V2: read on same browser| S[Staff list #/staff]
  F -.->|QR-CR4: full request| O[(Mock office store, off device)]
  O -.->|QR-CR4: after staff sign-in| S
  O -.->|acknowledgment + confirmation number| F
  N[Next user of the device] -->|opens browser| L
  N -->|opens app pages, Back| F
```

Solid lines are V2. Dotted lines are the flows QR-CR4 introduces; the solid flows into and out of device storage are removed. The trust boundary that matters is between the applicant's device (shared, untrusted after the applicant leaves) and the office.

| # | Threat (the next user of the device…) | STRIDE | V2 today | Criterion |
| --- | --- | --- | --- | --- |
| T1 | reads the stored request in browser storage | Information disclosure | Possible: 1,329 bytes incl. `Q-DANGER-*` | AC-1 |
| T2 | opens `#/staff` and reads the request | Information disclosure | Possible: 1 row listed | AC-2 |
| T3 | presses Back or reopens the tab and sees answers or the confirmation | Information disclosure | `#/confirmation` still shows in the same tab; Back not yet measured | AC-2 |
| T4 | logs in to nothing, but finds the account's draft or submitted request in storage | Information disclosure | Expected by design; not yet measured | AC-5 |
| T5 | request erased from the device before the office has it | Denial of service (to the applicant) | Not applicable in V2 | AC-3 |
| T6 | opens `#/staff` on any device with no credential | Elevation of privilege | Possible: no gate | AC-2, AC-3 |
| T7 | sees the site in browser history, photos in the gallery, autofill suggestions | Information disclosure | Possible | Out of scope: outside the app's control (see Assumptions) |

Spoofing, tampering and repudiation add no threat specific to this request in a mocked prototype and are not analyzed further.

## 5. Assumptions

| Assumption | Reason | Evidence that would overturn the assumption |
| --- | --- | --- |
| "What they told us" means the answers and document metadata, including the private danger answers. It does not include the bare fact that the site was visited. | Carmen's stated reason is that the next person learns "about the eviction or the danger". The app cannot remove browser history. | Carmen says the visit itself must leave no trace (then G-69 needs its own requirement, for example guidance on private browsing). |
| "After they've sent their request" starts when the office acknowledges the request. | Erasing earlier could lose the request (G-317). | Carmen wants answers cleared even when sending fails. |
| The next user is a casual finder (relative, library patron), not a forensic expert. | Carmen names "the next person"; the prototype cannot defend against disk forensics. | A stakeholder reports an abuser using recovery tools or inspecting browser developer tools is the main threat (developer tools are already covered by AC-1). |
| A mock office store can live off the applicant's device in the prototype, for example a development-server endpoint that keeps requests in memory. | research.md R4 keeps everything in one browser only so the mock staff list can see it; any store the applicant's browser does not keep serves the same purpose. | The course or the project constitution forbids anything beyond a static frontend. Then the office copy must be simulated differently and AC-3 rewritten. |
| A mock staff sign-in (a fixed staff code) is enough to stand for real staff authentication. | Without any gate, `#/staff` on the applicant's device would show the request again from the office store. | Staff pages are required to stay open in the prototype for grading or demos. |
| Applicants can keep a confirmation number without the device: they write it down, and staff call them back anyway. | Staff contact the applicant after intake; Gloria was already unsure what the number was for (Gl:10). | In the AC-4 manual check, people cannot say what to do with the number, or Carmen reports clients routinely need to look it up later. |
| For a logged-in applicant, confirmation number, date and status alone do not count as "what they told us". | They contain no answers, and FR-020 needs them. | Carmen or Daniel says a visible legal-aid status entry on a shared device is itself a danger (then the AC-5 minimum must rise to the target). |
| Uploaded documents are metadata only, as in V2. | Analysis assumption for CR-2 and CR-4; no photo bytes are stored by the app. | Real file contents start being stored or cached by the app. |

## 6. Trade-off

**What gave ground: G-155 (intake low-effort for the non-expert applicant) and G-10 (progress saved and resumable), in favor of G-68 and G-403.**

- The applicant can no longer come back to the device and see what was sent or look up the confirmation number. The number is shown once (AC-4).
- A4-CR-2 (keep answers without an account) is not selected and its conflict with this request stays marked in the goal model (K12, G-10 vs G-68). QR-CR4 does not forbid an in-progress draft, but any draft must be erased on submission and by quick exit.
- The prototype's simplicity also gave ground: research.md R4's single-browser mock is replaced by an off-device mock office store and a staff sign-in, so demonstrating FR-023 now needs a second browser context.

**Why the stakeholders can accept the loss:**

- **Gloria (applicant):** the loss costs her effort, not her request. Staff still have everything and will call her. The harm on the other side cannot be undone: once a relative has read the danger answer, G-68 has failed (criticality Major against Minor).
- **Carmen (intake):** she asked for this, and it does not add work for her: the request arrives complete (AC-3).
- **Daniel (attorney):** nothing he relies on changes. Urgency ordering and missing-document tracking are held as boundaries in AC-3.

## 7. Baseline on Prototype V2

Measured on branch `v2` (`7e4a3d4`) with the scratch spec `zz-a4-baseline.spec.ts` (check 4 of the analysis). Rows marked "not run" still need a baseline run before this file is final.

| Criterion | Result on V2 | Passes? | Evidence |
| --- | --- | --- | --- |
| AC-1 | After an anonymous submission, `localStorage["lai.v1.requests"]` holds 1,329 bytes with every answer, including `Q-DANGER-*`. | No | Check 4. contracts/storage.md: "Written when: On submit". |
| AC-2 | `#/staff` on the same browser lists the request (1 row), with no sign-in. `#/confirmation` still shows "We have your request" in the same tab. Back, reload and back-forward cache steps: not run. | No | Check 4. Remaining steps to be added to the scratch spec. |
| AC-3 | Same browser: staff list shows the request. Second browser context: not run; expected to show nothing, because the staff list reads the applicant browser's `localStorage` (research.md R4). Failure case does not exist in V2. | Not run (expected No as written) | Check 4 for the same-browser part; R4 for the expectation. |
| AC-4 | Confirmation screen shows "We have your request". Whether the number is visible without scrolling: not run. No write-it-down instruction exists in V2, and the request stays in storage. | Not run (expected No) | Check 4; `pages/Confirmation.tsx`, `config/copy.ts`. |
| AC-5 | Not run. Expected: saved draft and submitted request remain in `localStorage` after submission and after logout (`state/accounts.ts`: `addSubmitted`, `saveDraft`). | Not run (expected No) | contracts/storage.md; to be measured with a logged-in run of the scenario. |
