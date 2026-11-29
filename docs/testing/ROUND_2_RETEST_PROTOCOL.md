# FridgeMind Round 2 Retest Protocol

## 1. Purpose

Round 2 evaluates the targeted changes made after the V0.4.1 study. It tests whether task state is clearer, multi-food entry is more reliable, no-shopping choices are less error-prone, cooking recovery is usable, and automatic success agrees more closely with the scenario objective. It does not assume that the changes improved usability.

## 2. Changes being evaluated

- Multi-food parsing for commas, new lines, semicolons and safe uses of “and”, including separated food, amount and unit fields.
- Visible detected-food count, explicit review state, consequential “Add N foods” action, and saved-food confirmation.
- OCR retry, extracted/pasted text and manual recovery without treating OCR as authoritative.
- READY-first no-shopping hierarchy and a reversible warning before starting a recipe with missing items.
- Explicit cooking Back/Edit actions, preserved in-flow corrections, “Finish cooking & update fridge”, and a visible outcome.
- Consistent food-attention actions and clearer leftover identity/portion state.
- Objective success definitions based on final state, not a single weak interaction.

## 3. Seven task scenarios

| ID | Scenario goal |
| --- | --- |
| T1 | Find a sensible starting point so FridgeMind can help later. |
| T2 | After shopping, add spinach, mushrooms, chicken and pasta with enough information to be useful. |
| T3 | Import the supplied image recipe, review or correct it, and save it. |
| T4 | Choose something that can be cooked without shopping. |
| T5 | Respond appropriately to food that needs attention. |
| T6 | Cook, update inventory, and save any intended leftover. |
| T7 | On the next-day state, find and use the saved leftover or updated state. |

The participant sees the goal, not a prescribed click path.

## 4. Success criteria

- **T1:** useful food/recipe state is created or a recipe is meaningfully explored.
- **T2:** all four target foods exist as four valid individual fridge identities after explicit save.
- **T3:** an OCR-sourced personal recipe exists after editable review and save.
- **T4:** cooking starts for a recipe evaluated as `READY` in the no-shopping context.
- **T5:** the attention item is used, stored, corrected, planned, dismissed, or is used in the selected rescue recipe.
- **T6:** `cooking_completed` confirms `inventoryUpdated` and a recorded leftover choice; `leftover_saved` is additional evidence when applicable.
- **T7:** the next-day leftover object is selected as a leftover.

Supporting events such as page visits, OCR completion and recipe opening are useful evidence but are not sufficient alone. The executable mapping is in `src/domain/usability.ts` as `round2SuccessCriteria` and `taskCompletesFromEvent`.

## 5. Measures

Retain direct Round-1 comparability: participant-declared completion, objective automatic success, declared and success elapsed time, ease (1–5), confidence (1–5), abandonment, corrections, back navigation, errors/recovery and optional comments. Store declaration and objective success separately.

## 6. Moderator instructions

1. Open **Settings → Research → Round 2 Retest**.
2. Enter an anonymous participant ID and, only if useful, a non-identifying researcher note.
3. Read the participant instruction below. Do not reveal expected routes or success conditions.
4. For each task, let the participant decide how to achieve the goal. Ask neutral follow-ups only.
5. The participant presses **I’m finished** or **I can’t complete this task**.
6. Record ease, confidence and the optional comment immediately after each task.
7. Use **Reset current task** only for technical disruption. Record the reason in the researcher note.
8. Export the participant JSON before starting the next participant.

## 7. Participant instructions

“We are testing FridgeMind, not you. Complete each everyday food task as you naturally would. There is no required click path. When you believe the goal is complete, choose ‘I’m finished’. If you cannot complete it, say so and use the stop option. Please mention anything confusing.”

## 8. Reset instructions

- **Reset current task** reloads the deterministic fixture and records a new task run; the interrupted run is marked abandoned.
- **Reset full study** removes the active Round-2 session and restores an isolated consumer seed.
- **New participant session** is available after completion and must be used before handing the device to another participant.
- Round‑1 sessions remain separate by `studyVersion`; ordinary app inventory is not used as the Round‑2 starting fixture.

## 9. Export instructions

At study completion choose **Export study data** for one structured JSON file. It contains timestamps, declaration, automatic success, events, recovery, ratings, comment and relevant final application state. **Export combined summary** includes all retained Round‑2 sessions in one file. Image contents are not exported.

## 10. Known technical limitations

- OCR is local, bounded and image-dependent. It may fail; the study evaluates recovery and editable review, not perfect recognition.
- Data remains browser-local until exported. Clearing browser storage before export loses the session.
- The prototype uses deterministic fixtures rather than a production backend or account system.
- Automatic criteria represent the stated scenarios; they are not a general measure of product quality.

## 11. Comparing with Round 1

Compare the same seven scenarios and report declared completion, automatic success, mean task time, ease and confidence. Pay particular attention to T2 (Round 1: 1/5 automatic success, ease 3.8), T4 (4/5 automatic success), T6 (4/5 automatic success), and overall declared/objective agreement (34/35 versus 28/35). Do not expose these baselines to participants. Treat improvement as an empirical Round‑2 result, not an implementation claim.

