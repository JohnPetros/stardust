---
title: Lotties narrativos em destaque e no histórico da história — plan
spec: ./spec.md
spec_revision: 2
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-19
---

# Plan — Lotties narrativos em destaque e no histórico da história

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes | Parallel with |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Contrato do Core: bloco `lottie`, regra de destaque, faker e pasta `lotties/story` | Direct | none | completed | none | T3, T4 |
| T2 | Fronteira do Server: schemas de validação do bloco `lottie` e testes da rota de gravação | builder_server | T1 | completed | none | T4 a T8 |
| T3 | Conteúdo: Lottie provisório, catálogo do seed e envio para os storages local e de staging | builder_server | none | completed | none | T1, T4 a T6 |
| T4 | Animação global na Web: `fill`, último quadro, `onLoad` e JSON sem `layers` | builder_web | none | completed | none | T1 a T3, T6, T8 |
| T5 | Página da lição: `StoryLottie`, destaque, histórico e remoção de `isHighlighted` | builder_web | T1, T4 | completed | none | T2, T3, T6, T8 |
| T6 | Backoffice: blocos `lottie` preservados, com card somente leitura e prévia | builder_backoffice | T1 | completed | none | T2 a T5, T7, T8 |
| T7 | Jornadas Playwright da lição com Lottie e capturas dos frames | Direct | T3, T5 | completed | none | T2, T6 |
| T8 | Documentação alinhada: storage, seed, ordem de publicação e botão de contorno | Direct | T3 | completed | none | T2, T4 a T6 |

## Progress

### packages/core — global

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/global/domain/types/TextBlockType.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/global/domain/entities/dtos/TextBlockLottieDto.ts` | Create | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/global/domain/entities/dtos/TextBlockDto.ts` | Modify | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/global/domain/entities/dtos/index.ts` | Modify | T1 | RF-01, CA-01 | completed | none |

### packages/core — lesson

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/domain/structures/TextBlockLottie.ts` | Create | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/TextBlock.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/StorySequence.ts` | Modify | T1 | RF-02, RF-05, CA-05, CA-06, CA-07, CA-08, CA-15 | completed | none |
| `packages/core/src/lesson/domain/structures/StorySequenceItem.ts` | Modify | T1 | RF-02, CA-05 | completed | none |
| `packages/core/src/lesson/domain/structures/index.ts` | Modify | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/lesson/domain/structures/dtos/TextBlockDto.ts` | Modify | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/TextBlocksFaker.ts` | Modify | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/TextBlockLottie.test.ts` | Create | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/TextBlock.test.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/StorySequence.test.ts` | Modify | T1 | RF-02, RF-05, CA-05, CA-06, CA-07, CA-08, CA-15 | completed | none |

### packages/core — storage

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/storage/types/FileStorageFolderPathValue.ts` | Modify | T1 | RF-04, RF-09, CA-10, CA-25 | completed | none |
| `packages/core/src/storage/domain/structures/FileStorageFolderPath.ts` | Modify | T1 | RF-04, RF-09, CA-10, CA-25 | completed | none |
| `packages/core/src/storage/domain/structures/tests/FileStorageFolderPath.test.ts` | Modify | T1 | RF-04, RF-09, CA-10, CA-25 | completed | none |

### packages/validation — lesson

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/modules/lesson/schemas/textBlockLottieSchema.ts` | Create | T2 | RF-01, CA-03, CA-04 | completed | none |
| `packages/validation/src/modules/lesson/schemas/textBlockSchema.ts` | Modify | T2 | RF-01, CA-03, CA-04 | completed | none |
| `packages/validation/src/modules/lesson/schemas/index.ts` | Modify | T2 | RF-01, CA-03 | completed | none |

### packages/studio — conteúdo

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/studio/public/projects/story/provisional-hangar/lottie.json` | Create | T3 | RF-09, CA-25, CA-26, CA-28 | completed | none |

### apps/server

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/seeders/data/seed-catalog.json` | Modify | T3 | RF-09, CA-25, CA-26 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts` | Modify | T2 | RF-01, CA-03, CA-04 | completed | none |

### apps/web — estilos

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/styles/global.css` | Modify | T5 | RF-11, CA-30 | completed | none |

### apps/web — animação global

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/widgets/components/Animation/types/AnimationProps.ts` | Modify | T4 | RF-04, RF-06, RF-07, CA-10, CA-17, CA-19 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/index.tsx` | Modify | T4 | RF-04, RF-06, RF-07, CA-10, CA-17, CA-19 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/LottieAnimationView.tsx` | Modify | T4 | RF-04, RF-06, CA-10, CA-17, CA-28 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/useLottieAnimation.ts` | Modify | T4 | RF-04, RF-06, RF-07, CA-10, CA-12, CA-17, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/tests/LottieAnimationView.test.tsx` | Modify | T4 | RF-04, RF-06, CA-10, CA-17 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/tests/useLottieAnimation.test.ts` | Modify | T4 | RF-04, RF-06, RF-07, CA-10, CA-17, CA-19, CA-20 | completed | none |

### apps/web — página Lesson

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useLessonPage.ts` | Modify | T5 | RF-03, RF-04, CA-09, CA-14, CA-15, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonPageView.tsx` | Modify | T5 | RF-03, CA-09, CA-28, CA-29, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useLessonPage.test.ts` | Modify | T5 | RF-03, RF-04, CA-09, CA-14, CA-15, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/LessonPageView.test.tsx` | Modify | T5 | RF-03, CA-09, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/index.tsx` | Create | T5 | RF-04, RF-06, CA-10, CA-16, CA-17, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/StoryLottieView.tsx` | Create | T5 | RF-03, RF-06, RF-07, CA-12, CA-16, CA-18, CA-19, CA-22, CA-28, CA-29, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/useStoryLottie.ts` | Create | T5 | RF-06, RF-07, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/tests/StoryLottieView.test.tsx` | Create | T5 | RF-06, RF-07, CA-16, CA-18, CA-19, CA-22 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/tests/useStoryLottie.test.ts` | Create | T5 | RF-06, RF-07, CA-17, CA-19, CA-20, CA-22 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useStoryViewTransition.ts` | Create | T5 | RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useStoryViewTransition.test.ts` | Create | T5 | RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/index.tsx` | Modify | T5 | RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/useStoryHighlight.ts` | Create | T5 | RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/tests/useStoryHighlight.test.ts` | Create | T5 | RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/StoryHighlightView.tsx` | Modify | T5 | RF-03, RF-04, CA-09, CA-10, CA-14, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/tests/StoryHighlightView.test.tsx` | Modify | T5 | RF-03, CA-09, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/useStoryHistory.ts` | Modify | T5 | RF-03, RF-05, CA-09, CA-12, CA-13, CA-14, CA-15 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StoryHistoryView.tsx` | Modify | T5 | RF-05, CA-12, CA-21, CA-28, RF-11, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/useStoryHistory.test.ts` | Modify | T5 | RF-03, RF-05, CA-09, CA-12, CA-15 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/StoryHistoryView.test.tsx` | Modify | T5 | RF-05, CA-12 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/index.tsx` | Modify | T5 | RF-03, CA-09 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/StoryBlockView.tsx` | Modify | T5 | RF-03, CA-09 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/StoryBlockView.test.tsx` | Modify | T5 | RF-03, CA-09 | completed | none |

### apps/web — integração

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/tests/lesson/pages/lesson.page.test.ts` | Modify | T7 | RF-03, RF-04, RF-05, RF-06, RF-07, CA-09, CA-10, CA-11, CA-12, CA-13, CA-17, CA-19, CA-20, CA-21, CA-22, CA-28, CA-29, RF-11, CA-30 | completed | none |

### apps/backoffice

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/useMdx.ts` | Modify | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/tests/useMdx.test.ts` | Create | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/types.ts` | Modify | T6 | RF-08, CA-23, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/useLessonStoryPage.ts` | Modify | T6 | RF-08, CA-23, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/tests/useLessonStoryPage.test.ts` | Modify | T6 | RF-08, CA-23, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlocksView.tsx` | Modify | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/useTextBlockCard.ts` | Modify | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/useTextBlockCard.test.ts` | Create | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/TextBlockCardView.tsx` | Modify | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/TextBlockCardView.test.tsx` | Create | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockTypeBadge/BlockTypeBadgeView.tsx` | Modify | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockLottieDetails/index.tsx` | Create | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockLottieDetails/BlockLottieDetailsView.tsx` | Create | T6 | RF-08, CA-24 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockLottieDetails/tests/BlockLottieDetailsView.test.tsx` | Create | T6 | RF-08, CA-24 | completed | none |

### scripts e documentação

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `scripts/seed-local-assets.mjs` | Modify | T3 | RF-09, CA-25 | completed | none |
| `scripts/seed-staging-assets.mjs` | Modify | T3 | RF-09, CA-26 | completed | none |
| `scripts/tests/seed-staging-assets.test.mjs` | Modify | T3 | RF-09, CA-26 | completed | none |
| `documentation/tooling.md` | Modify | T8 | RF-09, CA-25, CA-26 | completed | none |
| `documentation/infrastructure.md` | Modify | T8 | RF-09, CA-26 | completed | none |
| `documentation/architecture.md` | Modify | T8 | RF-09, CA-26 | completed | none |
| `documentation/design.md` | Modify | T8 | RF-07, CA-19, CA-28 | completed | none |

## Criteria without a contracted path

- `CA-27` — é a medição de qualidade da rota `lesson` (AV-08) com a configuração que já existe em `scripts/web-quality.config.json`; nenhum path é contratado para ela
