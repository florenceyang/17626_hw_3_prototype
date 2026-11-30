# Contract: Mock Office Store (FR-027, A4-CR-4)

A simulated store for submitted help requests, outside the applicant's browser (constitution
2.0.0, Principle IV exception). Fictional data only. No real authentication.

- **Deployed**: Vercel function `frontend/api/office.ts`. It persists to the Upstash Redis store
  attached to the project when `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or
  `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`) are set, and to memory otherwise.
- **Local and tests**: the Vite dev and preview servers mount the same handler with a memory back
  end.

## Endpoint

`POST /api/office` with a JSON body `{ "action": …, … }`. Every response is JSON with
`Cache-Control: no-store`.

| Action | Body | Header | Success | Errors |
|---|---|---|---|---|
| `submit` | `request`: HelpRequest with `id`, `submittedAt`, and status `waitingForStaffReview` | — | `200 { confirmationNumber }` | `400` bad body |
| `list` | — | `x-staff-code: demo-staff` | `200 { requests: HelpRequest[] }`, newest first | `401` |
| `clear` | — | `x-staff-code: demo-staff` | `200 { ok: true }` | `401` |
| `statuses` | `nickname` | — | `200 { statuses: [{ confirmationNumber, submittedAt, status }] }` | `400` |
| `link` | `nickname`, `confirmationNumber` | — | `200 { ok: true }`: sets `ownerNickname` on that request | `404` unknown number |

## Rules

- **Idempotent submit**: a second `submit` with an `id` already stored returns the stored
  confirmation number and changes nothing, so a retry never creates a duplicate (US6-AS3).
- **Confirmation number**: `LA-YYMMDD-XXXX`, with the date from `submittedAt` in the office time
  zone, unique among stored requests (FR-021).
- **Partitions**: an optional `x-office-space` header selects a separate partition. It is used
  only by tests to isolate parallel runs (R16); the default partition is `default`.
- **Simulated**: the staff code is a fixed prototype value, documented in the README. It is not
  shown on any applicant screen.
