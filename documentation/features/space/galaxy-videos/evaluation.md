---
title: Vídeos de apresentação dos planetas e de encerramento da trilha na Galáxia — evaluation
spec: ./spec.md
plan: ./plan.md
spec_revision: 1
status: completed
base_commit: dca230d98778da4ac521c1503b73a758afbf1112
evaluated_commit: 7107c71231f574a11adc7fa8c2340ddbf077f1ea
last_updated_at: 2026-12-04
---

# Evaluation — Vídeos da Galáxia

## Evaluated scope

- Spec: `./spec.md` (revision 1)
- Plan: `./plan.md`
- Base commit: `dca230d98` (`origin/main`)
- Branch: `feat/galaxy-video-presentation`, HEAD `9bf2abb3d` at kickoff; the branch's earlier commits touch no contracted path.

## Assignments

Task paths, RF/CA and Builder are in `plan.md`. Forbidden for every Builder: `spec.md`, `plan.md`, `evaluation.md`, PRDs, Rules, Architecture, the Doop canvas, and the paths of other tasks.

| Task | RP/JN | Rule Pack | Design references | Exits |
| ---- | ----- | --------- | ----------------- | ----- |
| T1 | RP-10, RP-11 | core-package, domain-objects-testing, use-cases-testing, code-conventions | — | AV-01, AV-02 |
| T2 | RP-10, RP-11 | code-conventions | — | AV-05 |
| T3 | RP-10, RP-11 | database, server-application, server-routes-testing | — | AV-03, AV-04 |
| T4 | RP-07, RP-10, RP-11 / JN-07, JN-08 | ui-layer, widget-tests, code-conventions, web-application | `VideoDialog` and the dialog frames of the Spec matrix | AV-07 |
| T5 | RP-05, RP-10 / JN-08, JN-09 | ui-layer, widget-tests | `PlanetHeader`, `MapPlanet`, map frames | AV-06 |
| T6 | RP-06, RP-11 / JN-07 | rpc-layer, handlers-testing, ui-layer, widget-tests, web-app-routes-testing | ending dialog frames | AV-09 |
| T7 | JN-07, JN-08, JN-09 | web-app-routes-testing | — | AV-08, AV-10 |
| T8 | — | documentation language rules of `AGENTS.md` | — | diff review |
| T9 | RP-10 | — | — | MV-01 |

## Criteria evidence

| Criterion | Verification | Real evidence | Remaining work |
| --------- | ------------ | ------------- | -------------- |
| CA-01 | Passed | EV-06, EV-07 — AV-03, AV-04 | none |
| CA-02 | Passed | EV-01, EV-07 — AV-02, AV-03 | none |
| CA-03 | Passed | EV-06, EV-07 | none |
| CA-04 | Passed | EV-01, EV-15 | none |
| CA-05 | Passed | EV-01, EV-15 | none |
| CA-06 | Passed | EV-26, EV-33 — `storage:seed` on local MinIO | none |
| CA-07 | Passed | EV-04, EV-27 — real upload plan and guards | none |
| CA-08 | Passed | EV-11, EV-15, EV-20, EV-28, EV-31, EV-40, EV-47 — AV-06, AV-08, MV-01 | none |
| CA-09 | Passed | EV-11, EV-15 — AV-06, AV-08 | none |
| CA-10 | Passed | EV-11, EV-15 — AV-06, existing toast journey | none |
| CA-11 | Passed | EV-11, EV-23 — AV-08 | none |
| CA-12 | Passed | EV-15, EV-20, EV-23 | none |
| CA-13 | Passed | EV-11, EV-15 | none |
| CA-14 | Passed | EV-15, EV-20 (sound on) — AV-07 | none |
| CA-15 | Passed | EV-11, EV-15 | none |
| CA-16 | Passed | EV-11, EV-15 | none |
| CA-17 | Passed | EV-11, EV-15 | none |
| CA-18 | Passed | EV-11, EV-15, EV-20 | none |
| CA-19 | Passed | EV-15, VV capture — AV-07 | none |
| CA-20 | Passed | EV-11, EV-15, EV-20 | none |
| CA-21 | Passed | EV-23, EV-20, VV-03 — AV-07, AV-08 | none |
| CA-22 | Passed | EV-15 — AV-09 | none |
| CA-23 | Passed | EV-11, EV-15, EV-21 | none |
| CA-24 | Passed | EV-11, EV-15, EV-21 | none |
| CA-25 | Passed | EV-11, EV-15 | none |
| CA-26 | Passed | EV-23 — AV-10 | none |
| CA-27 | Passed | VV-01, VV-02 — Visual Reviewer PASS | none |
| CA-28 | Passed | VV-04 — Visual Reviewer PASS; ACH-12 Mobile accepted by the user | none |
| CA-29 | Passed | EV-28 — MV-01 in Google Chrome | none |

## Reviews

### Spec Reviewer

- Verdict: `clear`
- Revision: `1`
- Scope: compatibility with `architecture.md` and Rules before implementation
- Findings: none open (Spec revision history)

### Implementation Reviewer

- Verdict: `PASS` (final recheck, 2026-12-03, with the Aurora MP4, the ACH-17 test change and the Spec corrections); earlier verdict `BLOCKED` only on the missing MP4. It could not run commands, check the MP4 hash or content, or verify the ACH-17 cause
- Commit: `9bf2abb3d` + working tree
- Scoped rechecks, 2026-12-04: `PASS` for the alignment fix (`PlanetView.tsx`, both journey files), then `PASS` for the follow-up test edits. Their low findings were applied (EV-40, EV-47) or recorded below; the last one (N-1, assert the open request) was applied after the final verdict and was verified by rerun only
- Findings: ACH-13 to ACH-16 from the first pass; four low items on the second, applied (EV-25) or recorded here; only ledger items and the DT-03 wording (ACH-08) on the final one

### Visual Reviewer

- Verdict: `PASS` (recheck; first pass `FAIL`, ACH-11 and missing captures). It relies on ACH-12, whose Mobile differences the user accepted on 2026-12-03
- Commit: `9bf2abb3d` + working tree
- Disposition: VV-02 playing and failure `match`; every other VV row `approved adaptation`
- Alignment recheck (2026-12-04): `PASS` for the planet header of the seven VV-04 rows, with current frame exports; art on the trail axis in all of them; no side-navigation overlap at 1024 px. Pre-existing differences in ACH-24
- Final recheck (2026-12-03): `PASS` for the Mobile map and both FAB frames, captured late (EV-34). All three differ from their frames (`mismatch`), classed as pre-existing (ACH-18)

| Gate | State | Evidence |
| ---- | ----- | -------- |
| UI Layer Audit | passed | EV-22, matrix below |
| Doop/Web comparison | passed; ACH-12 Mobile differences accepted; ACH-18 and ACH-24 pre-existing | Visual Reviewer rechecks; the captures were written to `apps/web/test-results/galaxy-videos/` and later erased by Playwright runs |

EV-22 — UI Layer Audit (Implementation Reviewer), paths under `apps/web/src/ui`:

| Widget | Entry Point | View | Hook | Result |
| ------ | ----------- | ---- | ---- | ------ |
| `VideoDialog` | `global/widgets/components/VideoDialog/index.tsx:23-67` | `VideoDialogView.tsx:373-391` | `useVideoDialog.ts:194-257` | passed |
| `Planet` | `space/widgets/pages/Space/Planet/index.tsx:18-53` | `PlanetView.tsx:319-331` | `usePlanet.ts:113-145` | passed |
| `PlanetLock` | `.../Planet/PlanetLock/index.tsx:10-26` | `PlanetLockView.tsx` (unchanged) | `usePlanetLock.ts:49-81` | passed |
| `EndingPage` | `lesson/widgets/pages/Ending/index.tsx:17-46` | `EndingPageView.tsx:136-160` | `useEndingPage.ts:9-49` | passed (ACH-09 known) |

| `AnimatedSign` | `.../Planet/AnimatedSign/index.tsx:3` | `AnimatedSignView.tsx:28-41` | none | passed |

Audit evidence: the `useVideoDialog`/`VideoDialogView`, `usePlanet`/`PlanetView`, `usePlanetLock` and `useEndingPage`/`EndingPageView` tests (EV-24); VV-04 for `AnimatedSign`.

## Manual and visual inventory

| MV/VV | CA | Surface/route | State | Viewport | Doop frame | Candidate | Artifact | Observed result | Reviewer disposition |
| ----- | -- | ------------- | ----- | -------- | ---------- | --------- | -------- | --------------- | -------------------- |
| MV-01 | CA-08, CA-12, CA-20, CA-29 | `/space/[galaxySlug]` | Aurora: abrir, rever | 1280 × 800 | — | working tree | — | passed (EV-28) | not applicable (manual journey) |
| MV-02 | CA-21, CA-28 | `/space/[galaxySlug]` | abrir o planeta seguinte, card aberto | 390 × 844 | — | working tree | apps/web/test-results/galaxy-videos/vv03-mobile-playing.png | passed (EV-20): Kalkulon, PUT open 200, controls 44 px, no horizontal scroll, focus returned, card with "Rever vídeo" | not applicable (manual journey) |
| MV-03 | CA-23, CA-24 | `/lesson/ending` | vídeo, pular, agradecimentos | 1280 × 800 | — | working tree | apps/web/test-results/galaxy-videos/mv03-desktop-thanks.png | passed (EV-21): link, closing video with sound, skip, thanks and progress bar | not applicable (manual journey) |
| VV-01 | CA-27, CA-14 | diálogo de apresentação | reproduzindo | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de apresentação / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv01-desktop-playing, vv01-desktop-first-opening.png | captured and compared | approved adaptation |
| VV-01 | CA-27, CA-19 | diálogo de apresentação | carregando | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de apresentação / carregando / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv01-desktop-loading.png | captured and compared | approved adaptation |
| VV-01 | CA-27, CA-15 | diálogo de apresentação | sem som | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de apresentação / sem som / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv01-desktop-muted.png | captured and compared | approved adaptation |
| VV-01 | CA-27, CA-16 | diálogo de apresentação | movimento reduzido | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de apresentação / movimento reduzido / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv01-desktop-reduced.png | captured and compared | approved adaptation |
| VV-01 | CA-27, CA-18 | diálogo de apresentação | concluído | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de apresentação / vídeo concluído / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv01-desktop-ended.png | captured and compared | approved adaptation |
| VV-01 | CA-27, CA-17 | diálogo de apresentação | falha ao carregar | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de apresentação / falha ao carregar / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv01-desktop-error.png | captured and compared | approved adaptation |
| VV-02 | CA-27 | diálogo de encerramento | reproduzindo | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de encerramento / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv02-desktop-playing.png | captured and compared | match |
| VV-02 | CA-27 | diálogo de encerramento | falha ao carregar | 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de encerramento / falha ao carregar / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv02-desktop-error.png | captured and compared | match |
| VV-02 | CA-24, CA-27 | diálogo de encerramento | carregando, sem som, movimento reduzido | 1280 × 800 | sem frame: `VideoDialog header=plain` | working tree | apps/web/test-results/galaxy-videos/vv02-desktop-{loading,muted,reduced}.png | captured and compared | approved adaptation |
| VV-03 | CA-21 | diálogo de apresentação | reproduzindo e demais estados | 390 × 844 | Mobile / `Espaço / Galáxia / Diálogo de vídeo de apresentação / Mobile` | working tree | apps/web/test-results/galaxy-videos/vv03-mobile-{playing,muted,reduced,loading,error,ended}.png | captured and compared | approved adaptation |
| VV-04 | CA-28 | mapa | planeta aberto | 1280 × 800 | Desktop / `Espaço / Galáxia / planeta aberto / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv04-desktop-opened.png | captured and compared | approved adaptation |
| VV-04 | CA-28 | mapa | planeta aberto | 390 × 844 | Mobile / `Espaço / Galáxia / planeta aberto / Mobile` | working tree | apps/web/test-results/galaxy-videos/vv04-mobile-opened.png | captured and compared | approved adaptation |
| VV-04 | CA-28 | mapa | regressão: mapa | 1280 × 800 | Desktop / `Espaço / Galáxia / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv04-desktop-map.png | captured and compared | approved adaptation |
| VV-04 | CA-28 | mapa | regressão: botão de retorno | 1280 × 800 | Desktop / `… / FAB de retorno / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv04-desktop-fab.png | captured and compared (EV-34) | mismatch, pre-existing (ACH-18) |
| VV-04 | CA-28 | mapa | regressão: mapa | 390 × 844 | Mobile / `Espaço / Galáxia / Mobile` | working tree | apps/web/test-results/galaxy-videos/vv04-mobile-map.png | captured and compared (EV-34) | mismatch, pre-existing (ACH-18); plate approved adaptation |
| VV-04 | CA-28 | mapa | regressão: botão de retorno | 390 × 844 | Mobile / `… / FAB de retorno / Mobile` | working tree | apps/web/test-results/galaxy-videos/vv04-mobile-fab.png | captured and compared (EV-34) | mismatch, pre-existing (ACH-18) |
| VV-04 | CA-28 | mapa | regressão: liberado | 1280 × 800 | Desktop / `… / planeta liberado / Desktop` | working tree | apps/web/test-results/galaxy-videos/vv04-desktop-liberated.png | captured and compared | approved adaptation |
| VV-04 | CA-28 | mapa | regressão: liberado | 390 × 844 | Mobile / `… / planeta liberado / Mobile` | working tree | apps/web/test-results/galaxy-videos/vv04-mobile-liberated.png | captured and compared | approved adaptation |
| VV-04 | CA-28 | mapa | regressão: bloqueado (desktop capture: `vv04-desktop-locked.png`) | 390 × 844 | Mobile / `… / planeta bloqueado / Mobile` | working tree | apps/web/test-results/galaxy-videos/vv04-mobile-locked.png | captured and compared | approved adaptation |

Smoke evidence: EV-20 — `/space/logica-de-programacao`, Google Chrome, local Server and Web with the seed database: opening Trívia (1280 × 800) and Kalkulon (390 × 844) showed the dialog after the lock (~2.9 s), video playing with sound, `PUT …/open` 200, replay with no write. EV-21 — `/lesson/ending` reached by the map link, catalog video played, skip showed the thanks. The local MinIO received only the two provisional keys by a one-off scratch script; Explorer progress was prepared in the local database. These do not replace MV-01 (Aurora).

EV-28 — MV-01, installed Google Chrome, local Server, Web and MinIO, Explorer seed account: `PUT …/open` 200; dialog after the lock with the first-star note; `planet-aurora-presentation.mp4` served 206, unmuted at volume 1, audio decoded, played through its 30 s; "Fechar" returned focus to Aurora; "Rever vídeo" replayed with no write and no note; Escape returned focus; no console error or failed request. The sound was not listened to by a person; the user approved the render.

The planet header of the VV-04 rows with a planet was captured again after ACH-20 (`vv04-{desktop,mobile}-{opened,liberated,locked}-aligned.png`, EV-41). Those captures supersede the header of the earlier ones.

## Sensors and preflight

| Command | State | Evidence |
| ------- | ----- | -------- |
| `check:spec-implementation --plan-only` | Passed | EV-00: 62 paths, 9 tasks, before implementation |
| `@stardust/core test:unit` (4 files of AV-01/AV-02) | Passed | EV-01: 4 suites, 37 tests |
| `@stardust/core check:types`, `check:code`, `check:complexity` | Passed | EV-02: exit 0; 16 lint warnings listed; 3 new non-blocking Halstead warnings (`Planet.create`, `GalaxiesFaker.fakeDto`, `ListGalaxiesUseCase`) |
| `@stardust/core test:mutation --files src/space/use-cases/ListGalaxiesUseCase.ts` | Passed | EV-03: 90.91% (10 killed, 1 survived) |
| `node --test scripts/tests/seed-staging-assets.test.mjs` (T2) | Passed | EV-04: 5/5, temporary fixtures; clip `provisional.mp4` H.264/AAC 1920×1080, 10 s, 98 160 bytes (`ffprobe`) |
| local DB reset (`supabase-db-reset`) + `db:migrate` | Passed | EV-05: `0000`–`0011` applied. Ran without the `minio-init` step (ACH-03) and after restoring one default privilege (ACH-04) |
| `STARDUST_LOCAL_MIGRATION_TEST=1 node --test scripts/tests/catalog-videos-migration.integration.test.mjs` | Passed | EV-06: 1 test, 0 skipped |
| `@stardust/server test:hono -- ListGalaxyPlanetsRoute ListGalaxiesRoute CreatePlanetRoute` | Passed | EV-07: 3 suites, 15 tests; env overridden from root `.env.local` (ACH-06) |
| `@stardust/web test:unit` (VideoDialog, Builder run) | Passed | EV-08: 2 suites, 38 tests; to be rechecked in the integrated run |
| `@stardust/web test:unit` (ending, Builder run) | Passed | EV-09: 4 suites, 21 tests; to be rechecked in the integrated run |
| `@stardust/web test:unit` (planet and lock, Builder run) | Passed | EV-10: 3 suites, 48 tests; to be rechecked in the integrated run |
| `@stardust/web test:integration tests/space/pages/space.page.test.ts tests/lesson/pages/ending.page.test.ts` | Passed | EV-11: 23 tests, 0 skipped (AV-08, AV-10). Earlier attempts: server timeout from a stale `.next-testing` cache; 4 then 1 failures from test timing and fixture image noise, fixed in the tests |
| `check:code`, `check:types` — core, server, web, backoffice | Passed | EV-12: 8 runs, exit 0 |
| `check:complexity` — core, server, web | Passed | EV-13: PASS; non-blocking new warnings (core 3, web 12) |
| `check:architecture`, `check:test-integrity` | Passed | EV-14 |
| `test:unit` core (4 files) and web (VideoDialog, Planet, PlanetLock, Ending, action, page) | Passed | EV-15: core 4 suites/37 tests; web 10 suites/113 tests |
| `node --test scripts/tests/seed-database.test.mjs scripts/tests/seed-staging-assets.test.mjs` | Passed | EV-16: 13/13 |
| `pnpm run check:changed` | Passed with skips | EV-17: exit 2, no `FAIL`; broad related-test selections, changed-lines coverage and server integration skipped (covered by EV-07, EV-11, EV-15; coverage is gated in CI) |
| `check:spec-implementation --require-plan`, before T9 | Stale | EV-18: only the missing Aurora MP4; replaced by EV-29 |
| `storage:seed` (AV-05, second half), before T9 | Stale | blocked without the Aurora MP4; replaced by EV-26 |
| `test:integration` space and ending suites, after the review fixes | Passed | EV-23: 24 tests, 0 skipped (one earlier run: 1 failure in the new scenario, a forced click) |
| web `check:code`, `check:types`, `check:complexity`, `test:unit`; `check:architecture`, `check:test-integrity`, after the fixes | Passed | EV-24: 13 suites, 136 tests |
| `test:integration` mobile failure scenario, after reordering its assertions | Passed | EV-25: 1 test |
| `storage:seed` with the Aurora video | Passed | EV-26: 118 assets uploaded; the three video keys answer 200 `video/mp4` anonymously; the Aurora object matches the file (SHA-256) |
| `buildStagingUploadPlan` on the real assets, fixture environment, `fetch` disabled; `node --test scripts/tests/seed-staging-assets.test.mjs` | Passed | EV-27: 13 items (10 WebP, 3 MP4); 5/5. No staging call |
| `check:spec-implementation --require-plan`, with T9 | Passed | EV-29: 64 paths, 64 rows completed |
| `check:changed`, with T9 | Stale | EV-30: only the Playwright step failed (ACH-17); every other step passed, with the same skips as EV-17; the failed step is replaced by EV-31 |
| `test:integration` space and ending suites, after ACH-17 | Passed | EV-31: 24 tests; the changed scenario also passed in 6 separate runs |
| web `check:code`, `check:types`; `check:test-integrity`, after ACH-17 | Passed | EV-32: lint warnings only |
| web `check:complexity`, after ACH-17 | Passed | EV-35 |
| Late VV-04 captures, installed Google Chrome, Explorer seed account with no planet opened | Passed | EV-34: Mobile map and both return-button states |
| `storage:seed` with one temporary stale object under each video prefix | Passed | EV-33: "Removed 2 stale catalog assets"; both absent afterwards |
| `check:web-quality` (`galaxies`, `galaxy`; mobile and desktop; median of 3), production builds of `9bf2abb3d` (before) and of the working tree (after), local services, PostHog disabled | Passed | EV-36, run on 2026-12-03 after the user asked: 4/4 route and preset pairs pass before and after, with equal accessibility and best-practices scores. After: performance 64/96/56/93, TBT 537/24/889/48 ms; before: 66/96/56/93, 423/21/866/58 ms (galaxies mobile, galaxies desktop, galaxy mobile, galaxy desktop). A first "before" run under heavy machine load was discarded |
| `test:integration tests/space/pages/space.page.test.ts`; web Space `test:unit`, `check:types`, `check:complexity`; `biome` on both files; `check:test-integrity`; browser measurement of art and connector centers, after ACH-20 | Passed | EV-37: 21 journeys (the first scenario failed once in an interrupted earlier run, on the ACH-17 error); 123 unit tests; centers equal on desktop |
| `test:integration` space and ending suites, on the candidate at the start of the conclusion | Failed | EV-38: 25 passed, 1 failed (ACH-21); replaced by EV-40 and EV-47 |
| The failed scenario in 6 separate runs, the Space file in 4 runs, and temporary scenarios holding the page's user reloads (removed; file restored byte for byte) | Passed, not reproduced | EV-39: 6/6 and 4 × 21/21; holding either of the two reloads on mount keeps the map loading |
| `test:integration` space and ending suites, after the journey hardening | Passed | EV-40: 26 tests, 0 skipped |
| Captures and measurement in Google Chrome, local Server, Web, seed database, Explorer account | Passed | EV-41: at 1280, 1024 and 390 px the planet art and trail centers are equal, no horizontal scroll, no console error. The liberated state used Aurora's four stars completed for the capture and removed after it |
| `check:web-quality` of `/lesson/ending` with a temporary config, production builds of `9bf2abb3d` (before) and of the working tree (after), local services, PostHog disabled, account marked as having completed the trail and restored | Passed | EV-42: all limits pass before and after. Mobile before → after: performance 64 → 60, accessibility 96 → 100, best-practices 100 → 96, LCP 6674 → 6656 ms, TBT 507 → 636 ms. Desktop: performance 95 → 95, accessibility 96 → 100, best-practices 100 → 100, LCP 1418 → 1406 ms, TBT 6 → 22 ms. CLS 0. The route answered 200 with the thanks (before) and the closing dialog (after); the after build also proves the production build |
| `check:code`, `check:types` (core, server, web, backoffice); `check:complexity` (core, server, web), after `git fetch origin` | Passed | EV-43: exit 0; `origin/main` still `dca230d98`; non-blocking new warnings (core 3, web 12) |
| `check:changed`, whole working tree | Failed step replaced | EV-44: exit 1. Lint, complexity, types, architecture, test integrity, script tests and unit tests passed (core 5 suites/41, server 7/22, web 11/117); `ListGalaxiesUseCase` mutation score 90.91%; Playwright 127 passed, 1 failed (ACH-22, replaced by EV-45). Skipped: related tests of core and web, server integration, changed-lines coverage |
| `test:integration tests/space/pages/galaxies.page.test.ts` | Passed | EV-45: 22 tests, including the scenario that failed in EV-44 |
| web `test:unit` (VideoDialog, Planet, PlanetLock, Ending, action, page) | Passed | EV-46: 10 suites, 113 tests |
| `test:integration tests/space/pages/space.page.test.ts`; web `check:code`, `check:types`, `check:complexity`; `check:test-integrity`, after the last test edit | Passed | EV-47: 21 journeys, 0 skipped; all exit 0 |
| `check:spec-implementation --require-plan`, final candidate | Passed | EV-48: 64 contracted paths, 64 rows and 9 tasks completed; unrelated changed paths ignored |
| `build:core`, `build:server`, `build:web` in the repository, PostHog token blank, before committing | Passed | EV-49: all three exit 0 |

## Warnings and findings

- ACH-01 — `storage:seed` and the staging asset upload refuse to run without the Aurora MP4 (T9), which affects CA-06, the manual setup and the staging CD, not only CA-29 as DT-08 says. `resolved` on 2026-12-03: the user approved the Motion Studio Aurora intro render; it is versioned re-encoded (H.264/AAC 1920×1080, 30 s, 6 376 268 bytes, SSIM 0.995 against the render).
- ACH-02 — the staging CD step name still says "planet images" although it also uploads videos; the workflow file is outside the Spec path map. `accepted_non_blocking`.
- ACH-03 — `db:test` cannot pull the `quay.io/minio/mc` image (401). Pre-existing environment issue; the bucket already existed locally. `accepted_non_blocking`.
- ACH-04 — `docker/supabase/reset.sh` keeps the global default privilege set by migration `0002`, so the next `db:migrate` refuses on a reused volume. Pre-existing; worked around on the local database only. `accepted_non_blocking`.
- ACH-05 — Spec conflict: the path map gives the ending dialog the title "Encerramento da trilha"; the frame (and CA-27) shows "Encerramento" with subtitle "Vídeo de encerramento da trilha". Implementation follows the frame. `resolved` on 2026-12-03: the user chose "Encerramento"; the path map and revision history of the Spec were corrected, with no code change.
- ACH-06 — ignored `apps/server/.env.testing` points at stale local ports. Overridden by environment variables for the run; file untouched. `accepted_non_blocking`.
- ACH-07 — `CreatePlanetRoute.test.ts`, outside the path map, asserted the exact planet shape and needed the new field (two lines, main task). The path map omits it. `resolved`; path added to the Spec and Plan on 2026-12-03 with the user's approval.
- ACH-08 — `POST /space/planets` answers `presentationVideo: null` while the stored row has the provisional default (DT-04 mapper does not write it; DT-03 says the Server always sends a value). No catalog read is affected. `accepted_non_blocking`, confirmed by the Implementation Reviewer; the DT-03 wording in the Spec still reads otherwise.
- ACH-09 — pre-existing: `Ending/index.tsx` passes an empty `navigationProvider`, so the reload button on the last thank does nothing. Outside the Contract; flagged as a separate task. `accepted_non_blocking`.
- ACH-10 — the Desktop opened plate wrapped the meta line at the 340 px cap, unlike the frame (CA-28). Fixed in `AnimatedSign/AnimatedSignView.tsx` (success tone, 368 px), a path outside the Spec map; to be confirmed by the visual comparison. Path added to the Spec and Plan on 2026-12-03 with the user's approval.
- ACH-11 — Visual Reviewer: the pause control drew an outline icon; the component has two solid bars. Fixed in `VideoDialogView.tsx`; recaptured. Rechecked and closed (`resolved`).
- ACH-12 — Visual Reviewer: Mobile plates are narrower than the full-width cards of the frames, from the pre-existing `w-fit` of `AnimatedSign`; the plates also have no thumbnail (decision of the `galaxy-trail` Spec). Repository components take precedence. `accepted_non_blocking`; the user accepted the narrower Mobile plates without thumbnails on 2026-12-03. It also covers the Desktop locked plate name colour (white in the app, grey in the frame), which looks pre-existing and was not part of that confirmation.
- ACH-13 — Implementation Reviewer: playback starts only on `canplay`, as the Spec prescribes; iOS Safari may defer loading until `play()`, leaving the dialog loading (skip and close work). Not verified: only Chromium and Chrome were exercised. Active risk: check on a real iPhone before release.
- ACH-14 — Implementation Reviewer: "Reproduzir vídeo", "Assistir de novo" and "Tentar novamente" unmount on activation and keyboard focus falls back to the dialog container. `accepted_non_blocking`.
- ACH-15 — Implementation Reviewer: the `aria-label` the Spec prescribes for the opened plate hides its meta text from screen readers. `accepted_non_blocking`.
- ACH-16 — Implementation Reviewer: weak journey assertions (no-write scope, mobile overflow, close from failure, console filter, guest return route). Strengthened in both Playwright suites (EV-23). Rechecked and closed.
- ACH-17 — the first-opening Galaxy journey failed on a page error, "'Page' cannot have a negative time stamp", raised by Next dev around the unchanged server `redirect()` of `/space` (5 of 6 repeats). The scenario now opens `/space/<slug>`, keeping the no-console-error assertion; the other scenarios still enter through `/space`. `resolved` (EV-31). `--repeat-each` is not a valid way to repeat these scenarios: repeats reuse the session cached by token and start with the planet already opened.
- ACH-18 — Visual Reviewer: the map differs from the `Galáxia / Mobile` and both "FAB de retorno" frames: the galaxy control scrolls away instead of staying on screen; star cards and spacing differ; the Mobile return button looks about 42–43 px, under 44 px; the navigation highlight differs. None of these surfaces changed here. Classed as pre-existing from code and file status, with no before-change capture. `accepted_non_blocking`; flagged as a separate task.
- ACH-19 — the web quality sensor required by `documentation/tooling.md` was not run during implementation. `galaxies` and `galaxy` were measured on 2026-12-03 (EV-36) and `/lesson/ending` on 2026-12-04 (EV-42), all passing. The ending route is not listed in `scripts/web-quality.config.json`: it answers 404 for accounts that did not complete the trail, which includes every seed account, so listing it would break the default check. The user decided on 2026-12-04 to leave it out. Its Mobile best-practices drop (100 → 96) is the font-size audit: the dialog's `text-xs` renders at 10.86 px. `resolved`.
- ACH-20 — user report: planet art off the trail axis (18.8 px on Desktop, 2.3 px on Mobile; the box size and offset predate this delivery). Fixed in `Planet/PlanetView.tsx` with a journey in `space.page.test.ts` covering both header variants (EV-37, EV-47). Implementation and Visual Reviewer rechecks `PASS`. `resolved`. Residual: some planet image files have uneven transparent margins (up to 7.6% of the width), and the between-planets connector sits about 1.5 px right of the axis at 390 px (pre-existing).
- ACH-21 — the first-opening Galaxy journey failed once (EV-38): the dialog opened without the first-star note. Only the replay action opens the dialog without it, and the scenario clicks once, so the page already showed the planet as opened: the deduced cause is that the page's reload of the user read the mock swapped just before the click. Not reproduced (EV-39). The three opening scenarios now wait for the page to be idle before the swap and require the open request (EV-40, EV-47). No product defect found; the Implementation Reviewer agrees the helper cannot hide one. `accepted_non_blocking`.
- ACH-22 — outside this delivery: the Galaxies page retry scenario timed out once in `check:changed` (an animation intercepted the click and the button was detached). The page's source is unchanged and the file passed 22/22 on rerun (EV-45). Cause not investigated. `accepted_non_blocking`.
- ACH-23 — under WSL each Lighthouse run left a temporary Chrome profile in the repository root: 48 folders (333 MB) from the 2026-12-03 measurements, removed on 2026-12-04. The 2026-12-04 measurements ran from the scratchpad. Script fix flagged as a separate task. `accepted_non_blocking`.
- ACH-24 — Visual Reviewer, pre-existing: the plate's left edge does not line up with the star cards (about 22 px on Desktop, smaller than before ACH-20), the Mobile "Abrir planeta" button does not span the plate, and the Mobile locked meta line wraps. Not accepted by the user. `accepted_non_blocking`.
- ACH-25 — Crew PR review (P2): the planet mapper does not write `presentationVideo`. Intentional (DT-04): create and update accept no video, so an update keeps the stored value and an insert takes the column default (see ACH-08). No test covers the update route. `accepted_non_blocking`; thread answered and resolved.
- ACH-26 — Crew PR review (P2): `scripts/seed-local-assets.mjs` has no automated test; it had none before and runs on import. The changed behaviour rests on EV-26 and EV-33. `accepted_non_blocking` by the user's choice of no code change; thread answered and resolved.
- ACH-27 — Crew PR review (P3): migration `0011` updates a fixed UUID. It is the id `0007` inserts Aurora with. Residual: a manually removed row would be skipped silently; open Aurora in production after the release. `accepted_non_blocking`; thread answered and resolved.
- ACH-28 — Crew PR review (P3): `scripts/markdown-links.mjs` has no test. Not confirmed: `sync-commands.test.mjs` and `sync-agents.test.mjs` run it (5/5 on 2026-12-04). `resolved` with no change.
- ACH-29 — the Crew PR review ended in `startup_failure`, with no check on the Pull Request: GitHub's default Actions policy blocks `pull_request_target`. The user added an Actions policy for the two affected workflows on 2026-12-04 and the review then ran. `resolved`.
- ACH-30 — Crew PR review (P2) on `75dfe4252`: the new rule on delivery documents changed a global policy without the user's decision recorded here. The decision existed and was missing from this file. `resolved`: recorded in Decisions, Lessons learned and Documentation alignment. No criterion or evidence affected.
- ACH-31 — Crew PR review (P3) on `75dfe4252`: the same rule was written out in four documents, while `rules.md` names `sdd.md` as the only normative source. `resolved`: the text stays in `sdd.md`; the others point to it.
- ACH-32 — Crew PR review (P2) on `b972aa869`: the ACH-30/31 edit narrowed the reopening condition from any blocking finding to a finding that invalidates evidence, with no decision from the user. `resolved`: original condition restored in `documentation/sdd.md`. As that rule requires, this blocking finding reopened the delivery.
- Long planet concepts still wrap in the opened Desktop plate (ACH-10); the frame shows a short sample.
- Since the browser error fixture, every journey fails on an uncaught error or an application `console.error`; the first-opening scenario also keeps its own listener.

## Preventive analysis of findings

| Finding | Cause | Preventive action/document | State |
| ------- | ----- | -------------------------- | ----- |
| ACH-03, ACH-04, ACH-06 | local setup drift | flagged as a separate task; no change here | completed |
| ACH-05 | the Spec contradicted its frame | title corrected in the Spec, with the user's approval | completed |
| ACH-07, ACH-10 | the Spec omitted paths | both paths added to the Spec and Plan, with the user's approval | completed |
| ACH-11 | the shared `Icon` has no filled weight | one-off inline glyph; no change | completed |
| ACH-16 | negative assertions too narrow | tests strengthened; no Rule change | completed |
| ACH-17 | framework dev-mode instrumentation on a redirect | scenario skips the redirect; no Rule change | completed |
| ACH-19 | the Spec and the implementation did not apply the "Qualidade web" row, although the verification contract guide already asked for every applicable Tooling check | `create-spec/verification-contract.md` and `implement-spec` now require going through the table row by row (user approval, 2026-12-03) | completed |
| ACH-20 | no check compared the planet art with the trail axis | alignment journey added; no Rule change | completed |
| ACH-21 | a journey swapped server mocks while the page could still be loading | helper and request assertion in the journey; note added to `web-app-routes-testing-rules.md` section 6.3 (user approval, 2026-12-04) | completed |
| ACH-22 | not investigated | not applicable: outside this delivery | completed |
| ACH-23 | `check:web-quality` leaves profiles in the working directory under WSL | separate task flagged | completed |
| ACH-24 | art box larger than the circles of the frames | not applicable: pre-existing design difference | completed |
| ACH-25, ACH-27 | decisions recorded in the Spec, not visible to the reviewer | not applicable: no change | completed |
| ACH-26 | the local seed script is not importable by a test | not applicable: gap accepted by the user | completed |
| ACH-28 | the review looked for a test named after the module | not applicable: finding not confirmed | completed |
| ACH-29 | a repository setting outside version control | documenting the policy in `documentation/infrastructure.md` proposed to the user | deferred |
| ACH-30 | the policy was written without updating this Evaluation | decision recorded here | completed |
| ACH-31 | the rule was repeated for emphasis | single text in `documentation/sdd.md`, pointers elsewhere | completed |
| ACH-32 | a rule was reworded while moving it | original condition restored; no further change | completed |

## Decisions

- The planet dialog is portaled to `document.body`: the map list creates a stacking context that would keep the shared dialog backdrop under the header.
- CodeGraph MCP is not connected in this session; exploration uses direct reads.
- Spec command corrections (pnpm 11): `db:generate --name …` and `test:hono -- <files>`; the forms written in the Spec fail or select every file.
- 2026-12-03, user: the ending dialog title stays "Encerramento". Treated as a wording correction in revision 1 (CA-27 and the frames already required it), so no revision bump, new Spec Review or invalidated evidence.
- 2026-12-03, user: add `CreatePlanetRoute.test.ts` and `AnimatedSignView.tsx` to the Spec path map. Revision 1 kept; AV-03 also lists the route test, already run in EV-07.
- 2026-12-03, user: use the Motion Studio render `stardust-planet-aurora-opening.mp4` as Aurora's presentation video.
- Videos have no caption tracks (out of scope: video production); WCAG 1.2.2 gap to record in the PR.
- 2026-12-04, user: `/lesson/ending` stays out of `scripts/web-quality.config.json`; its manual measurement is the evidence (ACH-19).
- 2026-12-04: publication not requested; the delivery is concluded locally, with no commit, push or Pull Request.
- 2026-12-04, user: commit and open the Pull Request, with the later follow-up fixes in the same Pull Request, each in its own commit. This replaces the line above.
- 2026-12-04, user: answer the Crew review threads with no code change (ACH-25 to ACH-28).
- 2026-12-04, user: "always include the updated delivery documents in the PR", then asked to reinforce the rule in the repository. Approved as a policy for every published SDD delivery; it replaces the `conclude-spec` line that forbade a commit only to update the ledger.

## Lessons learned

- A negative browser assertion (no write, no overflow) must be able to fail when the violation exists: a document-width check does not see a fixed dialog (ACH-16).
- A journey that changes server mocks to simulate the effect of an action must first let the page's own loads finish, and must assert the action's request: the swapped state alone can satisfy the later assertions (ACH-21). Added to `web-app-routes-testing-rules.md` section 6.3 with the user's approval.
- A delivery that changes a page route measures it before and after, including routes behind account state (ACH-19).
- Delivery documents left uncommitted make `main` record a merged delivery as in progress. Every update of them now goes into the PR (`documentation/sdd.md`, "Conclusão, PR e CI", with the user's approval on 2026-12-04).

## Documentation alignment

- Spec: ending title and path map aligned; the `db:generate -- --name` forms still differ from the working command
- Rules/Architecture/Overview: `architecture.md`, `tooling.md`, `infrastructure.md` and the `galaxy-trail` Spec note updated (T8)
- HTTP: `rest-client/space/planets.rest` and `galaxies.rest` stay current; only response fields changed
- SDD: the delivery documents rule is in `documentation/sdd.md`, with pointers in `AGENTS.md`, `conclude-spec` and `resolve-pr-feedback`; step 5 of the same section no longer records CI results in the Evaluation, which the rest of the file already forbade

## Handoff

- Spec revision and branch/candidate: revision 1, `feat/galaxy-video-presentation`, `6286f971a`, published in https://github.com/JohnPetros/stardust/pull/686. `origin/main` later advanced to `6611eec6a` (documentation and rules only), merged after this closing update: no evidence invalidated
- Criteria verified / unverified: CA-01 to CA-29 passed
- Interrupted or uncommitted paths and their ownership: none; the delivery documents are committed to the Pull Request
- Latest reusable results and stale evidence: EV-00 to EV-17, EV-20 to EV-29, EV-31 to EV-37 and EV-39 to EV-48 reusable; EV-18, EV-30 and EV-38 stale
- Processes/ports started by the task and cleanup: Server dev, Web dev, the measurement server and the StarDust Compose services stopped; build copies with env files deleted; the Explorer account is as found (Aurora opened, no star completed, trail not completed)
- Specific blockers: none
- Outside this delivery, same working tree, each from a later user request: map navigation fixes (`Fab/index.tsx`, `Home/NavLink` index and new test); mobile chat button (`FeedbackDialogView.tsx`, `feedback-dialog.layout.test.ts`); lesson progress `NaN` (`LessonProgress.ts` and new test, core, and the journey `apps/web/tests/lesson/pages/lesson.page.test.ts`); false dev-server warning of the web quality check (`scripts/check-web-quality.mjs` and its test); the two workflow documents of ACH-19; relative links in generated skills, commands and subagents (`scripts/markdown-links.mjs`, `sync-commands.mjs`, `sync-agents.mjs` and their tests); the browser error fixture of the Web journeys (`apps/web/src/app/tests/shared/fixtures/`, its section 6.1.2 of the testing rule and the import of the 14 journey files). The same rule file also has the two ACH-21 bullets of section 6.3, which belong to this delivery. `apps/web/next-env.d.ts` is rewritten by `next dev` and is not to be committed
- Commit order: the browser error fixture goes first (or together), because `space.page.test.ts`, `ending.page.test.ts` and the lesson journey import it. The planet alignment (ACH-20) shares `PlanetView.tsx` and `space.page.test.ts` with the delivery
- Next action: none for this delivery; merge and release are the user's. For the release: iOS Safari unverified (ACH-13), nobody listened to the Aurora audio (EV-28), no captions, nine planets and the ending use the provisional clip, manual production upload (DT-09), open Aurora in production (ACH-27). Open wording: DT-03 (ACH-08) and the `db:generate -- --name` forms in the Spec

## Conclusion

- State: `completed` on 2026-12-04. Published in https://github.com/JohnPetros/stardust/pull/686; the required CI of `7107c712` passed, its review brought no new finding and the review conversations are resolved. The commits after `6286f971a` change only documentation, so no behaviour evidence was invalidated. CI results stay in the Pull Request. Not merged or deployed.
- Limitations: changed-lines coverage and the Core mutation gate run only in CI; the checks of EV-44 that were skipped are not passes

| RP/JN | RF coverage | CA coverage | Evidence | Delivery disposition |
| ----- | ----------- | ----------- | -------- | -------------------- |
| Galaxy RP-10 / JN-08, JN-09 | RF-01 to RF-06 | CA-01 to CA-21, CA-27 to CA-29 | EV-07, EV-15, EV-26, EV-28, EV-40, EV-47 | partially_implemented: the whole behaviour is delivered; only Aurora has its own video, nine planets use the provisional clip |
| Galaxy RP-11 / JN-07 | RF-01, RF-02, RF-05, RF-07 | CA-22 to CA-26 | EV-15, EV-21, EV-40 | partially_implemented: the behaviour is delivered; the closing video is the provisional clip |
| Galaxy RP-05 / JN-09 | RF-04 | CA-12, CA-13, CA-28 | EV-41, EV-47 | implemented (the part selected by this Spec) |
| Galaxy RP-06 / JN-07 | RF-07 | CA-22 to CA-24 | EV-15, EV-40 | implemented (the part selected by this Spec) |
| Galaxy RP-07 | RF-06 | CA-20, CA-21 | EV-23, EV-40 | implemented for the dialog; videos have no caption tracks |
| Story narrative RP-11 | RF-01, RF-02 | CA-06, CA-29 | EV-26, EV-28 | partially_implemented: one of eleven videos; video production is out of scope |
