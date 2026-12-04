---
title: Vídeos de apresentação dos planetas e de encerramento da trilha na Galáxia — plan
spec: ./spec.md
spec_revision: 1
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-04
---

# Plan — Vídeos de apresentação dos planetas e de encerramento da trilha na Galáxia

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes | Parallel with |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Contrato do Core: vídeo nos DTOs, entidades, fakers e `ListGalaxiesUseCase`, e as pastas `videos/planets` e `videos/galaxies` | Direct | none | completed | none | T2, T4 |
| T2 | Storage: clipe provisório e envio dos vídeos pelo seed local e pelo de staging | builder_server | none | completed | none | T1, T4 a T7, T9 |
| T3 | Catálogo no banco: models, mappers, migrations `0010` e `0011`, seed e testes de rota e de migration | builder_server | T1 | completed | none | T4 a T7, T9 |
| T4 | Widget global `VideoDialog` com os seis estados e as duas variantes de cabeçalho | builder_web | none | completed | none | T1 a T3, T8, T9 |
| T5 | Planeta: diálogo após o cadeado, "Rever vídeo" na placa aberta e retorno do foco | builder_web | T1, T4 | completed | none | T2, T3, T6, T8, T9 |
| T6 | Encerramento: leitura do `closingVideo` e vídeo antes dos agradecimentos | builder_lesson | T1, T4 | completed | none | T2, T3, T5, T8, T9 |
| T7 | Jornadas Playwright da Galáxia e do encerramento com o clipe WebM de teste | Direct | T5, T6 | completed | none | T2, T3 |
| T8 | Documentação alinhada ao estado implementado e nota na Spec da trilha | Direct | T2, T3 | completed | none | T4 a T6 |
| T9 | MP4 final de Aurora, fornecido pelo usuário (DT-08), versionado nos assets do seed | Direct | none | completed | none | T2 a T6 |

## Progress

### packages/core — space

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/space/domain/entities/dtos/PlanetDto.ts` | Modify | T1 | RF-01, CA-01, CA-04 | completed | none |
| `packages/core/src/space/domain/entities/dtos/GalaxyDto.ts` | Modify | T1 | RF-01, CA-04 | completed | none |
| `packages/core/src/space/domain/entities/dtos/GalaxySummaryDto.ts` | Modify | T1 | RF-01, CA-02 | completed | none |
| `packages/core/src/space/domain/entities/Planet.ts` | Modify | T1 | RF-01, CA-04 | completed | none |
| `packages/core/src/space/domain/entities/Galaxy.ts` | Modify | T1 | RF-01, CA-04 | completed | none |
| `packages/core/src/space/domain/entities/fakers/PlanetsFaker.ts` | Modify | T1 | RF-01, CA-04 | completed | none |
| `packages/core/src/space/domain/entities/fakers/GalaxiesFaker.ts` | Modify | T1 | RF-01, CA-02, CA-04 | completed | none |
| `packages/core/src/space/domain/entities/tests/Planet.test.ts` | Modify | T1 | RF-01, CA-04 | completed | none |
| `packages/core/src/space/domain/entities/tests/Galaxy.test.ts` | Modify | T1 | RF-01, CA-04 | completed | none |
| `packages/core/src/space/use-cases/ListGalaxiesUseCase.ts` | Modify | T1 | RF-01, CA-02 | completed | none |
| `packages/core/src/space/use-cases/tests/ListGalaxiesUseCase.test.ts` | Modify | T1 | RF-01, CA-02 | completed | none |

### packages/core — storage

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/storage/types/FileStorageFolderPathValue.ts` | Modify | T1 | RF-02, CA-05 | completed | none |
| `packages/core/src/storage/domain/structures/FileStorageFolderPath.ts` | Modify | T1 | RF-02, CA-05 | completed | none |
| `packages/core/src/storage/domain/structures/tests/FileStorageFolderPath.test.ts` | Modify | T1 | RF-02, CA-05 | completed | none |

### apps/server — database

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/drizzle/models/space/planet-model.ts` | Modify | T3 | RF-01, CA-01, CA-03 | completed | none |
| `apps/server/src/database/drizzle/models/space/galaxy-model.ts` | Modify | T3 | RF-01, CA-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/mappers/space/DrizzlePlanetMapper.ts` | Modify | T3 | RF-01, CA-01, CA-03 | completed | none |
| `apps/server/src/database/drizzle/mappers/space/DrizzleGalaxyMapper.ts` | Modify | T3 | RF-01, CA-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/migrations/0010_add_catalog_videos.sql` | Generate | T3 | RF-01, CA-01, CA-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/migrations/0011_set_aurora_presentation_video.sql` | Create | T3 | RF-01, CA-01 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/0010_snapshot.json` | Generate | T3 | RF-01, CA-01, CA-03 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/0011_snapshot.json` | Generate | T3 | RF-01, CA-01 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | T3 | RF-01, CA-01, CA-03 | completed | none |
| `apps/server/src/database/seeders/data/seed-catalog.json` | Modify | T3 | RF-01, CA-01, CA-02, CA-29 | completed | none |
| `apps/server/src/database/seeders/assets/videos/provisional.mp4` | Create | T2 | RF-02, CA-06, CA-07 | completed | none |
| `apps/server/src/database/seeders/assets/videos/planets/planet-aurora-presentation.mp4` | Create | T9 | RF-01, RF-02, CA-06, CA-07, CA-29 | completed | none |

### apps/server — testes de rota

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/tests/hono/routes/space/galaxies/ListGalaxyPlanetsRoute.test.ts` | Modify | T3 | RF-01, CA-01, CA-03 | completed | none |
| `apps/server/src/tests/hono/routes/space/planets/CreatePlanetRoute.test.ts` | Modify | T3 | RF-01, CA-03 | completed | none |
| `apps/server/src/tests/hono/routes/space/galaxies/ListGalaxiesRoute.test.ts` | Modify | T3 | RF-01, CA-02, CA-03 | completed | none |

### apps/web — RPC e rota

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/rpc/actions/lesson/AccessEndingPageAction.ts` | Modify | T6 | RF-07, CA-22, CA-23, CA-25 | completed | none |
| `apps/web/src/rpc/actions/lesson/tests/AccessEndingPageAction.test.ts` | Create | T6 | RF-07, CA-22, CA-23, CA-25 | completed | none |
| `apps/web/src/rpc/next-safe-action/lessonActions.ts` | Modify | T6 | RF-07, CA-23 | completed | none |
| `apps/web/src/app/lesson/ending/page.tsx` | Modify | T6 | RF-07, CA-22, CA-23 | completed | none |
| `apps/web/src/app/lesson/ending/tests/page.test.tsx` | Create | T6 | RF-07, CA-23 | completed | none |

### apps/web — VideoDialog

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/widgets/components/VideoDialog/index.tsx` | Create | T4 | RF-05, CA-14, CA-15, CA-16 | completed | none |
| `apps/web/src/ui/global/widgets/components/VideoDialog/VideoDialogView.tsx` | Create | T4 | RF-05, RF-06, RF-07, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-25, CA-27 | completed | none |
| `apps/web/src/ui/global/widgets/components/VideoDialog/useVideoDialog.ts` | Create | T4 | RF-05, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19 | completed | none |
| `apps/web/src/ui/global/widgets/components/VideoDialog/tests/useVideoDialog.test.ts` | Create | T4 | RF-05, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19 | completed | none |
| `apps/web/src/ui/global/widgets/components/VideoDialog/tests/VideoDialogView.test.tsx` | Create | T4 | RF-05, RF-06, RF-07, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-25 | completed | none |

### apps/web — planeta

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/index.tsx` | Modify | T5 | RF-03, RF-04, CA-08, CA-12, CA-29 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/usePlanet.ts` | Modify | T5 | RF-03, RF-04, RF-06, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-20 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetView.tsx` | Modify | T5 | RF-03, RF-04, RF-06, CA-08, CA-12, CA-13, CA-20, CA-28 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/AnimatedSign/AnimatedSignView.tsx` | Modify | T5 | RF-04, CA-28 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/tests/usePlanet.test.ts` | Modify | T5 | RF-03, RF-04, RF-06, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-20 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/tests/PlanetView.test.tsx` | Modify | T5 | RF-04, CA-12, CA-13, CA-28 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetLock/index.tsx` | Modify | T5 | RF-03, CA-08, CA-09 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetLock/usePlanetLock.ts` | Modify | T5 | RF-03, CA-08, CA-09 | completed | none |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetLock/tests/usePlanetLock.test.ts` | Modify | T5 | RF-03, CA-08, CA-09 | completed | none |

### apps/web — encerramento

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Ending/index.tsx` | Modify | T6 | RF-07, CA-23 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Ending/useEndingPage.ts` | Modify | T6 | RF-07, CA-24 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Ending/EndingPageView.tsx` | Modify | T6 | RF-07, CA-23, CA-24, CA-25, CA-27 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Ending/tests/useEndingPage.test.ts` | Create | T6 | RF-07, CA-24 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Ending/tests/EndingPageView.test.tsx` | Create | T6 | RF-07, CA-23, CA-24, CA-25 | completed | none |

### apps/web — integração

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/tests/fixtures/videos/test-clip.webm` | Create | T7 | RF-05, RF-07, CA-15, CA-16, CA-23, CA-24 | completed | none |
| `apps/web/tests/space/pages/space.page.test.ts` | Modify | T7 | RF-03, RF-04, RF-05, RF-06, CA-08, CA-09, CA-11, CA-12, CA-15, CA-16, CA-17, CA-20, CA-21 | completed | none |
| `apps/web/tests/lesson/pages/ending.page.test.ts` | Create | T7 | RF-07, CA-23, CA-24, CA-25, CA-26 | completed | none |

### scripts

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `scripts/seed-local-assets.mjs` | Modify | T2 | RF-02, CA-06 | completed | none |
| `scripts/seed-staging-assets.mjs` | Modify | T2 | RF-02, CA-07 | completed | none |
| `scripts/tests/seed-staging-assets.test.mjs` | Modify | T2 | RF-02, CA-07 | completed | none |
| `scripts/tests/catalog-videos-migration.integration.test.mjs` | Create | T3 | RF-01, CA-01, CA-03 | completed | none |

### Documentação

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `documentation/architecture.md` | Modify | T8 | RF-01, RF-02, CA-06, CA-07 | completed | none |
| `documentation/tooling.md` | Modify | T8 | RF-02, CA-06 | completed | none |
| `documentation/infrastructure.md` | Modify | T8 | RF-02 | completed | none |
| `documentation/features/space/galaxy-trail/spec.md` | Modify | T8 | RF-04, CA-12, CA-28 | completed | none |

## Criteria without a contracted path

- None
