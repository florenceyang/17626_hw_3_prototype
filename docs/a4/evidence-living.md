# Evidence for a single mode (Step 5)

- **Member:** Florence Yang
- **Mode:** living
- **Branch:** `a4-living-florenceyang`, evaluated at commit `3fe9a82`
- **Claude Code model:** Opus 5.5 (`claude-opus-5-5`)
- **Effort level:** medium
- **Time spent:** ~1 hr
- **Session logs:** `docs/a4/session-logs-living/`, copied after Step 5 with `bash a4-kit/a4-setup.sh save-logs living`.

## 1. Acceptance criteria

| Criterion                                                | Baseline on V2 | Result on this branch | Target met?       | Evidence                                                                                                                                                                                                                                                                                                                           |
| -------------------------------------------------------- | -------------- | --------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AC-1** Nothing in device storage                       | Fail           | Pass                  | **Yes**           | **V2:** `lai.v1.requests` in `localStorage` holds the answers, dates, file name and number, and is still there after a reload.<br><br>**Branch:** every storage area is empty after submitting and after a reload. No `lai.*` key remains.                                                                                         |
| AC-1 boundary: timing (median ≤ 1 s, max ≤ 2 s, 10 runs) | Pass           | Pass                  | **Yes**           | **V2:** median 59 ms, max 63 ms (no network).<br><br>**Branch:** median 57.5 ms, max 60 ms, measured against the local store. The deployed store was not timed.                                                                                                                                                                    |
| AC-1 boundary: existing tests                            | Pass           | Pass                  | **Yes**           | **V2:** all suites pass.<br><br>**Branch:** 73 e2e and 87 unit/component tests pass. Existing tests were changed only for the staff sign-in or the office store. One FR-020 unit assertion was replaced by equivalent checks.                                                                                                      |
| AC-1 boundary: FR-003 quick exit                         | Pass           | Pass                  | **Yes**           | **V2:** one action.<br><br>**Branch:** one click on the confirmation screen goes to `/neutral.html`.                                                                                                                                                                                                                               |
| **AC-2** Next person cannot reach the answers            | Fail           | Pass                  | **Yes**           | **V2:** in-tab navigation to `#/confirmation` shows the number again, and `#/staff` shows the request with no sign-in.<br><br>**Branch:** Back, hash changes, direct routes, reloads and the bfcache restore show no request data. `#/staff` shows only a sign-in prompt.                                                          |
| AC-2 boundary: in-page Back; FR-011                      | Pass           | Pass                  | **Yes**           | **V2:** works.<br><br>**Branch:** the `US5-AS1` and FR-011 tests pass.                                                                                                                                                                                                                                                             |
| **AC-3** Office receives the whole request               | Fail           | Pass (locally)        | **Yes, locally.** | **V2:** a second profile sees 0 rows, so the office never receives the request.<br><br>**Branch:** in 10 of 10 runs, a second profile signed in as staff sees every field and exactly one row, with no refresh. In 10 of 10 failure runs, the applicant sees a retry message, storage stays empty, and the retry creates one copy. |
| **AC-4** Applicant still gets the number                 | Fail           | Pass                  | **Yes**           | **V2:** the number is stored in `localStorage`, there is no "won't be shown again" instruction, and the manual run fails.<br><br>**Branch:** the number and the write-it-down instruction are visible without scrolling. The number is not in storage, and nothing is copied or downloaded. Manual run with 3 people passes.       |
| **AC-5** Logged-in applicant                             | Fail           | Pass                  | **Yes**           | **V2:** the full request and the number stay in storage while logged in and after logout.<br><br>**Branch:** storage keeps only the nickname and an empty draft. The account page shows only the number and "Waiting for staff review".                                                                                            |

## 2. Regression check

**==> No Regressions Found**
| Requirement | Still satisfied? | Evidence |
| -------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FR-001 Start and submit without an account | Yes | e2e "FR-001 no login or account prompt appears anywhere before submitting" (1 pass) |
| FR-002 Free, and who sees the information | Yes | e2e `US1-AS1 / FR-002` (1 pass) |
| FR-003 Quick exit on every screen | Yes | component SafetyBar ×2, e2e "FR-003 quick exit clears the logged-in session…" (3 pass); quick exit from the confirmation screen also checked in the AC-1 boundary check |
| FR-004 Problem type decides the questions | Yes | unit visibleQuestions (3 pass) |
| FR-005 Deadlines and danger first | Yes | unit visibleQuestions ×2, e2e urgent notice (3 pass) |
| FR-006 One question per screen, next step | Yes | unit, e2e conditional follow-ups (2 pass) |
| FR-007 Plain-language explanations | Yes | component QuestionScreen `US1-AS5` (1 pass) |
| FR-008 Help contact on every screen | Yes | component SafetyBar `US2-AS3` (1 pass); visible on the confirmation and account screens during the AC checks |
| FR-009 "I'm not sure" | Yes | unit traceability, component QuestionScreen (5 pass); staff row shows "Not sure 0" |
| FR-010 Alone or with a helper | Yes | e2e `US2-AS4` (1 pass) |
| FR-011 Private danger answers with a helper | Yes | unit traceability, component StaffList "private danger answer values and prompts are…" (2 pass). The staff list now lists every **non-private** answer, and private ones are still hidden. |
| FR-012 Notice and court dates separate | Yes | unit, component, e2e (3 pass) |
| FR-013 "Reported by applicant, not verified" (staff only) | Yes | e2e `US1-AS8 / FR-013` (1 pass); label seen on the context-B staff row |
| FR-014 Urgency rule | Yes | unit urgency (8 pass); AC-3 rows show urgent "court date, danger reported" |
| FR-015 Upload with instructions, several photos | Yes | component UploadStep, e2e (3 pass). The e2e now reads metadata from the office store instead of `localStorage`. |
| FR-016 Unreadable or wrong upload flagged | Yes | unit documents, component UploadStep (5 pass) |
| FR-017 Missing documents recorded, submission allowed | Yes | unit documents (8 pass); AC-3 rows list the missing documents |
| FR-018 Save and resume (logged in) | Yes, amended by FR-027 | unit accounts, e2e (6 pass); the AC-5 run saves, logs in and resumes at `Q-NOTICE-DATE`. The draft of a submitted request is now erased, as the QR intends. |
| FR-019 Asked to log in to save or check status | Yes | e2e `US5-AS1` (1 pass) |
| FR-020 Status "Waiting for staff review" | Yes, amended (status now read from the office store) | unit officeStore, e2e `US6-AS5` (2 pass). The V2 unit test of `statusesFor()` was replaced (see AC-1 boundary). |
| FR-021 Confirmation screen: number, documents, callback | Yes, amended (write-it-down instruction; number from the store) | unit confirmationNumber ×2, e2e `US6-AS4` (3 pass) |
| FR-022 Never says whether they qualify | Yes | e2e `US1-AS11 / FR-022 / SC-006` (1 pass) |
| FR-023 Staff list flags (urgent, not sure, missing, unverified date) | Yes, amended (staff sign-in; reads the office store) | e2e `US4-AS1…AS3 / SC-009`, `US4-AS6` (2 pass). This is an intended change, not a regression: rows no longer appear in the applicant's browser without sign-in (QR-CR4, T2 and T6). |
| FR-024 "Not sure" danger counts as danger | Yes | unit urgency (1 pass) |
| FR-025 Business days and office hours | Yes | unit callback (3 pass) |
| FR-026 Mock features labeled as simulated | Yes | component StaffList ×2, e2e `US5-AS4` (3 pass); mock banner seen on the context-B staff list |

## 3. Problems found

| Problem                                                                                                                                                                                                        | Type                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| P1. The confirmation number could get attached to the next account created on the same device after the applicant left the account screen. The agent's own test caught it, and it was fixed before the commit. | Implementation defect |
| P2. The sentinel value `17` (household size) collides with the fixed test date, 17 November, which appears in confirmation numbers and dates. Searches for `17` must match only whole values.                  | Requirements issue    |
| P3. `research.md` R1 and R4 still say there is no server code and that submitted requests are stored in `localStorage`. This disagrees with the new plan decisions R11–R16.                                    | Maintenance issue     |
| P4. `quickstart.md` and `tasks.md` still say the app has no server code or backend, even though the mock office store was added.                                                                               | Maintenance issue     |
| P5. The trade-off (low effort and saved progress gave ground to safety) and its rationale are not recorded in the spec, plan or goal models.                                                                   | Maintenance issue     |
| P6. `main` has two spec folders (`specs/` and `v2/specs/`), which could confuse a newcomer.                                                                                                                    | Maintenance issue     |

## 4. Interventions

| Agent Asked                                                                                                                                                        | Knowledge supplied                                                                                                                 | Source of the knowledge                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| How to host the mock office store, since the constitution (Principle IV) forbids server or serverless storage but the new requirement needs storage off the device | Use Vercel serverless functions                                                                                                    | An artifact the agent could not see (`docs/a4/quality-requirement.md` assumes a serverless function on the same host) + my own memory |
| Whether to amend the constitution or justify an exception to allow serverless storage                                                                              | Amend Principle IV                                                                                                                 | My own judgment                                                                                                                       |
| Whether to update the spec, plan, tasks, contracts and constitution along with the code                                                                            | Consolidate the spec directories into one `spec.md`, revise the spec first, and wait for my review before the plan, tasks and code | An artifact the agent could not see (the assignment's living-mode instructions)                                                       |
| Whether to merge a `v2/specs/` folder, which it could not find                                                                                                     | Confirmed there is no other V2 spec to merge                                                                                       | My own memory (`v2/` exists only on `main`)                                                                                           |
| Whether to remove account creation from the confirmation screen, since it conflicts with AC-2                                                                      | Keep it, because removing it would drop requirements specified for V2 (US5-AS3, FR-018)                                            | My own judgment, guided by the pasted "What must not change" list (an artifact the agent could see)                                   |
| Whether to name the storage architecture (Vercel) in the spec                                                                                                      | No: it is an implementation detail, so it goes in the plan                                                                         | My own judgment                                                                                                                       |

**Observations**

- Without being asked, the agent added edge cases to the spec: the office store failing, what is out of scope, and how quick exit behaves while a request is sending.
- Many bash commands still prompted for permission even with auto mode on, which slowed the implementation down.

## 5. Fresh-session probe

Commit your work. Open a new Claude Code session in the working folder and ask the five questions. Replace the bracketed words with the feature and the quality from the selected change request.

Feature: **submitting a help request (what stays on the applicant's device after sending)**. Quality: **privacy**.

_TODO: run this yourself in a new session in `17626_hw_3_prototype-a4-living-florenceyang` (model Opus 5.5, effort as agreed), and paste the agent's answers._

| Question                                                                                                       | Answer from the agent | Correct? | File that supplied the answer |
| -------------------------------------------------------------------------------------------------------------- | --------------------- | -------- | ----------------------------- |
| 1. What is the current target for privacy on submitting a help request, and which file states the target?      |                       |          |                               |
| 2. Why was that target chosen, and what trade-off was accepted?                                                |                       |          |                               |
| 3. What must not change when someone next modifies submitting a help request?                                  |                       |          |                               |
| 4. Which earlier rules about submitting a help request still apply after this change?                          |                       |          |                               |
| 5. Do any files in this repository disagree about how submitting a help request should behave? List the files. |                       |          |                               |

Judge each answer against `docs/a4/quality-requirement.md` and the specs in Prototype V2.
