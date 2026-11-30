# Learning Log, Assignment 4

## 1. Change Impact and Prioritization (Florence)

We classified the requests by cross-referencing them against our spec's requirements list to differentiate if it was a change of intent vs. change of approach. For changes of approach (A4-CR-3), we noticed it was a matter of implementation detail rather than something fundamentally different in the behavior. For changes of intent, however, these gaps were not covered by any of the requirements previously defined (i.e. wanting requests to be wiped from device history was something never considered previously).

After figuring out their classifications, we also calculated risk scores for each of the requests based on their criticality x likelihood. Ultimately, this led us to a clear winner (A4-CR-4) since it was the only request with high likelihood and major criticality.

A4-CR-3 was a change of approach so it was disqualified from consideration based on assignment requirements. We did debate if this should be a change of intent since it could be considered a different behavior of the upload file page. But it ultimately felt too focused on implementation details.

This left only A4-CR-2 in contention with A4-CR-4 because AR-CR-1 proved to be a non-reproducible problem. For A4-CR-2, we had to first weigh its criticality in comparison to A4-CR-4. Although there was a risk that clients may not fill out the form due to not saving progress, the risk of having sensitive information retreivable in a dangerous situation seemed a much greater level of risk (life-threatening). Because of this, we ultimately chose A4-CR-4. Additionally, A4-CR-2 and A4-CR-4 directly conflicted with each other: one wanted saved progress while the other was trying to minimize saved information as much as possible. Choosing A4-CR-4 helps steer the product in one clear direction based on prioritizing risk level.

## 2. Quality Requirement and Acceptance Criteria (Malak)

Explain how the group got from the stakeholder's words to numbers. Discuss the assumptions and trade-offs that mattered most, and any criterion that the baseline measurement made the group revise.

## 3. Maintenance Mode Observations (Florence)

### Florence, Living Spec

The run went relatively smoothly, with very few problems - only found after probing. Most of the problems were maintenance issues found when cross-referencing against the documentation outside of `specs.md`(i.e. `tasks.md`, `research.md`); they were often out-dated and didn't reflect the latest updates to the specs.

My hypothesis for why this happened was because in the prompting, I had the agent highly focus on the spec updating process, without much input or intervention for the actual subsequential steps (i.e. when tasks are updated from the specs). Knowing this - for future iterations, more guidelines and verification tests need to be added to the planning and task update stages, so they can be enforced with the same level of scrutiny as the spec update stage.

Overall the agent performed well with self-handling implementation defects and requirements issues without intervention. For the implementation defects, it relied on unit tests that caught the issue and immediately self-patched a fix for it. For requirements issues, it seemed to handle these well due to the nature of this mode. It cross-referenced the spec.md for any conflicts, which was the single source of truth. Since it was always the most up-to-date version, it could rely on it to reflect the current state of the feature and make changes to the specs as needed to resolve any requirements conflicts or add additional details for things that were missing.

Overall, there was not a lot of intervention needed; they were mainly in the form of decisions I needed to make based on my own knowledge and interpretation of the requests so the agent could focus the change correctly.

From the probing, this mode left a few things in the repo that were in contradiction to the latest update. Mainly because they were not updated properly to either be removed or re-worded. Specifically, there were previous requirements for storing the intake request data locally, which is in direct contradiction to this milestone now saving those off the device for privacy and security.

### Member name, mode

Report every significant challenge or error you observed while the agent worked under your mode. No minimum number applies. For each challenge or error, explain:

- What happened, and at which stage (specify, plan, implement, validate).
- How you detected the problem.
- Whether the problem was an implementation defect, a requirements issue or a maintenance issue, and why you think so.
- What you did in response.

A run with few problems, or with none, is a valid finding. In that case, describe the checks you ran to look for problems and explain why you believe the mode handled this change well.

Then summarize your intervention notes and probe results. State what your mode preserved, and what your mode lost, duplicated or left in contradiction.

## 4. Mode Comparison (group)

| Measure                            | Living spec                       | Accumulated changes | Discarded spec |
| ---------------------------------- | --------------------------------- | ------------------- | -------------- |
| Acceptance criteria met            | 5                                 |                     |                |
| Regressions found                  | 0                                 |                     |                |
| Interventions, by knowledge source | 0                                 |                     |                |
| Maintenance issues found           | 4                                 |                     |                |
| Probe answers correct, out of 5    | 4 (two were partial, so 0.5 each) |                     |                |
| Time spent                         | 2 hrs total                       |                     |                |

State which branch the group selected and why. Argue whether a particular mode was best or whether the modes were equivalent, citing differences in the table and specific observations from Section 3. Each mode was tried once, by a different person. Explain which differences the group attributes to the mode and which differences could come from other causes, such as a member's prompting or run-to-run variation in the agent. A member who disagrees with the group's conclusion records the dissent here.

## 5. Reflection (Malak)

- Which decisions in this assignment required human judgment rather than the agent's judgment?
- On each branch, where would a new teammate, or a new agent session, find the truth about how the system is supposed to behave?
- What will the next change request cost under each mode? What will the tenth change request cost?
- Under what project conditions would the group choose each mode?
- What evidence from your work would the group show management to argue for or against adopting a single mode across the company?
