---
title: Lotties narrativos em destaque e no histórico da história — evaluation
spec: ./spec.md
plan: ./plan.md
spec_revision: 2
status: ready
base_commit: 7b0609f355800e3e1db33c8cb0e3a46116e85d99
evaluated_commit: 7b0609f355800e3e1db33c8cb0e3a46116e85d99
last_updated_at: 2026-12-19
---

# Evaluation — Lotties narrativos em destaque e no histórico da história

## Evaluated scope

- Spec: `./spec.md`
- Plan: `./plan.md`
- Base commit: `7b0609f355800e3e1db33c8cb0e3a46116e85d99` (branch `feat/story-lottie-blocks`)
- Evaluated commit: working tree over the base
- Pre-existing uncommitted changes, not made by this implementation: `documentation/design.md`, `doop.md`, `prds/lesson/visual-blocks-prd.md`, `prompts/design-prompt.md`, `rules/rules.md`, `design-reviews/lesson/visual-blocks-prd.md`

## Task assignments

Builder, paths and RF/CA come from `plan.md`. Rule Pack: the Spec's "Rule Pack" section, filtered by layer. Forbidden to every Builder: `documentation/features/**`, paths of other tasks, commits. Design: frames of the Design Contract (T4, T5). Exit: the task's focused tests, `check:code` and `check:types`.

## Criteria evidence

| Criterion | Verification | Real evidence | Remaining work |
| --- | --- | --- | --- |
| CA-01 | Passed | AV-01: EV-02 | none |
| CA-02 | Passed | AV-01: EV-02 | none |
| CA-03 | Passed | AV-02: EV-03 | none |
| CA-04 | Passed | AV-02: EV-03 | none |
| CA-05 | Passed | AV-01: EV-02 | none |
| CA-06 | Passed | AV-01: EV-02 | none |
| CA-07 | Passed | AV-01: EV-02 | none |
| CA-08 | Passed | AV-01: EV-02 | none |
| CA-09 | Passed | AV-03, AV-04, MV-01, VV-01; EV-04, EV-05, EV-10, VV-01; Visual Reviewer PASS | none |
| CA-10 | Passed | AV-03, AV-04, MV-01: EV-04, EV-05, EV-10 | none |
| CA-11 | Passed | AV-04, MV-01: EV-05, EV-10 | none |
| CA-12 | Passed | AV-03, AV-04, MV-01, VV-02; EV-04, EV-05, EV-10, VV-02; Visual Reviewer PASS | none |
| CA-13 | Passed | AV-04, MV-01: EV-05, EV-10 | none |
| CA-14 | Passed | AV-03: EV-04 | none |
| CA-15 | Passed | AV-01, AV-03: EV-02, EV-04 | none |
| CA-16 | Passed | AV-03: EV-04 | none |
| CA-17 | Passed | AV-03, AV-04: EV-04, EV-05 | none |
| CA-18 | Passed | AV-03, VV-03; EV-04, VV-03; Visual Reviewer PASS | none |
| CA-19 | Passed | AV-03, AV-04, VV-04, VV-05; EV-04, EV-05, VV-04, VV-05; Visual Reviewer PASS | none |
| CA-20 | Passed | AV-03, AV-04: EV-04, EV-05 | none |
| CA-21 | Passed | AV-03, AV-04: EV-04, EV-05 | none |
| CA-22 | Passed | AV-03, AV-04, VV-04; EV-04, EV-05, VV-04; Visual Reviewer PASS | none |
| CA-23 | Passed | AV-05, MV-02: EV-06, EV-11 | none |
| CA-24 | Passed | AV-05, MV-02: EV-06, EV-11 | none |
| CA-25 | Passed | MV-01: EV-10 | none |
| CA-26 | Passed | AV-06: EV-07 | none |
| CA-27 | Passed | AV-08: EV-09 , EV-14 , EV-17 | none |
| CA-28 | Passed | EV-05 captures; VV-01, VV-02, VV-03, VV-04, VV-05; Visual Reviewer PASS | none |
| CA-29 | Passed | AV-04: EV-05 | none |
| CA-30 | Passed | AV-03, AV-04; EV-15, EV-18 | none |

## Reviews

### Spec Reviewer

- Verdict: `clear`
- Revision: `1`
- Scope: compatibility with `architecture.md` and Rules before implementation
- Findings: none
- Revision 2 delta (2026-12-19): `clear` on recheck. One finding withdrawn (a Lottie cannot follow a question); four documentation findings fixed. Approved by the user (2026-12-19).

### Implementation Reviewer

- Current verdict: `PASS` for revision 2 (2026-12-19; read-only). Its earlier `FAIL` on the transitions (ACH-16, ACH-17) is resolved; history scenes painting over the header during a transition stays unreproduced and non-blocking.
- Revision 1 verdict: `PASS` (recheck of the later changes and of both blocking findings; read-only, no suites run).
- First verdict: `FAIL` on evidence, no functional defect in product code. Blocking: ACH-08 (audit missing) and ACH-09 (reduced-motion assertion could not fail), both resolved by the main task with new evidence (below).
- Non-blocking: low findings on CA-14, CA-20 and CA-29 coverage (resolved, ACH-10), RF-08 short description (ACH-11), `.rest` example (ACH-12) and the pre-existing editor crash (ACH-05).
- Limit declared by the Reviewer: no shell, so no `git diff`; test strength relies on `check:test-integrity`.

### Visual Reviewer

- First pass: `FAIL`, 6 of 10 rows, one defect (ACH-13: top fade over an unscrolled history). The fade predates this delivery.
- Recheck after the fix: `PASS`, 10 of 10 rows. It noted no capture of a scrolled history beside a highlight; the main task added that journey and inspected `vv-01-highlight-scrolled-{desktop,mobile}.png`: fade only over content scrolling out.
- Observation, not blocking: on mobile, an unscrolled history touches the divider under the caption with no top gap; the frames only show the scrolled state.

## UI Layer Audit

Lines are the whole file. No changed View has effects, services or contexts.

| Widget | Entry Point | View | Hook | Resultado | Evidência |
| --- | --- | --- | --- | --- | --- |
| Web `LottieAnimation` | `index.tsx:1-45` | `LottieAnimationView.tsx:1-86` | `useLottieAnimation.ts:1-208` | passed | diff, EV-04 |
| Web `StoryLottie` | `index.tsx:1-45` | `StoryLottieView.tsx:1-127` | `useStoryLottie.ts:1-84` | passed | diff, EV-18 |
| Web `StoryHighlight` | `index.tsx:1-17` | `StoryHighlightView.tsx:1-34` | `useStoryHighlight.ts:1-16` | passed | diff, EV-18 |
| Web `StoryHistory` | `index.tsx:1-47` | `StoryHistoryView.tsx:1-101` | `useStoryHistory.ts:1-97` | passed | diff, EV-18 |
| Web `StoryBlock` | `index.tsx:1-46` | `StoryBlockView.tsx:1-166` | `useStoryBlock.ts:1-54` | passed | diff, EV-04 |
| Web Lesson page | `index.tsx:1-68` | `LessonPageView.tsx:1-118` | `useLessonPage.ts:1-602`, `useStoryViewTransition.ts:1-32` | passed | diff, EV-18 |
| Backoffice `TextBlocks` | `index.tsx:1-36` | `TextBlocksView.tsx:1-202` | `useTextBlocks.ts:1-145` | passed | diff, EV-06 |
| Backoffice `TextBlockCard` | `index.tsx:1-30` | `TextBlockCardView.tsx:1-134` | `useTextBlockCard.ts:1-37` | passed | diff, EV-06 |
| Backoffice `BlockTypeBadge` | `index.tsx:1-11` | `BlockTypeBadgeView.tsx:1-20` | none | passed | diff, EV-06 |
| Backoffice `BlockLottieDetails` | `index.tsx:1-3` (alias) | `BlockLottieDetailsView.tsx:1-29` | none | passed | diff, EV-06 |
| Backoffice `LessonStory` page | unchanged | unchanged | `useLessonStoryPage.ts:1-614` | passed | diff, EV-06 |
| Backoffice `Mdx` | unchanged | unchanged | `useMdx.ts` | passed | diff, EV-06 |

## Manual and visual inventory

| MV/VV | CA | Surface/route | State | Viewport | Doop frame | Candidate | Artifact | Observed result | Reviewer disposition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MV-01 | CA-09,10,11,12,13,25 | `/lesson/logica-de-programacao` | reading journey | 1440×900 e 390×844 | — | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/mv/desktop-*.png, mobile-*.png | passed | not applicable |
| MV-02 | CA-23,24 | Backoffice story editor | edit and save | desktop | — | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/mv/bo-lottie-card.png | passed | not applicable |
| VV-01 | CA-09,28 | lesson | highlight | 1440×900 | Leitura com destaque / Desktop | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-01-highlight-desktop.png | matches the frame within the approved deviations | pass |
| VV-01 | CA-09,28 | lesson | highlight | 390×844 | Leitura com destaque / Mobile | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-01-highlight-mobile.png | matches the frame within the approved deviations | pass |
| VV-02 | CA-12,28 | lesson | history | 1440×900 | Leitura após destaque / Desktop | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-02-history-desktop.png | matches the frame within the approved deviations | pass |
| VV-02 | CA-12,28 | lesson | history | 390×844 | Leitura após destaque / Mobile | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-02-history-mobile.png | matches the frame within the approved deviations | pass |
| VV-03 | CA-18,28 | lesson | loading | 1440×900 | Leitura com destaque / carregando / Desktop | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-03-loading-desktop.png | matches the frame within the approved deviations | pass |
| VV-03 | CA-18,28 | lesson | loading | 390×844 | Leitura com destaque / carregando / Mobile | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-03-loading-mobile.png | matches the frame within the approved deviations | pass |
| VV-04 | CA-19,28 | lesson | highlight failure | 1440×900 | Leitura com destaque / falha ao carregar / Desktop | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-04-highlight-failure-desktop.png | matches the frame within the approved deviations | pass |
| VV-04 | CA-19,22,28 | lesson | highlight failure, long text | 390×844 | Leitura com destaque / falha ao carregar / Mobile | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-04-highlight-failure-mobile.png e vv-04-highlight-failure-long-mobile.png | matches the frame within the approved deviations | pass |
| VV-05 | CA-19,28 | lesson | history failure | 1440×900 | Leitura após destaque / falha ao carregar / Desktop | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-05-history-failure-desktop.png | matches the frame within the approved deviations | pass |
| VV-05 | CA-19,28 | lesson | history failure | 390×844 | Leitura após destaque / falha ao carregar / Mobile | working tree | /tmp/claude-1000/-home-petros-projects-stardust/b369616b-a270-4809-9c59-1a23ac540859/scratchpad/captures-final/vv-05-history-failure-mobile.png | matches the frame within the approved deviations | pass |

## Sensors and preflight

| Command | State | Evidence |
| --- | --- | --- |
| `pnpm run check:web-quality --route lesson` (baseline, before any code edit) | Passed | EV-01: median of 3, base commit, seed explorer account with planet Aurora opened. Mobile: performance 73, accessibility 96, best-practices 96, LCP 3195 ms, TBT 773 ms, CLS 0.001. Desktop: 98, 96, 100, LCP 597 ms, TBT 45 ms, CLS 0.000 |
| EV-02, AV-01: Core focused suites, then `test:unit -- src/lesson src/storage/domain/structures` | Passed | 45 tests; 27 suites, 133 tests |
| EV-03, AV-02: `db:test`, then `test:hono` on `UpdateTextBlocksByStarRoute.test.ts` (env from `apps/server/.env.local`, `MAILPIT_API_URL` on 54334) | Passed | 13/13. Retained: no Server, validation or Core path changed since |
| EV-04, AV-03: Web unit, Lottie and Lesson folders, integrated candidate | Passed | 46 suites, 296 tests (CI placeholder env) |
| EV-05, AV-04: `test:integration tests/lesson/pages/lesson.page.test.ts`, `CAPTURE_STORY_SCREENSHOTS=1`, `.env.testing` with the CI placeholders (removed afterwards) | Passed | 16/16 (8 previous cases unchanged in content, 8 new). Reduced-motion assertion proven able to fail: with `useReducedMotion` disabled it failed, and passed once restored. A first run failed 3 assertions that compared raw SVG markup; the difference was attribute order and float noise, and the comparison was normalized |
| EV-06, AV-05: Backoffice `useMdx` and `LessonStory` suites | Passed | 7 suites, 27 tests |
| EV-07, AV-06: `node --test` seed-database and seed-staging-assets | Passed | 18/18 |
| EV-08, AV-07: `check:code`, `check:types`, `check:complexity` (core, validation, server, web, backoffice), `check:architecture`, `check:test-integrity`, `check:spec-implementation --require-plan`, `check:changed` | Passed | All exit 0; 69 contracted paths, plan 69/69 rows. Backoffice `check:types` needs `VITE_*` values: it failed without them (also the only failure in `check:changed`) and passed with local placeholders. `check:changed` skipped related tests and changed-line coverage of Core and Web (more than 40 importing tests) and Server integration (EV-03). Web complexity: 4 non-blocking warnings |
| EV-09, AV-08: `check:web-quality --route lesson`, attempt at position 1 (Lottie highlighted) | Passed | Rerun after ACH-13. Mobile: 75, 96, 96, LCP 2873 ms, TBT 696 ms, CLS 0.000. Desktop: 97, 96, 100, LCP 638 ms, TBT 49 ms, CLS 0.059 (baseline 0.000, limit 0.1) |
| EV-10, MV-01: Chromium, local stack, 1440×900 and 390×844 | Passed | Lottie file 200, attempt GET 200, PATCH continuation 200; plays in highlight, stays still after continue, replays once after reload, still in history; `db:seed` text types default, lottie, default, default. One hydration error from `LessonHeader` (ACH-06) |
| EV-12, MV-01 repeated after ACH-13, as the recheck asked | Passed | Same observations and endpoint statuses as EV-10 on both viewports; same ACH-06 hydration error |
| EV-13, after ACH-14 (2026-12-19): Web unit of Lesson and Lottie folders; `check:code`, `check:types`, `check:complexity` (web); lesson browser journeys; read-only visit of the highlighted block at 1440×900, 390×844 and reduced motion on the local stack | Passed | 46 suites, 297 tests; 16/16; fade from opacity 0 in about 0.65 s with a 16 px rise; with reduced motion the offset drops to 0 before the fade; no attempt write. ACH-06 hydration error on mobile. Retains the VV captures: the final state is unchanged |
| EV-14, AV-08 after ACH-14: `check:web-quality --route lesson`, attempt at position 1 | Passed | Mobile: 74, 96, 96, LCP 2875 ms, TBT 793 ms, CLS 0.001. Desktop: 97, 96, 100, LCP 634 ms, TBT 41 ms, CLS 0.059. Replaces EV-09 |
| EV-15, after ACH-15 (2026-12-19): Web unit of Lesson and Lottie folders; `check:code`, `check:types`, `check:complexity`; lesson browser journeys; visit of the local lesson at 1440×900 and 390×844 with Server writes blocked in the browser | Passed | 48 suites, 305 tests; 17/17; 600 ms view transition of the scene group as it leaves the highlight; attempt unchanged. Entrance covered by the browser journey. ACH-06 hydration error on mobile. VV captures retained: final state unchanged |
| EV-16, AV-08 after ACH-15: `check:web-quality --route lesson`, attempt at position 0 (no highlight) | Stale | All metrics within limits. Mobile: 76, 96, 96, LCP 2871 ms, TBT 667 ms, CLS 0.000. Desktop: 98, 96, 100, LCP 623 ms, TBT 39 ms, CLS 0.000. Does not satisfy CA-27: the Lottie was not highlighted |
| EV-17, AV-08 after ACH-15: `check:web-quality --route lesson`, local attempt set to position 1 (Lottie highlighted) for the run and restored after | Passed | Mobile: 76, 96, 96, LCP 2292 ms, TBT 733 ms, CLS 0.000. Desktop: 97, 96, 100, LCP 629 ms, TBT 47 ms, CLS 0.059 (limit 0.1). Replaces EV-14 |
| EV-18, after ACH-17 (2026-12-19): Web unit of Lesson and Lottie folders; `check:code`, `check:types`, `check:complexity` (web); lesson browser journeys | Passed | 48 suites, 309 tests; 17/17. EV-17 retained: the change is in the click path, not in the load |
| EV-19, Visual Reviewer on the current tree; captures in `…/scratchpad/captures-final/` | Passed | 10 of 10 rows; the settled states match the frames. Replaces the earlier captures, which no longer exist on disk |
| EV-20, after ACH-18 (2026-12-19): Web unit of Lesson and Lottie folders; `check:code`, `check:types`, `check:complexity`, `check:architecture`; lesson browser journeys | Passed | 48 suites, 311 tests; 17/17. MV and VV evidence retained: only the failure path changed |
| EV-11, MV-02: Chromium, Backoffice editor and student view | Passed | Card read-only with file, description, caption and notice; no lottie add button; PUT 200 carries the lottie data unchanged; student saw the edit; original text restored by a second PUT 200. Run with a temporary Vite alias for `lottie-react`, deleted afterwards (ACH-05) |

## Warnings and findings

- ACH-01 — environment, pre-existing: `quay.io/minio` images of `docker-compose.yml` return 401. Worked around with the existing local container `stardust-minio-tmp` (chainguard image). Repository not changed. Open for the user.
- ACH-02 — environment, pre-existing: `docker/supabase/reset.sh` keeps the global default ACL, so a second `db:test` fails at `db:migrate` with "verified baseline adoption". Worked around on the local database with `ALTER DEFAULT PRIVILEGES FOR ROLE postgres GRANT EXECUTE ON FUNCTIONS TO PUBLIC`. Open for the user.
- ACH-03 — environment: the seed explorer has no opened planet, so `/lesson/logica-de-programacao` answers 404. Row inserted in `users_opened_planets` on the local database before measuring.
- ACH-04 — documentation drift: Tooling says local Server port 3334; the machine's `.env.local` files use 3333. Not changed.

- ACH-05 — pre-existing, outside this Spec: the Backoffice story editor crashes (`React error #130` in `LottieAnimationView`, `lottie-react` default import) in `react-router dev` and in the production build. That component and the lockfile are unchanged. MV-02 used a temporary alias to the ESM file. Open for the user.
- ACH-06 — pre-existing, outside this Spec: hydration mismatch in `LessonHeader` on a narrow client (`useBreakpoint`). The header is unchanged. Open for the user.
- ACH-07 — observation: `/storage/files?folder=images/story` answers 500 on the local Backoffice after saving; story pictures are not part of this delivery. Open for the user.

- ACH-08 — resolved: UI Layer Audit added above.
- ACH-09 — resolved: the "does not animate" journeys now expect the last frame within 1 s of the first draw (the scene lasts 3 s).
- ACH-10 — resolved: journeys assert the second scene replaces the first in the highlight, a successful retry of the highlighted scene plays, and the box stays inside the viewport.
- ACH-11 — accepted, open for the user: Core accepts a 1–2 character Lottie description, the editor requires 3 to save, and the field is read-only.
- ACH-12 — resolved: `PUT /lesson/text-blocks/star/:starId` added to `apps/server/rest-client/lesson/text-blocks.rest` (not in the Spec's path map: Spec gap). The request was not executed.
- ACH-13 — resolved: the fade beside a highlight renders only while the history is scrolled.
- After ACH-13, EV-04, EV-05, EV-09, the captures and the static checks of Web and Server, architecture, test integrity and Spec conformance were rerun and pass.

- ACH-14 — resolved (user request, 2026-12-19): the highlight appeared without the entrance that RP-02 asks for. It now fades in like the story blocks. EV-09 (AV-08) predates it and was rerun as EV-14 after the user freed port 3000.

- ACH-15 — resolved (user request, 2026-12-19): the highlight now enters and leaves through the View Transitions API; the fade of ACH-14 remains for first load, reduced motion and browsers without support. EV-14 predates it. EV-16 was measured without the highlight; EV-17 measured with it and passed.

- ACH-16 — resolved, was blocking (Implementation Reviewer, 2026-12-19): the transitions of ACH-14/15 change the visual intent and interfaces, so the Spec needs revision 2. Drafted and `clear` with the Spec Reviewer; approved by the user (2026-12-19); Plan reconciled.
- ACH-17 — resolved: a second Continue before the deferred view-transition callback repeated the step (now ignored), a replaced transition could lose its mark, and replacement, completion and the entrance keyframes lacked tests. The unreachable question-path branch was removed. Not reproduced, left open as non-blocking: history scenes may paint over the header during the 600 ms.

- ACH-18 — resolved (PR review, P3): a step that threw inside the view transition would have left Continue locked. The lock is released in `finally` and a rejected transition is handled.

## Preventive analysis of findings

| Finding | Cause | Preventive action/document | State |
| --- | --- | --- | --- |
| ACH-01..07 | local environment or pre-existing code, outside this Spec | report to the user | open |
| ACH-09 | a poll timeout longer than the animation let normal playback satisfy the assertion | fixed in the test; no Rule changed | closed |
| ACH-13 | fade rendered without the scroll condition, never captured before | unit test and browser journey added | closed |

## Decisions

- `stardust-minio-tmp` reused instead of editing `docker-compose.yml`, which is outside the Spec.

## Lessons learned

- "It must not animate" assertions need a timeout shorter than the animation (ACH-09). No Rule change; a candidate for `web-app-routes-testing-rules.md`, left to the user.

## Delivery

Product delivery against `visual-blocks-prd.md`:

| RP/JN | RF coverage | Evidence | Disposition |
| --- | --- | --- | --- |
| RP-01 | RF-01 | EV-02, EV-03 | partially_implemented: Lotties as story blocks; images and activity scenes belong to block programming |
| RP-02 / JN-01 | RF-02, RF-03, RF-11 | EV-02, EV-04, EV-05, EV-10, EV-18 | implemented |
| RP-03 / JN-02 | RF-04 | EV-05, EV-10 | partially_implemented: the optional sound effect is deferred (Q4) |
| RP-04 / JN-04 | RF-05 | EV-05, EV-10 | implemented |
| RP-06 | RF-05 | EV-05, EV-10 | implemented |
| RP-07 / JN-05 | RF-06 | EV-04, EV-05 | implemented for Lotties |
| RP-08 / JN-06 | RF-07 | EV-04, EV-05 | partially_implemented: visuals required to answer a question are out of scope |

- Publication: authorized by the user on 2026-12-19. Branch `feat/story-lottie-blocks`, commits `e55ee1109`..`aa24f1749` plus the review fix, PR https://github.com/JohnPetros/stardust/pull/726.
- When a PR is opened: state ACH-05 in it, and confirm the staging upload after the staging workflows.
- Issue #614 text still describes controls and images in the highlight, which the PRD dropped.

## Documentation alignment

- Spec: aligned
- Tooling, Infrastructure, Architecture and Design: aligned (T8)

## Handoff

- Spec revision and branch/candidate: 2, `feat/story-lottie-blocks`, uncommitted
- Criteria verified / unverified: CA-01 to CA-29 verified
- Interrupted or uncommitted paths and their ownership: see `plan.md`
- Latest reusable results and stale evidence: EV-01 to EV-11
- Processes/ports started by the task and cleanup: Server, Web and Backoffice dev servers, the local Supabase, Redis and Inngest containers and `stardust-minio-tmp` stopped; volumes kept
- Specific blockers: none
- Next action: PR CI and review conversations

## Conclusion

- State: `ready`: publication authorized by the user (2026-12-19), PR CI pending
- Next action: PR CI and review conversations
