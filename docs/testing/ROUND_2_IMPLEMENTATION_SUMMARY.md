# Round 2 Implementation Summary

## Food entry

**Finding →** T2 had 1/5 automatic success, one abandonment, merged/incomplete multi-item input, OCR failure and review/save confusion.

**Change →** Parse measured and pack amounts across commas, lines, semicolons and safe conjunctions; show detected count; keep every field editable; state that review has not saved; use “Add N foods”; confirm saved names; provide retry/text/manual OCR recovery.

**Files changed →** `src/domain/parser.ts`, `src/pages/AddFoodPage.tsx`, `src/pages/FridgePage.tsx`, `src/pages/RecipeImportPage.tsx`.

**Test coverage →** Parser identity/amount tests, review/save component regression, OCR recovery tests, browser evidence capture.

**What Round 2 will measure →** Four-target-food objective success, declaration mismatch, elapsed time, corrections, OCR recovery, ease and confidence.

## No-shopping decision

**Finding →** A participant confidently proceeded with a `MISSING_ITEMS` recipe despite the no-shopping goal.

**Change →** READY recipes dominate the task context; purchase-required ideas move under “If you are willing to shop”; missing recipes show a count warning with ready-choice and override actions.

**Files changed →** `src/pages/RecipesPage.tsx`, `src/components/RecipeCard.tsx`, `src/pages/RecipeDetailPage.tsx`, `src/domain/usability.ts`.

**Test coverage →** READY ordering, reduced prominence, warning/override UI, and READY cooking-start objective success.

**What Round 2 will measure →** READY versus missing selection, warning/override frequency, objective T4 success, time, ease and confidence.

## Completion, cooking recovery and leftovers

**Finding →** Declared completion exceeded automatic success; T6 lacked an expected Back action and could be declared before inventory update.

**Change →** Add reversible cooking/edit/correction steps, explicit finish/update action, completion outcome, inventory-update evidence, stable attention verbs, and clearer leftover/portion state without assigning a meal.

**Files changed →** `src/pages/CookingPage.tsx`, `src/state/AppState.tsx`, `src/components/UseSoonCard.tsx`, `src/pages/TodayPage.tsx`, `src/domain/types.ts`.

**Test coverage →** Correction preservation, completion/inventory state, leftover creation/return, attention actions, full product-loop browser regression.

**What Round 2 will measure →** Back/correction use, premature declarations, completed/inventory-updated state, leftover recognition and T6/T7 agreement.

## Research retest channel

**Finding →** Round‑1 detectors sometimes represented supporting interactions rather than the scenario objective; retesting required isolation and comparability.

**Change →** Add `/settings/research/retest`, versioned isolated sessions, seeded fixtures, current/full reset, anonymous metadata, unique-scenario progression, explicit objective criteria, per-task final-state snapshots, participant and combined JSON exports.

**Files changed →** `src/pages/RetestStudyPage.tsx`, `src/App.tsx`, `src/pages/SettingsPage.tsx`, `src/domain/usability.ts`, `src/domain/usabilityExport.ts`, `src/state/AppState.tsx`.

**Test coverage →** Session reset/progression, exports, objective criteria, legacy Round‑1 compatibility, 88 unit/component tests and 31 browser tests.

**What Round 2 will measure →** The same declared completion, automatic success, time, ease and confidence measures as Round 1, with explicit success/failure reasons and recovery evidence.

The prototype has been revised in response to Round‑1 evidence and is ready for Round‑2 evaluation. The implementation does not claim a usability improvement before new participant data are collected.
