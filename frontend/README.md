# Legal Aid Intake Form — prototype

A phone-first prototype of an online intake form for a legal aid office. It covers
`specs/001-legal-aid-intake-form/` (spec, plan, tasks) and goal G-400 in
`goal-models/v1_prototype_goal_model.py`.

**Everything is fictional.**
- There is no real login and no real back end. The one exception is a **mock office store**
  (FR-027, A4-CR-4; Constitution Principle IV, version 2.0.0). It is a small serverless function that
  holds submitted requests off the applicant's device, so nothing they told us stays on a shared
  phone or library computer.
- After a request is sent, the applicant's browser keeps none of it. Mock account nicknames and
  their **unsent** drafts are the only things kept in `localStorage`.
- Uploaded files are never stored or sent; only metadata (type, name, size, and simulated readability) is kept.
- Use made-up information only.

## Run it

Requires Node.js 22 or later.

```bash
cd frontend
npm install
npx playwright install chromium   # one-time, for the end-to-end tests
npm run dev                       # http://localhost:5173
```

| Page | Address |
|---|---|
| Applicant form | http://localhost:5173/#/ |
| Mock account (save, resume, status) | http://localhost:5173/#/account |
| Mock staff list (mock staff code: `demo-staff`) | http://localhost:5173/#/staff |

`npm run dev` and `npm run preview` serve the mock office store at `/api/office`, in memory (it
resets when the server restarts). The staff list asks for the mock staff code `demo-staff`. This is
not real security, and the code is never shown on an applicant screen. After sign-in, the list
refreshes every 3 seconds and has a **Clear prototype data** button. That button empties the office
store and removes this browser's mock accounts.

The confirmation number is shown once, with an instruction to write it down. Leaving the
confirmation screen, reloading, or pressing Back never shows it again on that device. A logged-in
applicant's account page lists the number and status, read from the office store.
Applicants can select multiple photos for a document type and save progress from the upload and
review screens. After submitting anonymously, they can create or log in to a mock account to check
the request's status. Quick exit clears the current session; a draft previously saved to an account
remains in this browser and can be resumed after logging in again.

## Deploy it (Vercel)

1. Import the repository into Vercel and set the project's **Root Directory** to `frontend`.
   `vercel.json` builds the static app into `dist/`, and `api/office.ts` becomes the function
   at `/api/office`.
2. Optional, but needed for a store that survives cold starts and is shared across instances:
   attach an Upstash Redis store (Vercel Marketplace). It provides `KV_REST_API_URL` and
   `KV_REST_API_TOKEN`; `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work.
   Without them, the function keeps requests in one instance's memory only.

## Test it

```bash
npm test           # unit and component tests (Vitest)
npm run test:e2e   # end-to-end tests for every acceptance scenario (Playwright, 360×640 phone viewport)
                   # if port 5173 is busy: PLAYWRIGHT_PORT=5199 npm run test:e2e
npm run trace      # fails if any US#-AS#, FR-### or SC-### in the spec is not cited by a test title
npm run build      # type-check and build static files into dist/
```

Every test title starts with the scenario or requirement ID it covers, such as `US1-AS10` or
`FR-014` (Constitution Principles I and II). SC-001 and SC-008 are usability checks run by
hand; see `specs/001-legal-aid-intake-form/quickstart.md`.

## Configuration

Placeholder values to confirm with the legal aid office live in `src/config/office.ts`:

| Setting | Value |
|---|---|
| Office time zone | `America/New_York` |
| Office hours | 9:00 am (included) to 5:00 pm (excluded), Monday to Friday |
| Help contact | (555) 010-0199, a fictional number |
| Quick-exit page | `/neutral.html`, a bundled weather page |

Text that needs review lives in two files:
- **Questions:** `src/config/questions.ts`. The danger questions are placeholders marked `TODO: staff review`.
- **Document rules:** `src/config/documents.ts`.

Each question and document rule lists the FR and goal IDs it implements, and a unit test fails
if any entry has none.

## Where things are

| Path | What it holds |
|---|---|
| `src/rules/` | Pure decision logic: which questions show, urgency, callback wording, required documents |
| `src/state/` | In-memory intake store, `localStorage` adapter, mock accounts, office-store client, injectable clock |
| `server/`, `api/` | Mock office store logic and its Vercel function wrapper (FR-027) |
| `src/components/`, `src/pages/` | Screens |
| `tests/unit`, `tests/component`, `tests/e2e` | Tests, named by spec ID |
