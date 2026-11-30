# Quality requirement (Step 3)

Packet D3, request A4-CR-4. Written against Prototype V2 (branch `v2`, commit `7e4a3d4`). Goal, FR and obstacle names follow `docs/a4/analysis.md` (Steps 1 and 2) and `docs/a4/a4_goal_model.py`.

Sections 1 to 3 are pasted into a Claude Code session that cannot see `docs/a4`. Wherever they cite an FR, SC or goal ID, they also say in words what it means.

## 1. Selected change request

**A4-CR-4. Carmen, intake paralegal:**

> "A lot of our clients use a phone borrowed from family or a computer at the library. After they've sent their request, I don't want what they told us sitting on that device for the next person to find."

**Stated reason:** a relative or the next library patron who finds a client's answers could learn about the eviction or the danger the client reported.

## 2. Requirement

**Refinement of the request:**

1. Carmen's words: "I don't want what they told us sitting on that device for the next person to find."
2. As a quality goal: after sending, nothing the applicant told us can be found on the device they used (privacy, so that a safety-sensitive situation is not exposed).
3. As a testable statement: once the office has acknowledged the request, no answer, document detail or confirmation number from it is held in the app's browser storage or shown by any app page on that device. The office still receives the whole request.
4. As a requirement: QR-CR4 below. Each numbered item maps to one acceptance criterion in section 3.

**QR-CR4 (new requirement; assign the next free FR number).** Once the office has acknowledged a submitted help request, the applicant's device MUST NOT keep anything the applicant told us, and the app MUST NOT show it again on that device.

In detail:

1. **Nothing in device storage (AC-1).** After the acknowledgment, no answer (including the danger answers `Q-DANGER-*`) and no document metadata from that request is held in any browser storage of the app's origin: `localStorage`, `sessionStorage`, IndexedDB, Cache Storage or cookies.
2. **Nothing on the app's pages (AC-2).** After the acknowledgment, no app route, reload, browser Back step or in-tab navigation on that device shows those answers. The in-memory request is reset at the same moment, keeping only the confirmation number for the open confirmation screen.
3. **The office copy lives off the device (AC-3).** The submitted request is held by a mock office store outside the applicant's browser. The store must keep working in the deployed prototype (Prototype V3 is deployed, not only run locally). The staff list reads that store and shows rows only after a mock staff sign-in.
4. **The applicant still gets the confirmation number (AC-4).** The confirmation screen shows it once, with a plain instruction to write it down because it will not be shown again on this device.
5. **No request is lost (AC-3).** Answers are erased only after the office store acknowledges the request. If it does not, the answers stay in memory (never in storage), and the applicant can retry.
6. **Accounts too (AC-5).** For an applicant logged in to the simulated account, the request's answers are not kept on the device either. The account may keep its nickname and a status entry (confirmation number, date, status) read from the office store.

**Scope.** From the moment of submission onward, for anonymous and logged-in applicants. In-progress drafts before submission are A4-CR-2's concern and are unchanged, except that a saved draft of the request just submitted is erased with it. Out of scope, because the app cannot control them: browser history showing that the site was visited, the phone's photo gallery, browser autofill, and forensic recovery.

**What must not change.** Behavior already promised by the V2 spec stays as it is, unless this requirement changes it. In particular:

- FR-003: quick exit works in one action on every screen.
- FR-011: private danger answers are never shown again on later applicant screens when a helper was present.
- FR-017: missing required documents are recorded on the request.
- FR-018 and FR-019: logged-in applicants can save and resume unsent drafts.
- FR-020: logged-in applicants see the status "Waiting for staff review".
- FR-021: the confirmation screen shows the number, the documents received and the callback time.
- FR-023 and SC-009: the staff list shows each request's urgent flag, number of "not sure" answers, missing documents and unverified court date.

## 3. Acceptance criteria

**Common conditions for every criterion.**

- **Device:** the repository's Playwright phone profile (Chromium, 360 × 640, touch, time zone America/New_York, clock fixed to a Tuesday at 10:00 am).
- **Data volume:** a fresh browser profile with no earlier app data, and one request per run.
- **Network:** the prototype's normal connection to its mock office store, except in the failure case of AC-3.

**Test scenario.** Unless a criterion says otherwise, every run uses this scenario:

- **Answers:** eviction path, filling in alone, notice date `2026-11-02`, court date 3 days after the fixed clock, first danger answer "yes", no subsidy, household size `17`, household income "yes" with amount `4321`.
- **Upload:** one eviction-notice photo named `ZZ-SENTINEL-notice.jpg`.

V2 has no free-text questions. The distinctive values above act as sentinels, and searches look for them, the two dates, the file name and the confirmation number.

### AC-1 Nothing the applicant told us remains in device storage

- **What is measured:** the browser storage of the app's origin (`localStorage`, `sessionStorage`, IndexedDB, Cache Storage, cookies) on the applicant's device. The actor is an anonymous applicant, measured after they submit and the confirmation screen appears, under the common conditions.
- **How the criterion is measured:** an automated Playwright e2e test.
  1. Run the scenario, submit, and wait for the confirmation screen.
  2. Dump every storage area of the origin, using `page.evaluate` for the web storage areas, IndexedDB `databases()` and `caches.keys()`, and `context.cookies()` for cookies.
  3. Search the dump for (a) `ZZ-SENTINEL-notice.jpg`, `4321` and `17` as stored values; (b) `2026-11-02` and the court date; (c) any key or value containing `Q-`; and (d) the confirmation number.
  4. Reload the page and repeat the search.
- **Target:** zero matches, and no `lai.*` key at all remains for an anonymous applicant.
- **Minimum acceptable:** zero matches for (a) to (d). A key that holds no applicant-supplied data (for example a language setting) may remain.
- **Boundary:**
  - **Performance must not get noticeably worse.** Over 10 runs, the time from pressing "Send my request" to the confirmation number appearing must have a median of 1 s or less and a maximum of 2 s or less, including the round trip to the mock office store. The V2 baseline is a 59 ms median and a 63 ms maximum, with no network.
  - **Existing tests:** the existing `us1` to `us5` and `a11y` e2e suites and the unit and component tests still pass. They may change only where the staff sign-in or the off-device store requires it, and no assertion about applicant-visible behavior may be removed.
  - **FR-003:** quick exit still leaves in one action on every screen, including the confirmation screen.

### AC-2 The next person cannot reach the answers through the app

- **What is measured:** what the app shows to a person who is not staff, on the same device and browser after submission, under the common conditions. This covers every app route, a reload, the browser Back button, in-tab navigation, and a back-forward cache restore.
- **How the criterion is measured:** an automated Playwright e2e test in the same browser context as the submission. After the confirmation screen:
  1. Press the browser Back button until it stops changing the page.
  2. Change `location.hash` to `#/`, then `#/confirmation`, then `#/staff`, without reloading.
  3. Open `#/`, `#/confirmation`, `#/staff` and `#/account` directly, and reload on each.
  4. Dispatch `pageshow` with `persisted: true` to simulate a back-forward cache restore.

  After each step, assert that the page text contains:

  - no sentinel value;
  - no entered date;
  - no document name;
  - no confirmation number;
  - no "We have your request";
  - no row (`[data-testid=staff-row]`) on the staff list.
- **Target:** no step shows any of these. The staff list shows a mock staff sign-in prompt and no rows.
- **Minimum acceptable:** no step shows any answer, document name or confirmation number, and the staff list shows no rows without the mock staff sign-in. A page may still show a neutral message with no request data, for example "No request to show".
- **Boundary:**
  - Before submission, the form's own in-page Back button keeps working as on V2: answers are kept while the applicant moves between questions. V2 form steps add no browser history entries, and that stays the same.
  - FR-011: private danger answers given with a helper present are still never shown on the review screen.

### AC-3 The office still receives the whole request

- **What is measured:** the request as staff see it on a different device, and what happens when the office store does not acknowledge. This is measured under the common conditions, plus a simulated store failure.
- **How the criterion is measured:** an automated Playwright e2e test with two browser contexts.
  - **Normal case:**
    1. Context A (the applicant) runs the scenario and submits.
    2. Context B (a clean profile standing in for the office computer) signs in with the mock staff code and opens the staff list.
    3. Compare the request in context B with what was entered: every answer, the urgent flag, the number of "not sure" answers, the missing documents and the unverified court date.
  - **Failure case:**
    1. Make the mock office store reject the submission, for example by routing its request to an error with `page.route`.
    2. Assert that the applicant sees a plain retry message, and that device storage still holds none of the answers (the AC-1 search).
    3. Remove the failure, retry, and assert that context B then receives exactly one copy of the request.
  - Repeat both cases 10 times.
- **Target:** in 10 of 10 runs, context B shows every submitted field without a manual refresh, and the failure case loses nothing and creates no duplicate.
- **Minimum acceptable:** in 10 of 10 runs, context B shows every submitted field after at most one manual refresh, and the failure case loses nothing. No lost, partial or duplicated request is acceptable.
- **Boundary:**
  - FR-023 and SC-009: the staff list shows each request's urgent flag, number of "not sure" answers, missing documents and court date labeled "Reported by applicant, not verified", as on V2.
  - FR-014: a request is urgent when the court date is within 7 days or danger is reported. The urgency result must not change.
  - FR-017: missing required documents are recorded on the request.
  - FR-026: the staff list and the store are visibly labeled as simulated.
  - The mock office store stays a mock: no real personal data, and no real authentication.

### AC-4 The applicant still gets the confirmation number

- **What is measured:** the confirmation screen shown to the applicant straight after submission (FR-021: confirmation number and what it is for, documents received, callback time), given that the number will not be stored on the device. Measured under the common conditions.
- **How the criterion is measured:**
  - **Automated (component and e2e test):**
    - The confirmation screen contains the confirmation number and an instruction to write it down because it will not be shown again on this device.
    - Both lie fully inside the 360 × 640 viewport without scrolling (bounding box bottom ≤ 640 px).
    - The AC-1 storage search finds the number nowhere.
  - **Manual:**
    1. Three people unfamiliar with the form each submit the scenario on a phone.
    2. Afterwards, ask each one what the number is for and what happens next.
    3. Record their words.
- **Target:** the number and the instruction are visible without scrolling; the number is in no storage area; 3 of 3 people say that staff will contact them and that they should keep the number.
- **Minimum acceptable:** the number and the instruction are on the confirmation screen (scrolling allowed); the number is in no storage area; at least 2 of 3 people answer correctly.
- **Boundary:**
  - Submitting takes no extra step.
  - The number is never copied to the clipboard, downloaded or sent anywhere automatically.
  - The rest of FR-021 (documents received, callback time) is unchanged.
  - The instruction keeps the plain-language level of the rest of the form: short sentences and no legal terms (goal G-155, an intake that is understandable and low-effort for non-experts).

### AC-5 A logged-in applicant's submitted request is not left on the device either

- **What is measured:** device storage and the account page for an applicant who is logged in to the simulated account when submitting, under the common conditions. This includes the saved draft of that request (FR-018) and the status list (FR-020).
- **How the criterion is measured:** an automated Playwright e2e test.
  1. Start the form, answer two questions, choose "Save and finish later", and create the account `zztester`.
  2. Reload, log in, choose "Continue my form", finish the scenario and submit.
  3. Run the AC-1 storage search while still logged in.
  4. Log out and run the search again.
  5. Log in again, open `#/account`, and search the page text for the sentinel values, dates and file name.
- **Target:**
  - Zero matches for answers, dates and document metadata in storage, in both states.
  - The saved draft of the submitted request is gone.
  - The account page shows only confirmation number and status, read from the mock office store.
  - After logout, no confirmation number from the account remains in device storage.
- **Minimum acceptable:**
  - Zero matches for answers, dates and document metadata in storage, in both states.
  - The saved draft of the submitted request is gone.
  - The nickname and a status entry holding only confirmation number, date and status may remain on the device.
- **Boundary:**
  - FR-018 and FR-019 are unchanged for drafts that have not been submitted: a logged-in applicant can still save and resume, and an applicant who is not logged in is still asked to log in to save.
  - FR-020 still shows "Waiting for staff review" for each submitted request.

## 4. Supporting analysis

### Obstacle refinement

- **Softgoal added:** G-408 Minimize[ApplicantDataLeftOnDevice] (after submission), contributing to G-403 and G-68. G-69 (Avoid ContactWithLegalAidRevealed Via OtherTrace) is brought into the sprint model. See `docs/a4/a4_goal_model.py`.
- **Obstacle:** SubmittedAnswersRetainedOnSharedDevice. Likelihood High (reproduced, analysis check 4). Criticality Major (the exposure cannot be undone).
- **Refinement into the conditions that each let the next person find the answers:**

| Sub-obstacle | Where it happens in V2 | Resolved by |
| --- | --- | --- |
| Answers persisted in device storage | `lai.v1.requests` written on submit (`state/storage.ts`, contracts/storage.md) | AC-1 |
| Answers shown again by an app page | `#/staff` reads the same browser's storage with no sign-in; in-tab navigation back to `#/confirmation` shows `lastSubmitted` again | AC-2 |
| Answers kept through the account | the account's submitted request stays in `lai.v1.requests` after logout (`state/accounts.ts`, `addSubmitted`) | AC-5 |
| The resolution creates MockStaffListLosesSubmittedRequests | the staff list has no source other than the applicant's device | AC-3 |
| The resolution creates ConfirmationNumberLostAfterLeaving | the number is only on the confirmation screen | AC-4 |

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

Solid lines are V2. Dotted lines are the flows QR-CR4 introduces, and the solid flows into and out of device storage are removed. The trust boundary that matters is between the applicant's device and the office. The device is shared, and untrusted once the applicant leaves.

| # | Threat (the next user of the device…) | STRIDE | V2 today (section 7) | Criterion |
| --- | --- | --- | --- | --- |
| T1 | reads the stored request in browser storage | Information disclosure | Possible: about 1.8 KB in `lai.v1.requests`, including `Q-DANGER-*`, the income, the dates and the file name | AC-1 |
| T2 | opens `#/staff` and reads the request | Information disclosure | Possible: 1 row, no sign-in | AC-2 |
| T3 | uses the still-open tab to go back to the confirmation | Information disclosure | Possible: in-tab navigation to `#/confirmation` shows "We have your request" and the number. Browser Back, reload and back-forward cache restore show nothing. | AC-2 |
| T4 | finds the account's submitted request in storage | Information disclosure | Possible: the full request stays in storage after logout | AC-5 |
| T5 | (not the next user) the request is erased from the device before the office has it | Denial of service (to the applicant) | Not applicable in V2 | AC-3 |
| T6 | opens `#/staff` on any device with no credential | Elevation of privilege | Possible: no gate | AC-2, AC-3 |
| T7 | sees the site in browser history, photos in the gallery, or autofill suggestions | Information disclosure | Possible | Out of scope: outside the app's control (see Assumptions) |

Spoofing, tampering and repudiation add no threat specific to this request in a mocked prototype, so they are not analyzed further.

## 5. Assumptions

| Assumption | Reason | Evidence that would overturn the assumption |
| --- | --- | --- |
| "What they told us" means the answers and document metadata, including the private danger answers. It does not include the bare fact that the site was visited. | Carmen's stated reason is that the next person learns "about the eviction or the danger". The app cannot remove browser history. | Carmen says the visit itself must leave no trace. G-69 would then need its own requirement, for example guidance on private browsing. |
| "After they've sent their request" starts when the office acknowledges the request. | Erasing earlier could lose the request (G-317). | Carmen wants answers cleared even when sending fails. |
| The next user is a casual finder (relative, library patron), not a forensic expert. | Carmen names "the next person". The prototype cannot defend against disk forensics. | A stakeholder reports that an abuser using recovery tools is the main threat. (Browser developer tools are already covered by AC-1.) |
| The mock office store runs as a small hosted endpoint, for example a serverless function on the same host as the deployed prototype, holding requests in memory or a free key-value store. | V3 must stay deployed and working, so a store that exists only on the local development server would break the deployed staff list. Any browser storage is on the device, so it cannot be the office copy. | The chosen host cannot run any server-side code. The office copy must then be simulated differently, for example by a separate deployed mock service, and AC-3 rewritten. |
| A mock staff sign-in (a fixed staff code shown in the prototype's README) is enough to stand for real staff authentication. | Without any gate, `#/staff` on the applicant's device would show the request again from the office store (T6). | Staff pages are required to stay open in the prototype for grading or demos. |
| Applicants can keep a confirmation number without the device: they write it down, and staff call them back anyway. | Staff contact the applicant after intake (FR-021). Gloria was already unsure what the number was for (Gl:10). | In the AC-4 manual check, people cannot say what to do with the number, or Carmen reports that clients routinely need to look it up later. |
| For a logged-in applicant, the nickname and a status entry (confirmation number, date, status) do not count as "what they told us". | They contain no answers, and FR-018 and FR-020 need them. In V2 the nickname is the whole simulated account. | Carmen or Daniel says that a visible legal-aid account on a shared device is itself a danger. The AC-5 minimum must then rise to the target, and the nickname must go too. |
| Uploaded documents are metadata only, as in V2. | No photo bytes are stored by the app (contracts/storage.md). | The app starts storing or caching real file contents. |
| **Numbers in the criteria:** | | |
| 360 × 640 Chromium phone profile, fixed clock | It is the V2 test profile (research.md R10, playwright.config.ts), so baseline and result are comparable. Most applicants use a phone (spec Assumptions). The fixed clock makes the court date and urgency repeatable. | Real-device checks show behavior that the emulated profile misses, for example browser-specific storage. |
| Distinctive values `17`, `4321`, `ZZ-SENTINEL-notice.jpg`, notice date `2026-11-02`, court date 3 days out, danger "yes" | V2 has no free-text questions, so values that are unlikely to appear by chance stand in for sentinels. A court date 3 days out and a "yes" danger answer make the request urgent and safety-sensitive, the case Carmen worries about. | A search hits one of these values for an unrelated reason. Then choose more distinctive values. |
| Median ≤ 1 s and max ≤ 2 s from "Send" to confirmation (AC-1 boundary) | V2 has no network step (59 ms median). The off-device store adds a round trip. About 1 s is the usual limit for an interaction to still feel immediate, and 2 s leaves room for a slow phone connection. | Usability checks show applicants pressing Send twice or abandoning at these times. Then tighten the limit. |
| 10 runs (AC-1 timing, AC-3) | Enough to show a median and a worst case, and to catch an intermittent lost request in an automated suite, while keeping the suite short. A lost request is never acceptable, so all 10 must pass. | Any flaky failure appears in repeated CI runs. Then raise the count, for example to 50. |
| At most one manual refresh (AC-3 minimum) | Staff in a real office reload their queue. The target of no refresh matches V2, where the list is read on opening. | Carmen says staff must see urgent requests without any action. |
| 3 people, at least 2 of 3 correct (AC-4) | A quick hallway check within the sprint, in the style of the SC-001 and SC-008 walkthroughs (4 of 5). With 3 people, one misunderstanding is tolerated at the minimum, but not at the target. | Two or more people misunderstand. The instruction then needs redesign, not a lower bar. |

## 6. Trade-off

**What gave ground: G-155 (an intake that is low-effort for the non-expert applicant) and G-10/G-410 (progress kept and resumable), in favor of G-68 (safety-sensitive situation not exposed) and G-403 (privacy and safety protected on the form).**

- The applicant can no longer come back to the device and see what was sent, or look up the confirmation number there. The number is shown once (AC-4).
- A4-CR-2 (keep answers without an account) is not selected, and its conflict with this request stays marked in the goal model as **K15 (G-410 vs G-408, G-408 prioritized)**. K15 revives the A3 conflict K12 (G-10 vs G-68). QR-CR4 does not forbid an in-progress draft, but any draft must be erased on submission and by quick exit.
- The prototype's simplicity also gave ground. research.md R4's single-browser mock is replaced by a hosted mock office store and a staff sign-in, so demonstrating FR-023 now needs a second browser context or device.

**Why the stakeholders can accept the loss:**

- **Gloria (applicant):** the loss costs her effort, not her request. Staff still have everything and will call her. The harm on the other side cannot be undone: once a relative has read the danger answer, G-68 has failed (criticality Major against Minor).
- **Carmen (intake):** she asked for this, and it adds no work for her, because the request arrives complete (AC-3). The staff sign-in is one extra step per session.
- **Daniel (attorney):** nothing he relies on changes. The urgent flag (FR-014) and missing-document tracking (FR-017) are held as boundaries in AC-3.

## 7. Baseline on Prototype V2

Measured on branch `v2` (`7e4a3d4`) on 2026-11-29 with the scratch Playwright spec `zz-a4-step3-baseline.spec.ts`, under the common conditions in section 3. Not committed to `v2`. V2 fails every criterion, so no criterion is too weak.

| Criterion | Result on V2 | Passes? | Evidence |
| --- | --- | --- | --- |
| AC-1 | After an anonymous submission, `localStorage` holds one key, `lai.v1.requests` (about 1.8 KB). The search finds the file name, `4321`, both dates, `Q-DANGER` and other `Q-` keys, and the confirmation number. A reload changes nothing. `sessionStorage`, IndexedDB, Cache Storage and cookies are empty. Timing boundary: median 59 ms, max 63 ms over 10 runs. | No | Baseline spec, AC-1 tests. contracts/storage.md: "Written when: On submit". |
| AC-2 | Browser Back from the confirmation screen returns to the welcome page with no data. Reload on `#/confirmation` and the back-forward cache restore show no data. **In-tab navigation (no reload) to `#/confirmation` shows "We have your request" and the number again.** `#/staff`, opened directly or reloaded, shows 1 row with the confirmation number and no sign-in. | No | Baseline spec, AC-2 tests. |
| AC-3 | Context B (clean profile) opens `#/staff` and sees 0 rows. The office on another device never receives the request, because the staff list reads only the applicant browser's `localStorage` (research.md R4). In the same context the staff list shows 1 row. The failure case does not exist in V2: submission cannot fail. | No | Baseline spec, AC-3 test. |
| AC-4 | The number is fully visible without scrolling (top at 136 px, bottom at 177 px of 640). The screen says "This is your confirmation number. Keep it. If you call us, give this number…" but **not** that it will not be shown again on this device. The number is stored in `localStorage`. Manual run: V2 does not pass. | No (number stored; instruction incomplete; manual run fails) | Baseline spec, AC-4 test; manual run; `pages/Confirmation.tsx`, `config/copy.ts`. |
| AC-5 | The account's saved draft is removed on submission, as the minimum requires. But in storage, the full request (file name, `4321`, dates, `Q-DANGER`, confirmation number) and the nickname remain both while logged in and after logout. After logging in again, the account page shows only "LA-…: Waiting for staff review", with no answers. | No | Baseline spec, AC-5 test; `state/accounts.ts`. |
