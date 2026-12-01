# Feature 002 — Tasks

Ordered. Each task cites the spec ID it implements, matching
`../001-legal-aid-intake-form/tasks.md` style.

| # | Task | File(s) | Spec IDs |
| --- | --- | --- | --- |
| T100 | Add Vite plugin for `/api/office/requests` (POST, GET, DELETE) with in-process `Map` | `frontend/server/officeStorePlugin.ts`, `frontend/vite.config.ts` | FR-029, FR-031 |
| T101 | Add Vercel-compatible handler with same contract | `frontend/api/office/requests.ts` | FR-029 |
| T102 | Client `officeStore.ts` with `submitToOffice`, `listOfficeRequests`, `clearOfficeRequests`, `OfficeReceipt` type | `frontend/src/state/officeStore.ts` | FR-027, FR-029, FR-031 |
| T103 | Staff auth module (`sessionStorage` unlock + lock) | `frontend/src/state/staffAuth.ts` | FR-029 |
| T104 | Remove request persistence from `storage.ts`; keep accounts; update `clearPrototypeData` to cover office store + staff lock | `frontend/src/state/storage.ts` | FR-027 |
| T105 | Rework `intakeStore.tsx` to async submit, receipt pattern, failure+retry, no `saveRequest` | `frontend/src/state/intakeStore.tsx` | FR-027, FR-028, FR-031 |
| T106 | Refresh `statusesFor` via office store on Account mount | `frontend/src/state/accounts.ts`, `frontend/src/pages/Account.tsx` | FR-020 (unchanged), FR-027 (no answers), FR-029 |
| T107 | Update `Confirmation.tsx` to use receipt and add FR-030 instruction line | `frontend/src/pages/Confirmation.tsx`, `frontend/src/config/copy.ts` | FR-030 |
| T108 | Gate `StaffList.tsx` behind sign-in; fetch via office store; add Sign out; update clear button | `frontend/src/pages/StaffList.tsx`, `frontend/src/config/copy.ts` | FR-029 |
| T109 | Surface submit failure on `IntakeForm.tsx` with Try again | `frontend/src/pages/IntakeForm.tsx`, `frontend/src/config/copy.ts` | FR-031 |
| T110 | Update `vite.config.ts` to register plugin and drop "static only" comment | `frontend/vite.config.ts` | FR-029 |
| T111 | Reduce `tests/unit/storage.test.ts` to accounts only | `frontend/tests/unit/storage.test.ts` | FR-027 |
| T112 | New `tests/unit/officeStore.test.ts` | `frontend/tests/unit/officeStore.test.ts` | FR-029, FR-031 |
| T113 | Rewrite `tests/component/StaffList.test.tsx` for sign-in + fetched rows | `frontend/tests/component/StaffList.test.tsx` | FR-029, FR-023 |
| T114 | `tests/e2e/helpers.ts#resetApp` also clears office store | `frontend/tests/e2e/helpers.ts` | FR-029 |
| T115 | Update `us4.spec.ts` and `a11y.spec.ts` to sign in before asserting on `#/staff` | `frontend/tests/e2e/us4.spec.ts`, `frontend/tests/e2e/a11y.spec.ts` | FR-023, FR-029 |
| T116 | New e2e spec for AC-1 (storage scan + timing) | `frontend/tests/e2e/cr4-ac1.spec.ts` | FR-027, SC-010 |
| T117 | New e2e spec for AC-2 (post-submit navigation) | `frontend/tests/e2e/cr4-ac2.spec.ts` | FR-028, SC-011 |
| T118 | New e2e spec for AC-3 (two contexts + failure/retry) | `frontend/tests/e2e/cr4-ac3.spec.ts` | FR-029, FR-031, SC-012 |
| T119 | New e2e spec for AC-4 (confirmation notice + viewport fit + storage scan) | `frontend/tests/e2e/cr4-ac4.spec.ts` | FR-030, SC-013 |
| T120 | New e2e spec for AC-5 (logged-in before/after logout) | `frontend/tests/e2e/cr4-ac5.spec.ts` | FR-027, SC-014 |
| T121 | Update `frontend/README.md` to document the mock staff code and the office store endpoint | `frontend/README.md` | FR-029 |
