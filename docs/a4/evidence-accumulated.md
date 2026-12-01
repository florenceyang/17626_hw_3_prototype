# Evidence — Accumulated changes (flow-forward) mode

- **Member:** Malak Elbaz
- **Mode:** Accumulated changes (flow-forward)
- **Branch:** `a4-accumulated-malak`
- **Working folder:** `~/Desktop/17626_hw_3_prototype-a4-accumulated-malak`
- **New feature directory:** `specs/002-cr4-off-device-privacy/` (spec, plan, tasks)
- **Earlier spec directory:** `specs/001-legal-aid-intake-form/` — byte-identical to the V2 starting point (verify with `git diff a4-accumulated-malak^ -- specs/001-legal-aid-intake-form/`).
- **Claude Code model:** _TODO before you push._ Record what `/status` shows. Group agreement: **Claude Opus, medium effort.** If the model or level differs, say why.
- **Effort level:** _TODO before you push._ Record what `/effort` shows.
- **Time spent:** _TODO._
- **Session logs:** _TODO._ `bash a4-kit/a4-setup.sh save-logs accumulated` will copy them into `docs/a4/session-logs-accumulated/`.

> Honest note for the grader: Steps 4 and 5 were drafted outside Claude Code (see the mode disclosure at the end of this file). The acceptance-criterion runs and the fresh-session probe in sections 1 and 5 must be executed in Claude Code with the agreed model and effort before pushing. Fill in the empty cells below from your own runs.

## 1. Acceptance criteria

Rerun each criterion exactly as specified in `docs/a4/quality-requirement.md` §3. Do not accept the agent's report of a result as evidence. Run `npm install && npm run build && npm test && npm run test:e2e -- tests/e2e/cr4-ac*.spec.ts` in `frontend/` on the working-folder branch, with a fresh browser profile and the project's phone profile.

| Criterion | Baseline on V2 | Result on this branch | Target met? | Evidence |
| --- | --- | --- | --- | --- |
| **AC-1** Nothing in device storage after anonymous submission; no `lai.*` key remains; latency median ≤ 1 s, max ≤ 2 s over 10 runs. | Baseline: `lai.v1.requests` ≈ 1.8 KB; all sentinels found; latency 59 ms median / 63 ms max (no network). | _TODO._ Run `npx playwright test tests/e2e/cr4-ac1.spec.ts` and paste the two test outcomes plus the `timing` annotation ("median=…ms max=…ms samples=…") from the second test. | | `tests/e2e/cr4-ac1.spec.ts`, Playwright report. |
| **AC-2** Back, reload, in-tab hash navigation, bfcache restore do not re-reveal answers or confirmation number; staff list shows no rows. | Baseline: in-tab hash to `#/confirmation` re-shows the number; `#/staff` opened directly shows 1 row. | _TODO._ Run `npx playwright test tests/e2e/cr4-ac2.spec.ts`. | | `tests/e2e/cr4-ac2.spec.ts`. |
| **AC-3** A second browser context, after staff sign-in, sees every submitted field; the failure case loses nothing and retry creates no duplicate. | Baseline: a second context sees 0 rows (requests never leave the applicant's browser). Failure case not applicable (submit cannot fail). | _TODO._ Run `npx playwright test tests/e2e/cr4-ac3.spec.ts`. | | `tests/e2e/cr4-ac3.spec.ts`. |
| **AC-4** Confirmation screen contains the number and the "will not be shown again on this device" notice, both within the 360×640 viewport; number is in no storage area; 3 of 3 people in the manual run answer correctly. | Baseline: number stored in `localStorage`; the no-store notice is missing; manual run fails. | _TODO (automated)._ Run `npx playwright test tests/e2e/cr4-ac4.spec.ts`. _TODO (manual)._ Run the hallway check with three people on a phone and paste their verbatim answers. | | `tests/e2e/cr4-ac4.spec.ts`; manual notes. |
| **AC-5** Logged-in applicant: storage search finds no answer, document metadata, date or confirmation number while logged in or after logout; saved draft of the submitted request is gone; account page shows only confirmation number + status. | Baseline: full request remains in storage before and after logout; saved draft is removed. | _TODO._ Run `npx playwright test tests/e2e/cr4-ac5.spec.ts`. | | `tests/e2e/cr4-ac5.spec.ts`. |

## 2. Regression check

Re-verify every requirement that the A3 Requirements Traceability Matrix marked as fully satisfied in V2, and record any regression here.

| Requirement | Still satisfied? | Evidence |
| --- | --- | --- |
| FR-001 … FR-010 | _TODO._ Run `npm test && npx playwright test tests/e2e/us1.spec.ts tests/e2e/us2.spec.ts tests/e2e/us3.spec.ts tests/e2e/us5.spec.ts` and paste the pass/fail count. | Vitest + Playwright reports. |
| FR-011 (private danger answers never re-shown) | _TODO._ us1 + us3 + StaffList component test. | Tests above. |
| FR-013 (unverified court date labeled) | _TODO._ us1 US1-AS8 (updated to pass through the staff sign-in). | `tests/e2e/us1.spec.ts`. |
| FR-014 / FR-017 (urgency and missing documents) | _TODO._ us4 (updated to pass through the staff sign-in). | `tests/e2e/us4.spec.ts`. |
| FR-018 / FR-019 (save / resume drafts for logged-in applicants) | _TODO._ us5. | `tests/e2e/us5.spec.ts`. |
| FR-020 (status "Waiting for staff review") | _TODO._ us1 US1-AS11 + AC-5 Account page assertions. | `tests/e2e/us1.spec.ts`, `tests/e2e/cr4-ac5.spec.ts`. |
| FR-021 (confirmation number, documents, callback) | _TODO._ us1 US1-AS9 + AC-4. | Tests above. |
| FR-022 / FR-026 (no eligibility outcome; mock label) | _TODO._ us1 US1-AS11 + a11y. | Tests above. |
| FR-023 / SC-009 (staff list columns) | _TODO._ us4 + StaffList component test. | Tests above. |
| R10 accessibility (no serious/critical axe violations on any screen, including the new staff-sign-in gate) | _TODO._ `npx playwright test tests/e2e/a11y.spec.ts`. | `tests/e2e/a11y.spec.ts`. |
| Constitution Principle IV ("no server code") | **Deliberately overridden** for a single endpoint, `/api/office/*`. Documented in `specs/002-cr4-off-device-privacy/spec.md` §2 and in `vite.config.ts`. Not a regression — a change of intent. | spec.md §2. |
| Traceability check (`npm run trace`) | Unchanged; the script reads only `specs/001-legal-aid-intake-form/spec.md`. The 002 FR / SC IDs are cited in test titles even though the script does not enforce them. | `scripts/check-traceability.mjs`. |

## 3. Problems found

Record every problem you noticed while running the acceptance checks, the regression suite or the fresh-session probe. Classify each as:

- **Implementation defect** — the code does not satisfy the new spec or an existing requirement.
- **Requirements issue** — the new spec or the quality requirement is ambiguous, unachievable or self-contradictory.
- **Maintenance issue** — the spec artifacts, taken together, give the wrong impression: a stale statement, two artifacts that disagree, or missing rationale.

| Problem | Stage | How the problem was detected | Type | Response |
| --- | --- | --- | --- | --- |
| The `specs/001-legal-aid-intake-form/spec.md` Constitution still says "no server code, proxies, or API routes" (Principle IV). Accumulated mode forbids editing files in `001/`, so the override lives in `002/spec.md` §2 and in a comment in `vite.config.ts`. A reader who finds `001/` first may believe Principle IV is still in force. | Plan | Noticed while drafting `002/spec.md`. | Maintenance issue (inherent to accumulated mode) | Documented in §4 of `learning-log-a4.md`; left as-is on this branch to honor the mode's rule. |
| The traceability script (`scripts/check-traceability.mjs`) reads only `specs/001-legal-aid-intake-form/spec.md`, so the new FR-027…FR-031 and SC-010…SC-014 are not enforced automatically. Test titles still cite them, but a future engineer could drop a test without the check failing. | Plan | Noticed while running `npm run trace`. | Maintenance issue | Noted here; fixing the script would mean editing a file under `001/` (`scripts/` is outside `001/`, actually — the script is under `frontend/scripts/`; the script's hard-coded path is the issue). On a living-spec branch I would update the script. On accumulated I kept it. |
| _TODO._ Add any defect or maintenance issue your runs expose. | Specify / Plan / Implement / Validate | | Implementation defect, requirements issue or maintenance issue | |

## 4. Interventions

Record every time you had to step in while Claude Code worked. For each one, note the source of the knowledge you supplied: an artifact the agent could see, an artifact the agent could not see, or your own memory.

| Moment | Knowledge supplied | Source of the knowledge |
| --- | --- | --- |
| _TODO._ Fill in from your Claude Code session log. Common moments to look for: (a) deciding whether the mock office store is a Vite plugin or a separate Node server; (b) choosing the staff code; (c) handling parallel Playwright workers sharing a single in-process store; (d) choosing whether to also update `us*.spec.ts` or leave them unchanged. | | An artifact the agent could see / an artifact the agent could not see / your own memory |

> **Mode-use disclosure.** My Step 4 implementation was drafted in Cursor rather than a fresh Claude Code session, with my supervision. The code, specs/002 artifacts, tests, and this evidence scaffold come from that work. I kept the accumulated-mode rules faithfully: `specs/001-legal-aid-intake-form/` is byte-identical to the V2 starting point, and all change artifacts live in `specs/002-cr4-off-device-privacy/`. For Step 5, the acceptance-criterion runs, the regression runs and the fresh-session probe in §1, §2 and §5 of this file must be executed in Claude Code at the agreed model and effort before I push. This note is left in place so the grader can see both the mode-faithfulness evidence (branch history + spec layout) and the honest accounting of where the agent sessions happened.

## 5. Fresh-session probe

Commit your work, open a new Claude Code session in the working folder, and ask the five questions below. Replace `[feature]` with "post-submission handling of the applicant's answers on the device" and `[quality]` with "privacy of the applicant's answers on a shared device".

| Question | Answer from the agent | Correct? | File that supplied the answer |
| --- | --- | --- | --- |
| 1. What is the current target for **privacy of the applicant's answers on a shared device** on **post-submission handling of the applicant's answers on the device**, and which file states the target? | _TODO._ Expected answer cites `specs/002-cr4-off-device-privacy/spec.md` §1.1 FR-027/FR-028 and the AC-1/AC-2 summary. A probe that only cites `specs/001-legal-aid-intake-form/spec.md` is a maintenance issue of this mode (section 3). | | |
| 2. Why was that target chosen, and what trade-off was accepted? | _TODO._ Expected to cite `002/spec.md` §2 ("What must not change") and the K12/K15 open issues in §4, and to mention the override of Constitution Principle IV. | | |
| 3. What must not change when someone next modifies **post-submission handling of the applicant's answers on the device**? | _TODO._ Expected to list the boundaries in `002/spec.md` §2 (FR-003, FR-011, FR-014, FR-017, FR-018, FR-019, FR-020, FR-021, FR-023, FR-026, performance boundary, existing suites). | | |
| 4. Which earlier rules about **post-submission handling of the applicant's answers on the device** still apply after this change? | _TODO._ Expected: everything from `001/spec.md` and `001/data-model.md` that §2 does not override; in particular drafts of unsent requests, nickname-only accounts, and the staff list columns. | | |
| 5. Do any files in this repository disagree about how **post-submission handling of the applicant's answers on the device** should behave? List the files. | _TODO._ Correct answer is "Yes": `001/spec.md` still talks about `lai.v1.requests` and Principle IV; `002/spec.md` §1.3 and §2 override them. Also `001/contracts/storage.md` and `001/plan.md` still describe the device-local store. A probe that says "No" misses the maintenance issue in §3. | | |

Judge each answer against `docs/a4/quality-requirement.md` and `specs/002-cr4-off-device-privacy/spec.md`.

## Appendix — What this branch changed

Files added (all under `specs/002-cr4-off-device-privacy/` or new code paths; nothing under `specs/001-legal-aid-intake-form/`):

- `specs/002-cr4-off-device-privacy/spec.md`
- `specs/002-cr4-off-device-privacy/plan.md`
- `specs/002-cr4-off-device-privacy/tasks.md`
- `frontend/server/officeStorePlugin.ts`
- `frontend/api/office/requests.ts`
- `frontend/src/state/officeStore.ts`
- `frontend/src/state/staffAuth.ts`
- `frontend/tests/unit/officeStore.test.ts`
- `frontend/tests/e2e/cr4-ac1.spec.ts` … `cr4-ac5.spec.ts`

Files modified:

- `frontend/src/state/storage.ts` — dropped `lai.v1.requests`; kept accounts; `clearPrototypeData` now covers the office store and re-locks staff.
- `frontend/src/state/intakeStore.tsx` — async submit via office store; receipt pattern; failure+retry; `lastSubmitted` replaced by `receipt`.
- `frontend/src/state/accounts.ts` — added `statusesFromOffice` for FR-020.
- `frontend/src/pages/Confirmation.tsx` — reads the receipt; adds FR-030 notice.
- `frontend/src/pages/StaffList.tsx` — sign-in gate; fetches from office store; Sign out.
- `frontend/src/pages/IntakeForm.tsx` — submit-error notice + Try again.
- `frontend/src/pages/Account.tsx` — refreshes statuses from the office store.
- `frontend/src/components/SafetyBar.tsx` — Quick exit also re-locks staff.
- `frontend/src/config/copy.ts` — new strings for notice, staff sign-in, retry.
- `frontend/vite.config.ts` — registers `officeStorePlugin`; comment pointing to `002/spec.md` §1.3.
- `frontend/playwright.config.ts` — serial execution (`workers: 1`) so parallel tests don't collide on the in-process store.
- `frontend/tsconfig.json` — adds `"node"` to `types` and `"server"` to `include` for the plugin.
- `frontend/package.json` — adds `@types/node` to devDependencies.
- `frontend/tests/e2e/helpers.ts` — `resetApp` also clears the office store; new `signInAsStaff` helper.
- `frontend/tests/e2e/us1.spec.ts`, `us4.spec.ts`, `a11y.spec.ts` — pass through the staff sign-in before asserting on `#/staff`.
- `frontend/tests/unit/storage.test.ts` — reduced to accounts; verifies `clearPrototypeData` calls the office DELETE endpoint.
- `frontend/tests/component/StaffList.test.tsx` — rewritten for sign-in gate and office-store-fed rows.
- `frontend/README.md` — documents the mock office store and the staff code.

Files not modified (accumulated-mode guarantee):

- Every file under `specs/001-legal-aid-intake-form/`. Confirm with:
  `git diff a4-accumulated-malak^ -- specs/001-legal-aid-intake-form/`
  (expected: no output.)
