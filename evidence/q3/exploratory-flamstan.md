# Q3 Exploratory Testing Session – Flamstan

**Charter** — Explore Faults as an academic and Maintenance and Reports as a
technician. Use keyboard navigation, invalid form input, and browser zoom to
check focus visibility, error recovery, and the clarity of reported totals.

**Date** — 6 December 2026  
**Session time** — 19:36–19:59 (23 minutes)  
**Build tested** — `main` at commit `4960d6b`  
**Environment** — Chrome on Windows, local application  
**Accounts used** — Academic and technician  

## Session notes

| Area | Action | Observation | Finding |
|---|---|---|---|
| Faults | Used Tab and Shift+Tab through the fault form | The focus order was logical. The outline was clear on the description field but hard to distinguish on the dark-blue **Report fault** button. | F1 |
| Faults | Submitted a description shorter than 10 characters | The error appeared at the top of the page. Focus stayed on **Report fault**, and the form retained my entries. | — |
| Faults | Corrected the description and resubmitted | The confirmation “Fault reported” appeared at the top of the page. | — |
| Maintenance | Tabbed through the scheduling form and scheduled “Power cable loose (Test2)” for `EQ-001` | The controls followed a logical order. I could locate the new task and reach its **Mark complete** button using the keyboard. | — |
| Maintenance | Activated **Mark complete** with Enter, then pressed Tab again | The button disappeared and I could no longer see where focus was. The next Tab press moved to the first remaining **Mark complete** button. The completed task was easy to identify by its **Completed** state. | F2 |
| Reports | Opened Reports and pressed Tab after the final page control | The highlighted navigation button and page heading identified the active section. Focus moved to Chrome’s **Tab Search** button after the last focusable control on the page. | — |
| Reports | Compared **Open faults (4)** with the Faults table | I counted two open, two in-progress, and one resolved fault. The total correctly included the four unresolved faults, although the heading could be read as counting only faults with the `open` status. | F3 |
| Reports | Viewed the report cards at 200% browser zoom | All four cards and their values remained readable in the window I tested, with no visible clipping. | — |

## Findings

| ID | Type | Finding and impact | Severity | GitHub issue |
|---|---|---|---|---|
| F1 | Keyboard accessibility | The focus outline is hard to see on **Report fault**. A keyboard user may struggle to tell whether pressing Enter will submit the form. | Medium | [#32](https://github.com/flamstanVB/CPS6002-Software_Testing_and_Quality_Assurance/issues/32) |
| F2 | Keyboard accessibility | Focus becomes unclear after **Mark complete** disappears. The next Tab press takes the user to a different task’s completion button, so they may lose their place. | Medium | [#33](https://github.com/flamstanVB/CPS6002-Software_Testing_and_Quality_Assurance/issues/33) |
| F3 | Usability | **Open faults** includes in-progress faults. A technician may expect it to count only rows marked `open`. **Unresolved faults** would make the meaning clearer. | Low | — |

## What worked well

- The fault form retained my entries after validation failed, so I only had to
  correct the description before resubmitting.
- The maintenance table clearly showed the task had been completed.
- The report total matched the Faults table, and the summary remained readable
  at 200% zoom in the window tested.

## What the automated checks missed

The axe scans passed on Faults, Maintenance, and Reports. Manual keyboard
testing revealed two issues those runs did not flag. The focus outline was
difficult to see on **Report fault**, and it was unclear where focus went
after **Mark complete** disappeared. Comparing the report with individual
fault rows also revealed that a correct total can still have an ambiguous label.

## Follow-up checks

- **F1** — After a styling change, use Tab to move from the description field to
  **Report fault** and check that focus is easy to see on both controls.
- **F2** — After a focus change, complete a task with the keyboard while other
  incomplete tasks remain. Check where focus moves and what the next Tab press
  selects.
- **F3** — If the heading changes, check that the label still matches a total
  that includes open and in-progress faults and excludes resolved faults.

## Scope

I assessed focus visibility by eye and tested zoom in one Chrome window.
The session did not include screen-reader testing.