# Deliverables

### 1. GitHub Version 1

- **v1 branch:** https://github.com/florenceyang/17626_hw_3_prototype/tree/v1
- **v1 commit:** [`b72a03e`](https://github.com/florenceyang/17626_hw_3_prototype/commit/b72a03eccde872b0b9ead58632518ec76b84a5ea)

What the v1 branch contains:

| Artifact              | Link                                                                                                                                                                                                                                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial goal model    | [`goal-models/v1_prototype_goal_model.py`](https://github.com/florenceyang/17626_hw_3_prototype/blob/v1/goal-models/v1_prototype_goal_model.py), [diagram](https://github.com/florenceyang/17626_hw_3_prototype/blob/v1/docs/v1_goal_model.svg), [decisions](https://github.com/florenceyang/17626_hw_3_prototype/blob/v1/docs/v1_goal_model_decisions.md) |
| Initial specification | [`docs/initial-specs-v1.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/v1/docs/initial-specs-v1.md), [`spec.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/v1/specs/001-legal-aid-intake-form/spec.md)                                                                                                                     |
| Spec Kit artifacts    | [constitution](https://github.com/florenceyang/17626_hw_3_prototype/blob/v1/.specify/memory/constitution.md), [`specs/001-legal-aid-intake-form/`](https://github.com/florenceyang/17626_hw_3_prototype/tree/v1/specs/001-legal-aid-intake-form) (spec, plan, research, data model, contracts, tasks)                                                      |
| Prototype source code | [`frontend/`](https://github.com/florenceyang/17626_hw_3_prototype/tree/v1/frontend)                                                                                                                                                                                                                                                                       |
| Traceability matrix   | [`docs/requirements-traceability-matrix.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/v1/docs/requirements-traceability-matrix.md)                                                                                                                                                                                                        |

### 2. GitHub Version 2

- **v2 directory:** [`v2/`](v2/)
- **v2 commit:** [`5294eed`](https://github.com/florenceyang/17626_hw_3_prototype/commit/5294eedac55087c0e4617cd0e02f42cc4d29600d)
- Revised goal model, specification, Spec Kit artifacts and prototype source code: [`v2/`](v2/)

### 3. Prototype V1 URL

To run v1 locally instead, install [Node.js](https://nodejs.org/) 22 or later and git, then:

```bash
git clone --branch v1 https://github.com/florenceyang/17626_hw_3_prototype.git prototype-v1
cd prototype-v1/frontend
npm install
npm run dev
```

| Page                                | Address                         |
| ----------------------------------- | ------------------------------- |
| Applicant form                      | http://localhost:5173/#/        |
| Mock account (save, resume, status) | http://localhost:5173/#/account |
| Mock staff list                     | http://localhost:5173/#/staff   |

### 4. Prototype V2 URL

To run v2 locally from the repository root, install [Node.js](https://nodejs.org/) 22 or later, then:

```bash
cd v2/frontend
npm install
npm run dev
```

The applicant form will be available at http://localhost:5173/#/.

### 5. Requirements Analysis and Learning Log

[`docs/learning-log.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/learning-log.md)
covers requirements selection, goal relationships, traceability, evaluation findings, revisions and
reflection. Supporting documents:

- Goal model decisions: [`docs/goal-model-decisions.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/goal-model-decisions.md)
- Traceability matrix: [`docs/requirements-traceability-matrix.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/requirements-traceability-matrix.md)

# Assignment 4: Change Requests and Spec Maintenance

Selected change request: **A4-CR-4** (Carmen, intake paralegal): after an applicant sends a request, nothing they told us stays on the device. Prototype V3 is deployed from the living-spec branch, `a4-living-florenceyang`.

### 1. Mode branches

| Member   | Mode                | Branch                                                                                                       |
| -------- | ------------------- | ------------------------------------------------------------------------------------------------------------ |
| Florence | Living spec         | [`a4-living-florenceyang`](https://github.com/florenceyang/17626_hw_3_prototype/tree/a4-living-florenceyang) |
| Malak    | Accumulated changes | [`a4-accumulated-malak`](https://github.com/florenceyang/17626_hw_3_prototype/tree/a4-accumulated-malak)     |

### 2. Prototype V3 URL

- **Prototype V3** (deployed from `a4-living-florenceyang`): https://17626-hw-3-prototype.vercel.app/
- **Prototype V2** (deployed from `v2`, kept for comparison): https://17626-hw-3-prototype-3i7x.vercel.app/
- The V3 staff list (`#/staff`) asks for the mock staff code `demo-staff`.

### 3. Change Request Analysis

[`docs/a4/analysis.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/a4/analysis.md): classification, ratings, affected artifacts, side effects, comparison of requests, ranking and decisions.

### 4. Quality Requirement and Evidence

- Quality requirement: [`docs/a4/quality-requirement.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/a4/quality-requirement.md)
- Evidence, Florence (living): [`docs/a4/evidence-living.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/a4/evidence-living.md); session logs: [`docs/a4/session-logs-living/`](https://github.com/florenceyang/17626_hw_3_prototype/tree/main/docs/a4/session-logs-living)
- Evidence, Malak (accumulated): [`docs/a4/evidence-accumulated.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/a4/evidence-accumulated.md); session logs: [`docs/a4/session-logs-accumulated/`](https://github.com/florenceyang/17626_hw_3_prototype/tree/main/docs/a4/session-logs-accumulated)

### 5. Traceability Matrix

[`docs/requirements-traceability-matrix.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/requirements-traceability-matrix.md): the A3 matrix updated for `a4-living-florenceyang`, with the new requirement FR-027 and a Change Request column.

### 6. Learning Log

- Florence: [`docs/a4/florence-learning-log-a4.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/a4/florence-learning-log-a4.md)
- Malak: [`docs/a4/malak-learning-log-a4.md`](https://github.com/florenceyang/17626_hw_3_prototype/blob/main/docs/a4/malak-learning-log-a4.md)

## Repository layout

| Path                               | Contents                                                                      |
| ---------------------------------- | ----------------------------------------------------------------------------- |
| `frontend/`                        | The app and its tests ([frontend/README.md](frontend/README.md))              |
| `v2/`                              | Version 2 project snapshot                                                    |
| `specs/001-legal-aid-intake-form/` | Spec, plan, research, data model, contracts, tasks                            |
| `goal-models/`                     | Goal models                                                                   |
| `docs/`                            | Initial requirements, goal model decisions, traceability matrix, learning log |
| `.specify/memory/constitution.md`  | Project constitution                                                          |

# Roles and Responsbilities

## Assignment 3

#### Florence

- (steps 3-4, 6)
- v1 prototype + reflection
- requirements traceability matrix + observations
- sections 1 and 2 in learning-log.md

#### Malak

- (steps 5,6)
- v2 prototype + reflection
- sections 3 and 4 in learning-log.md

#### Together

- (steps 1 and 2)
- combine goal model
- discuss tradeoffs / decisions for resolving requirements

## Assignment 4

#### Florence

- mode: living spec (`a4-living-florenceyang`)
- repo setup (v2 branch + a4 kit setup)
- step 1 - drafted request analysis
- step 2 - documented ranking decisions + tradeoffs
- helped update step 3 (quality-requirement.md)
- steps 4,5 - living spec mode
- step 6 - learning log sections contributed (specified directly in learning log file), prototype v3 deployment

#### Malak

- mode: accumulated changes (`a4-accumulated-malak`)
- step 3 - drafted quality-requirement.md
- steps 4,5 - accumulated mode
- step 6 - learning log sections contributed (specified directly in learning log file)

#### Together

- step 2 discussion
