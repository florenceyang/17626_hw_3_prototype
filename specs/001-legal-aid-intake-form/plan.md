# Implementation Plan: Legal Aid Intake Form

**Branch**: `001-legal-aid-intake-form` | **Date**: 2026-11-15, revised 2026-11-29 for A4-CR-4 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-legal-aid-intake-form/spec.md`

## Summary

Build a phone-first, frontend-only prototype of the legal aid online intake form, rooted in goal
G-400. Applicants can:

- start without an account
- answer one plain-language question per screen, filtered by problem type, with deadline and
  danger questions first
- mark any answer "I'm not sure"
- upload documents with a simulated readability check
- submit to a confirmation screen whose callback promise follows the urgency and office-hours
  rules

A quick-exit button and the help contact appear on every screen. With a helper present, the
danger questions are answered privately. A mock staff list shows urgency, unsure answers,
missing documents, and unverified court dates. Mock accounts allow save, resume, and status.

A4-CR-4 (US6, FR-027) adds: once a request is sent, nothing the applicant told us stays on their
device. Submitted requests go to a mock office store outside the browser (a Vercel function in
the deployed prototype, an in-memory copy of the same logic in the Vite dev server). The
confirmation screen shows the number once, with a write-it-down instruction. The staff list reads
the office store behind a mock staff sign-in. See "A4-CR-4 design" below.

The technical approach is a static React and TypeScript single-page app in `frontend/`:

- All decision logic is in pure, unit-tested rule functions.
- Questions and document rules are declared as data tagged with FR and goal IDs.
- Unsent drafts of logged-in applicants and account nicknames use `localStorage`. Submitted
  requests live only in the mock office store (FR-027).
- The acceptance scenarios are proven by Playwright tests named by scenario ID.

## Technical Context

**Language/Version**: TypeScript (7.0 installed) on Node.js 22 LTS or later (the local machine has Node 26)

**Primary Dependencies**:

- Runtime: React 19 and Vite (static build). No router or date library: the app uses hash
  routes and the built-in `Intl` API. The browser talks to the office store with the built-in
  `fetch`; no HTTP client library.
- Office store: one Vercel function (`frontend/api/office.ts`, Web `Request`/`Response`
  signature, Node.js runtime). It persists to an Upstash Redis store attached to the Vercel
  project through its REST API (plain `fetch`, no SDK), and falls back to memory when no store is
  attached. No new npm dependencies.
- Development: Vitest, React Testing Library, Playwright, and @axe-core/playwright.

**Storage**: the mock office store holds submitted requests (FR-027). Browser `localStorage`
holds only mock account nicknames and their unsent drafts. Anonymous drafts stay in memory only.
See [contracts/storage.md](./contracts/storage.md).

**Testing**: Vitest for unit and component tests, and Playwright for end-to-end tests. Test names
cite US#-AS# or FR-### IDs. Usability is checked manually (SC-001, SC-008).

**Target Platform**: current mobile and desktop browsers, designed for 360 px width first

**Project Type**: static frontend web app (single page) plus one mock serverless function

**Performance Goals**: each step change displays in under 100 ms on a mid-range phone. Quick exit
leaves the page in under 1 second. From "Send my request" to the confirmation number: median
1 s or less and maximum 2 s or less over 10 runs, including the office-store round trip (SC-010).

**Constraints**:

- No server, authentication, or external APIs, except the one mock office store allowed by
  Principle IV (constitution 2.0.0).
- Works offline once loaded, except that sending a request needs the office store. If it is
  unreachable, the applicant gets a retry message and nothing is written to the device.
- Fictional data only.
- Office-hours rules are evaluated in `America/New_York`.

**Scale/Scope**:

- About 20 question screens and 9 document types.
- 6 user stories, 27 FRs, 12 SCs.
- Demo data in the office store, holding tens of requests from any device.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Pre-research | Post-design |
|---|---|---|---|
| I. Testable acceptance scenarios | Every scenario has an observable outcome and maps to a test | PASS: each spec scenario names visible text or a state | PASS: [ui-screens.md](./contracts/ui-screens.md) gives each scenario a test ID and expected text. [rules.md](./contracts/rules.md) turns boundary cases into unit tests. SC-001 and SC-008 are scripted manual checks in [quickstart.md](./quickstart.md). |
| II. Requirement traceability | IDs kept, FRs cite goals, tasks and tests cite IDs | PASS: FR-001 to FR-026 cite G-### or constitution IDs. K13 and K14 are listed as open issues. | PASS: config entries carry `traces`, with a guard test (R9). Test names cite US#-AS# or FR-###. |
| III. Frontend-only code location | All app code and tests under `frontend/` | PASS | PASS: see Project Structure. `specs/` holds docs only. |
| IV. No auth, backend, or external APIs (2.0.0: one mock office store allowed) | Mocks only, labeled; the only off-device code is the mock office store | PASS: the spec mocks accounts, storage, office store, staff sign-in, and the staff list (FR-026, FR-027) | PASS: nickname-only mock account (R5), simulated readability (R6), drafts in `localStorage` (R4), bundled neutral exit page (R3), mock banners in the UI contract. The office store (R11) is the single Vercel function the exception allows: fictional data, a fixed mock staff code (R13), labeled as simulated. |
| Prototype constraints | Follow K4 and K5. Label reported values. No automated decisions. | PASS | PASS: K4 requires the explanation to come before the controls in the page. K5 adds the private-answers screen and hides private answers. Dates are labeled "reported". A test scans for eligibility wording (SC-006). |

**Result**: all gates pass against constitution 2.0.0. There are no violations, so Complexity
Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-legal-aid-intake-form/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R10
├── data-model.md        # Phase 1: entities, rules, state transitions
├── quickstart.md        # Phase 1: run and validation guide
├── contracts/
│   ├── ui-screens.md    # routes, test IDs, per-screen guarantees
│   ├── rules.md         # pure rule functions and example tables
│   ├── storage.md       # localStorage keys and rules
│   └── office-store.md  # mock office store API (FR-027)
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
frontend/
├── index.html
├── package.json
├── vercel.json                 # static build output + the api/ function (R11)
├── vite.config.ts              # also mounts the in-memory office store on /api/office (R11)
├── api/
│   └── office.ts               # Vercel function: mock office store (FR-027)
├── server/
│   └── officeStore.ts          # shared office-store logic, memory and Redis back ends
├── playwright.config.ts
├── public/
│   └── neutral.html            # quick-exit destination (R3)
├── src/
│   ├── main.tsx
│   ├── App.tsx                 # hash routes: #/, #/form, #/confirmation, #/account, #/staff
│   ├── config/
│   │   ├── questions.ts        # Question[] with traces (FR-004–FR-012)
│   │   ├── documents.ts        # DocumentRule[] (Document Requirements table)
│   │   ├── office.ts           # OfficeConfig: time zone, hours, help contact, exit URL
│   │   └── copy.ts             # plain-language screen text
│   ├── rules/                  # pure functions (contracts/rules.md)
│   │   ├── visibleQuestions.ts
│   │   ├── urgency.ts
│   │   ├── callback.ts
│   │   ├── documents.ts
│   │   └── traceability.ts
│   ├── state/
│   │   ├── intakeStore.tsx      # in-memory draft and transitions
│   │   ├── storage.ts          # localStorage adapter (contracts/storage.md)
│   │   ├── officeClient.ts     # fetch client for the mock office store (FR-027)
│   │   └── clock.ts            # injectable clock
│   ├── components/
│   │   ├── SafetyBar.tsx       # quick exit and help contact on every screen
│   │   ├── QuestionScreen.tsx
│   │   ├── PrivateGate.tsx
│   │   ├── UploadStep.tsx
│   │   ├── ReviewStep.tsx
│   │   └── MockBanner.tsx
│   └── pages/
│       ├── Welcome.tsx
│       ├── IntakeForm.tsx
│       ├── Confirmation.tsx
│       ├── Account.tsx
│       └── StaffList.tsx
└── tests/
    ├── unit/                   # rules/*.test.ts, named by FR-### and US#-AS#
    ├── component/              # screens with React Testing Library
    └── e2e/                    # Playwright, one file per user story (us1.spec.ts …)
```

**Structure Decision**: a single frontend project in `frontend/`, as Principle III requires.
There is no `backend/`. The only off-device code is the mock office store in `frontend/api/` and
`frontend/server/`, as the Principle IV exception allows. Rules are separate from components so that every
boundary in the spec can be unit-tested without a browser.

## A4-CR-4 design (US6, FR-027)

- **R11 Office store**: `frontend/server/officeStore.ts` exports
  `handleOffice(request: Request, backend): Promise<Response>`.
  - Deployed: `frontend/api/office.ts` wraps it as a Vercel function. It uses the Redis back end
    when `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_REST_*` names) are
    set, and memory otherwise.
  - Local and in tests: a Vite plugin in `vite.config.ts` mounts the same handler with a memory
    back end on `/api/office` for `vite dev` and `vite preview`.
  - Every response has `Cache-Control: no-store`, so nothing lands in the browser's HTTP cache.
  - API: a single `POST /api/office` endpoint taking JSON `{ action, … }`. The actions are
    `submit`, `list`, `clear`, `statuses` and `link`. See
    [contracts/office-store.md](./contracts/office-store.md).
- **R12 Acknowledge, then erase**: `submit` is idempotent by the request's `id`. The store
  assigns the confirmation number (unique in the store, `LA-YYMMDD-XXXX`, date from the
  request's `submittedAt`) and returns it.
  - On success, the client erases the account draft (if logged in) and replaces the in-memory
    draft with a receipt holding only the confirmation number, the callback message and the
    received document types.
  - On failure, it keeps the draft in memory, shows a retry message on the review screen, and
    writes nothing to storage. A retry resends the same `id`, so there is no duplicate.
- **R13 Mock staff sign-in**: the staff list asks for a fixed prototype code (`demo-staff`,
  documented in the README and not shown on screen). The code is kept only in the StaffList
  component's state and sent as the `x-staff-code` header. `list` and `clear` return 401
  without it. While signed in, the list refreshes every 3 s, so a new request appears without a
  manual refresh.
- **R14 Receipt lifetime**: the receipt lives in the in-memory intake store and is dropped on
  any route change away from `#/confirmation`. The only exception is the confirmation screen's
  account link (US5-AS3): it marks the receipt, so moving to `#/account` keeps only the
  confirmation number as `pendingLink`. Creating an account or logging in sends `link` to the
  store. Any other route change drops `pendingLink`. Reloads, Back and bfcache restores (R3)
  start from empty memory.
- **R15 Accounts on the device**: `lai.v1.accounts` keeps `{ nickname, draft }` only.
  `submittedConfirmationNumbers` is dropped. Status entries come from the store's `statuses`
  action, filtered by `ownerNickname`, and the account page shows "number: status". On start-up,
  the app removes the legacy `lai.v1.requests` key and strips old `submittedConfirmationNumbers`
  left by V2.
- **R16 Test isolation**: e2e tests share one dev server, and so one in-memory store. Each test
  sends an `x-office-space` header (a Playwright fixture in `tests/e2e/helpers.ts` sets it from
  the test ID), and the store keeps a separate partition per space. A second browser context for
  the "office computer" uses the same space. Component tests route `fetch` to `handleOffice`
  with a memory back end.

## Complexity Tracking

No constitution violations to justify.
