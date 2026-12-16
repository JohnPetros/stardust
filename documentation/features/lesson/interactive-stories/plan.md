---
title: Histórias interativas com sequência única e tentativa na conta — plan
spec: ./spec.md
spec_revision: 4
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-15
---

# Plan — Histórias interativas com sequência única e tentativa na conta

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes | Parallel with |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Core: sequência, tentativa, erros, portas e casos de uso, com a remoção do modelo antigo | Direct | none | completed | none | none |
| T2 | Store da lição com `sequence`, `attempt` e `userAnswer` | Direct | T1 | completed | none | T4 a T6, T10 |
| T3 | Tokens de tom da história na Web e em `documentation/design.md` | Direct | none | completed | none | T4 a T9, T11 |
| T4 | Persistência da tentativa: model, tipos, mapper, repositório e migration `0012` | builder_server | T1 | completed | none | T2, T3, T7 a T14 |
| T5 | Borda HTTP: schemas, rotas, checagem da trilha, controllers, `.rest` e testes de controller e de rota | builder_server | T1, T4 | completed | none | T2, T3, T7 a T14 |
| T6 | Backoffice implementa os seis métodos novos do port `LessonService` | builder_server | T1 | completed | none | T2, T3, T7 a T14 |
| T7 | Questão de seleção conforme os frames: `ChoiceOption`, alternativa travada e somente leitura | builder_web_questions | T1, T2 | completed | none | T3 a T6, T9 a T11 |
| T8 | Questões `checkbox`, `drag-and-drop`, `drag-and-drop-list` e `open` na store nova, com View e somente leitura | builder_web_questions | T1, T2 | completed | none | T3 a T6, T9 a T11 |
| T9 | Fluxo de dados da Web: serviço REST, actions RPC e `useLessonPage` com fila de escritas | builder_web | T1, T2 | completed | none | T3 a T8 |
| T10 | Blocos da história por tom e destaque: `StoryBlock` e `StoryHighlight` | builder_web | T1, T3 | completed | none | T2, T4 a T8 |
| T11 | Cabeçalho, rodapé e diálogo "Energia esgotada" | builder_web | T1, T2 | completed | RF-14 (Q20): botão de recomeçar no cabeçalho | T3 a T8 |
| T12 | Conversa: `StoryQuestion`, `StoryHistory` e `StudentAnswer` | builder_web | T2, T7, T8, T10 | completed | none | T4 a T6 |
| T13 | Integração da página: composição, rota e remoção das etapas antigas | Direct | T9, T10, T11, T12 | completed | RF-14 (Q20): liga o reinício ao cabeçalho | T4 a T6 |
| T14 | Jornadas Playwright da lição e a rota `lesson` na qualidade web | Direct | T13 | completed | RF-14 (Q20): jornada do botão de recomeçar | T4 a T6 |
| T15 | Revisão 2: ajustes dos reviews (foco, som, contador, título, botão de feedback) | Direct | T13 | completed | Rows criadas na revisão 2 | none |
| T16 | Revisão 4: ícones Lottie do rodapé de feedback (JSON, `AnimationName` e `LOTTIE_PATHS`) | Direct | T11 | completed | RF-15 (Q24); as demais mudanças da revisão 4 são de linhas já mapeadas (T10, T12, T8) | none |

## Progress

### packages/core — lesson (domínio)

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/domain/structures/StorySequence.ts` | Create | T1 | RF-01, CA-01, CA-02, CA-28 | completed | none |
| `packages/core/src/lesson/domain/structures/StorySequenceItem.ts` | Create | T1 | RF-01, CA-01, CA-02, CA-28 | completed | none |
| `packages/core/src/lesson/domain/structures/index.ts` | Modify | T1 | RF-01, RF-11, CA-01, CA-31 | completed | none |
| `packages/core/src/lesson/domain/structures/Quiz.ts` | Remove | T1 | RF-11, CA-31 | completed | none |
| `packages/core/src/lesson/domain/structures/Story.ts` | Remove | T1 | RF-11, CA-31 | completed | none |
| `packages/core/src/lesson/domain/structures/LessonProgress.ts` | Remove | T1 | RF-11, CA-31 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/StorySequence.test.ts` | Create | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/Quiz.test.ts` | Remove | T1 | RF-11, CA-31 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/LessonProgress.test.ts` | Remove | T1 | RF-11, CA-31 | completed | none |
| `packages/core/src/lesson/domain/types/LessonStage.ts` | Remove | T1 | RF-11, CA-31 | completed | none |
| `packages/core/src/lesson/domain/types/index.ts` | Modify | T1 | RF-11, CA-31 | completed | none |
| `packages/core/src/lesson/domain/entities/StoryAttempt.ts` | Create | T1 | RF-02, RF-03, RF-04, RF-06, RF-07, CA-04, CA-07, CA-08, CA-09, CA-10, CA-12, CA-20, CA-27 | completed | none |
| `packages/core/src/lesson/domain/entities/index.ts` | Modify | T1 | RF-02, CA-03 | completed | none |
| `packages/core/src/lesson/domain/entities/dtos/StoryAttemptDto.ts` | Create | T1 | RF-02, RF-07, CA-03, CA-10, CA-12 | completed | none |
| `packages/core/src/lesson/domain/entities/dtos/index.ts` | Modify | T1 | RF-02, CA-03 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/StoryAttemptsFaker.ts` | Create | T1 | RF-02, CA-03, CA-04 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/index.ts` | Modify | T1 | RF-02, CA-03 | completed | none |
| `packages/core/src/lesson/domain/entities/tests/StoryAttempt.test.ts` | Create | T1 | RF-02, RF-03, RF-04, RF-07, CA-04, CA-07, CA-08, CA-09, CA-10, CA-12, CA-27 | completed | none |
| `packages/core/src/lesson/domain/errors/StoryAttemptNotFoundError.ts` | Create | T1 | RF-02, CA-06, CA-12 | completed | none |
| `packages/core/src/lesson/domain/errors/StoryAttemptEnergyDepletedError.ts` | Create | T1 | RF-04, RF-05, CA-09, CA-13 | completed | none |
| `packages/core/src/lesson/domain/errors/StoryAttemptPositionConflictError.ts` | Create | T1 | RF-03, RF-04, CA-07, CA-10 | completed | none |
| `packages/core/src/lesson/domain/errors/StoryAttemptVersionConflictError.ts` | Create | T1 | RF-04, RF-10, CA-13, CA-24 | completed | none |
| `packages/core/src/lesson/domain/errors/StoryAttemptNotFinishedError.ts` | Create | T1 | RF-07, CA-12 | completed | none |
| `packages/core/src/lesson/domain/errors/index.ts` | Modify | T1 | RF-02, RF-03, RF-04, RF-07, CA-06, CA-07, CA-09, CA-12, CA-13 | completed | none |

### packages/core — lesson (portas e casos de uso)

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/interfaces/StoryAttemptsRepository.ts` | Create | T1 | RF-02, CA-03, CA-06, CA-13 | completed | none |
| `packages/core/src/lesson/interfaces/LessonService.ts` | Modify | T1 | RF-02, RF-03, RF-04, RF-05, RF-07, RF-13, CA-35 | completed | none |
| `packages/core/src/lesson/interfaces/index.ts` | Modify | T1 | RF-02, CA-03 | completed | none |
| `packages/core/src/lesson/use-cases/GetStoryAttemptUseCase.ts` | Create | T1 | RF-02, CA-03, CA-04 | completed | none |
| `packages/core/src/lesson/use-cases/AdvanceStoryAttemptUseCase.ts` | Create | T1 | RF-03, CA-07 | completed | none |
| `packages/core/src/lesson/use-cases/RegisterStoryAttemptIncorrectAnswerUseCase.ts` | Create | T1 | RF-04, CA-08, CA-09 | completed | none |
| `packages/core/src/lesson/use-cases/RegisterStoryAttemptApprovedAnswerUseCase.ts` | Create | T1 | RF-04, CA-09, CA-10 | completed | none |
| `packages/core/src/lesson/use-cases/RestartStoryAttemptUseCase.ts` | Create | T1 | RF-05, CA-14 | completed | none |
| `packages/core/src/lesson/use-cases/CompleteStoryAttemptUseCase.ts` | Create | T1 | RF-07, CA-12 | completed | none |
| `packages/core/src/lesson/use-cases/index.ts` | Modify | T1 | RF-02, RF-03, RF-04, RF-05, RF-07, CA-03, CA-07, CA-08, CA-10, CA-12, CA-14 | completed | none |
| `packages/core/src/lesson/use-cases/tests/GetStoryAttemptUseCase.test.ts` | Create | T1 | RF-02, CA-03, CA-04 | completed | none |
| `packages/core/src/lesson/use-cases/tests/AdvanceStoryAttemptUseCase.test.ts` | Create | T1 | RF-03, CA-07 | completed | none |
| `packages/core/src/lesson/use-cases/tests/RegisterStoryAttemptIncorrectAnswerUseCase.test.ts` | Create | T1 | RF-04, CA-08, CA-09 | completed | none |
| `packages/core/src/lesson/use-cases/tests/RegisterStoryAttemptApprovedAnswerUseCase.test.ts` | Create | T1 | RF-04, CA-09, CA-10 | completed | none |
| `packages/core/src/lesson/use-cases/tests/RestartStoryAttemptUseCase.test.ts` | Create | T1 | RF-05, CA-14 | completed | none |
| `packages/core/src/lesson/use-cases/tests/CompleteStoryAttemptUseCase.test.ts` | Create | T1 | RF-07, CA-12 | completed | none |

### packages/validation — lesson

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/modules/lesson/schemas/storyAttemptContinuationSchema.ts` | Create | T5 | RF-03, CA-07 | completed | none |
| `packages/validation/src/modules/lesson/schemas/storyAttemptQuestionPositionSchema.ts` | Create | T5 | RF-04, CA-08 | completed | none |
| `packages/validation/src/modules/lesson/schemas/storyAttemptApprovedAnswerSchema.ts` | Create | T5 | RF-04, CA-10, CA-11 | completed | none |
| `packages/validation/src/modules/lesson/schemas/index.ts` | Modify | T5 | RF-03, RF-04, CA-07, CA-11 | completed | none |

### apps/server — database

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/drizzle/models/lesson/story-attempt-model.ts` | Create | T4 | RF-02, RF-04, CA-03, CA-13 | completed | none |
| `apps/server/src/database/drizzle/models/lesson/index.ts` | Modify | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/types/entities/lesson/DrizzleStoryAttempt.ts` | Create | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/types/entities/lesson/index.ts` | Create | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/types/entities/index.ts` | Modify | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/mappers/lesson/DrizzleStoryAttemptMapper.ts` | Create | T4 | RF-02, CA-03, CA-10 | completed | none |
| `apps/server/src/database/drizzle/mappers/lesson/index.ts` | Modify | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/repositories/lesson/DrizzleStoryAttemptsRepository.ts` | Create | T4 | RF-02, RF-04, CA-03, CA-06, CA-13 | completed | none |
| `apps/server/src/database/drizzle/repositories/lesson/index.ts` | Modify | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/migrations/0012_create_story_attempts.sql` | Generate | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/0012_snapshot.json` | Generate | T4 | RF-02, CA-03 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | T4 | RF-02, CA-03 | completed | none |

### apps/server — borda HTTP

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/app/hono/routers/lesson/StoryAttemptsRouter.ts` | Create | T5 | RF-02, RF-03, RF-04, RF-05, RF-07, CA-03, CA-05, CA-07, CA-08, CA-10, CA-11, CA-12, CA-14 | completed | none |
| `apps/server/src/app/hono/routers/lesson/LessonRouter.ts` | Modify | T5 | RF-02, CA-03 | completed | none |
| `apps/server/src/app/hono/middlewares/SpaceMiddleware.ts` | Modify | T5 | RF-02, CA-05 | completed | none |
| `apps/server/rest-client/lesson/story-attempts.rest` | Create | T5 | RF-02, RF-03, RF-04, RF-05, RF-07, CA-03, CA-07, CA-08, CA-10, CA-12, CA-14 | completed | none |

### apps/server — controllers

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/rest/controllers/space/stars/VerifyStarAccessController.ts` | Create | T5 | RF-02, CA-05 | completed | none |
| `apps/server/src/rest/controllers/space/stars/tests/VerifyStarAccessController.test.ts` | Create | T5 | RF-02, CA-05 | completed | none |
| `apps/server/src/rest/controllers/space/stars/index.ts` | Modify | T5 | RF-02, CA-05 | completed | none |
| `apps/server/src/rest/controllers/lesson/FetchStoryAttemptController.ts` | Create | T5 | RF-02, CA-03, CA-05 | completed | none |
| `apps/server/src/rest/controllers/lesson/AdvanceStoryAttemptController.ts` | Create | T5 | RF-03, CA-07 | completed | none |
| `apps/server/src/rest/controllers/lesson/RegisterStoryAttemptIncorrectAnswerController.ts` | Create | T5 | RF-04, CA-08 | completed | none |
| `apps/server/src/rest/controllers/lesson/RegisterStoryAttemptApprovedAnswerController.ts` | Create | T5 | RF-04, CA-10 | completed | none |
| `apps/server/src/rest/controllers/lesson/RestartStoryAttemptController.ts` | Create | T5 | RF-05, CA-14 | completed | none |
| `apps/server/src/rest/controllers/lesson/CompleteStoryAttemptController.ts` | Create | T5 | RF-07, CA-12 | completed | none |
| `apps/server/src/rest/controllers/lesson/tests/FetchStoryAttemptController.test.ts` | Create | T5 | RF-02, CA-03, CA-05 | completed | none |
| `apps/server/src/rest/controllers/lesson/tests/AdvanceStoryAttemptController.test.ts` | Create | T5 | RF-03, CA-07 | completed | none |
| `apps/server/src/rest/controllers/lesson/tests/RegisterStoryAttemptIncorrectAnswerController.test.ts` | Create | T5 | RF-04, CA-08 | completed | none |
| `apps/server/src/rest/controllers/lesson/tests/RegisterStoryAttemptApprovedAnswerController.test.ts` | Create | T5 | RF-04, CA-10 | completed | none |
| `apps/server/src/rest/controllers/lesson/tests/RestartStoryAttemptController.test.ts` | Create | T5 | RF-05, CA-14 | completed | none |
| `apps/server/src/rest/controllers/lesson/tests/CompleteStoryAttemptController.test.ts` | Create | T5 | RF-07, CA-12 | completed | none |
| `apps/server/src/rest/controllers/lesson/index.ts` | Modify | T5 | RF-02, RF-03, RF-04, RF-05, RF-07, CA-03, CA-07, CA-08, CA-10, CA-12, CA-14 | completed | none |

### apps/server — testes de rota

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/tests/fixtures/LessonFixture.ts` | Create | T5 | RF-02, RF-03, RF-04, RF-05, RF-07, CA-03, CA-04, CA-07, CA-08, CA-10, CA-12, CA-14 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/FetchStoryAttemptRoute.test.ts` | Create | T5 | RF-02, CA-03, CA-04, CA-05 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/AdvanceStoryAttemptRoute.test.ts` | Create | T5 | RF-02, RF-03, CA-06, CA-07 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptIncorrectAnswerRoute.test.ts` | Create | T5 | RF-04, RF-05, CA-08, CA-09, CA-13 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptApprovedAnswerRoute.test.ts` | Create | T5 | RF-04, CA-09, CA-10, CA-11 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RestartStoryAttemptRoute.test.ts` | Create | T5 | RF-05, CA-14 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/CompleteStoryAttemptRoute.test.ts` | Create | T5 | RF-07, CA-12 | completed | none |

### apps/backoffice — REST

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice/src/rest/services/LessonService.ts` | Modify | T6 | RF-13, CA-35 | completed | none |

### apps/web — rota, RPC e REST

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/app/lesson/[starSlug]/page.tsx` | Modify | T13 | RF-02, RF-06, CA-15, CA-26, CA-33 | completed | none |
| `apps/web/src/app/lesson/[starSlug]/tests/page.test.tsx` | Create | T13 | RF-02, RF-06, CA-15, CA-26 | completed | none |
| `apps/web/src/rpc/actions/lesson/FetchLessonStoryAndQuestionsAction.ts` | Modify | T9 | RF-02, RF-10, CA-15, CA-26 | completed | none |
| `apps/web/src/rpc/actions/lesson/tests/FetchLessonStoryAndQuestionsAction.test.ts` | Modify | T9 | RF-10, CA-26 | completed | none |
| `apps/web/src/rpc/actions/space/AccessStarPageAction.ts` | Modify | T9 | RF-06, CA-33 | completed | none |
| `apps/web/src/rpc/actions/space/tests/AccessStarPageAction.test.ts` | Modify | T9 | RF-06, CA-33 | completed | none |
| `apps/web/src/rest/services/LessonService.ts` | Modify | T9 | RF-02, RF-03, RF-04, RF-05, RF-07, CA-16, CA-18, CA-19, CA-21, CA-22 | completed | none |

### apps/web — estado da lição

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/stores/LessonStore/index.ts` | Modify | T2 | RF-04, RF-09, RF-11, CA-15, CA-18, CA-31 | completed | none |
| `apps/web/src/ui/lesson/stores/LessonStore/getCurrentStoryItem.ts` | Create | T2 | RF-04, RF-09, CA-18 | completed | Extraído de `useLessonPage` (revisão do PR #722) |
| `apps/web/src/ui/lesson/stores/LessonStore/types/LessonState.ts` | Modify | T2 | RF-04, RF-09, RF-11, CA-15, CA-18, CA-31 | completed | none |
| `apps/web/src/ui/lesson/stores/LessonStore/types/LessonActions.ts` | Modify | T2 | RF-04, RF-09, RF-11, CA-15, CA-18, CA-31 | completed | none |
| `apps/web/src/ui/lesson/stores/LessonStore/constants/initial-lesson-state.ts` | Modify | T2 | RF-04, RF-09, RF-11, CA-15, CA-18, CA-31 | completed | none |
| `apps/web/src/ui/lesson/stores/zustand/useZustandLessonStore.ts` | Modify | T2 | RF-04, RF-09, RF-11, CA-15, CA-18, CA-31 | completed | none |

### apps/web — página Lesson

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/index.tsx` | Modify | T13 | RF-08, RF-09, CA-15, CA-23, RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonPageView.tsx` | Modify | T13 | RF-05, RF-08, RF-09, CA-15, CA-21, CA-28, CA-29, CA-30, CA-31, RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useLessonPage.ts` | Modify | T9 | RF-03, RF-04, RF-05, RF-07, RF-08, RF-10, CA-16, CA-18, CA-19, CA-21, CA-22, CA-23, CA-24, CA-25, CA-32 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useLessonPage.test.ts` | Create | T9 | RF-03, RF-04, RF-05, RF-07, RF-08, RF-10, CA-16, CA-18, CA-19, CA-21, CA-22, CA-23, CA-24, CA-25, CA-32, RF-14, CA-37 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/LessonPageView.test.tsx` | Create | T13 | RF-05, RF-09, CA-21, CA-29, RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/index.tsx` | Modify | T11 | RF-06, RF-08, CA-15, CA-23, CA-27, RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/LessonHeaderView.tsx` | Create | T11 | RF-06, RF-08, RF-09, CA-15, CA-23, CA-30, RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/useLessonHeader.ts` | Modify | T11 | RF-06, CA-15, CA-27 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/tests/useLessonHeader.test.ts` | Create | T11 | RF-06, CA-15, CA-27 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/tests/LessonHeaderView.test.tsx` | Create | T11 | RF-06, RF-08, CA-15, CA-23, CA-33, RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/EnergyCounter/index.tsx` | Create | T11 | RF-06, CA-15 | completed | extraído do cabeçalho (complexidade) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/EnergyCounter/EnergyCounterView.tsx` | Create | T11 | RF-06, CA-15 | completed | extraído do cabeçalho (complexidade) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/EnergyCounter/tests/EnergyCounterView.test.tsx` | Create | T11 | RF-06, CA-15 | completed | extraído do cabeçalho (complexidade) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/RestartStoryButton/index.tsx` | Create | T11 | RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/RestartStoryButton/RestartStoryButtonView.tsx` | Create | T11 | RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/RestartStoryButton/tests/RestartStoryButtonView.test.tsx` | Create | T11 | RF-14, CA-37 | completed | RF-14 (Q20) |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/index.tsx` | Create | T10 | RF-09, CA-17 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/StoryBlockView.tsx` | Create | T10 | RF-09, CA-17, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/useStoryBlock.ts` | Create | T10 | RF-09, CA-17 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/useStoryBlock.test.ts` | Create | T10 | RF-09, CA-17 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/StoryBlockView.test.tsx` | Create | T10 | RF-09, CA-17 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/index.tsx` | Create | T12 | RF-08, RF-09, CA-15, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StoryHistoryView.tsx` | Create | T12 | RF-08, RF-09, CA-15, CA-20, CA-28, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/useStoryHistory.ts` | Create | T12 | RF-03, RF-08, RF-09, CA-15, CA-16, CA-20, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/useStoryHistory.test.ts` | Create | T12 | RF-03, RF-08, RF-09, CA-15, CA-16, CA-20, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/StoryHistoryView.test.tsx` | Create | T12 | RF-08, CA-15, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/index.tsx` | Create | T12 | RF-08, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/StudentAnswerView.tsx` | Create | T12 | RF-08, CA-20, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/tests/StudentAnswerView.test.tsx` | Create | T12 | RF-08, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/index.tsx` | Create | T10 | RF-09, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/StoryHighlightView.tsx` | Create | T10 | RF-09, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/tests/StoryHighlightView.test.tsx` | Create | T10 | RF-09, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/index.tsx` | Create | T12 | RF-04, RF-09, CA-18, CA-19 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/StoryQuestionView.tsx` | Create | T12 | RF-04, RF-09, CA-18, CA-19, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/useStoryQuestion.ts` | Create | T12 | RF-04, CA-18, CA-19 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/useStoryQuestion.test.ts` | Create | T12 | RF-04, CA-18, CA-19 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/StoryQuestionView.test.tsx` | Create | T12 | RF-04, RF-09, CA-18, CA-19 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/index.tsx` | Create | T11 | RF-03, RF-04, CA-16, CA-18, CA-19 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/StoryFooterView.tsx` | Create | T11 | RF-04, RF-09, CA-16, CA-18, CA-19, CA-22, CA-29, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/useStoryFooter.ts` | Create | T11 | RF-04, CA-18, CA-19, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/useStoryFooter.test.ts` | Create | T11 | RF-04, CA-18, CA-19, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/StoryFooterView.test.tsx` | Create | T11 | RF-04, CA-18, CA-19, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/index.tsx` | Create | T11 | RF-05, CA-21 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/EnergyDepletedDialogView.tsx` | Create | T11 | RF-05, RF-09, CA-21, CA-29, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/tests/EnergyDepletedDialogView.test.tsx` | Create | T11 | RF-05, CA-21, CA-29 | completed | none |

### apps/web — widgets de questão (`QuizStage/`)

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/index.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/useQuizStage.ts` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/AnimatedQuestionContainer/index.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/QuestionStem/index.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/index.tsx` | Modify | T7 | RF-04, RF-08, CA-18, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/SelectionQuestionView.tsx` | Create | T7 | RF-04, RF-08, RF-09, CA-18, CA-20, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/useSelectionQuestion.ts` | Modify | T7 | RF-04, CA-18 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/tests/useSelectionQuestion.test.ts` | Create | T7 | RF-04, CA-18 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/tests/SelectionQuestionView.test.tsx` | Create | T7 | RF-04, RF-08, CA-18, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/index.tsx` | Modify | T7 | RF-04, RF-09, CA-18, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/OptionView.tsx` | Create | T7 | RF-04, RF-09, CA-18, CA-29, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/useOption.ts` | Modify | T7 | RF-04, RF-09, CA-18, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/tests/useOption.test.ts` | Create | T7 | RF-04, CA-18 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/tests/OptionView.test.tsx` | Create | T7 | RF-04, RF-09, CA-18, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/AnimatedLabel/index.tsx` | Remove | T7 | RF-09, CA-18, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/LabelColor.ts` | Remove | T7 | RF-09, CA-18, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/CheckboxQuestionView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/useCheckboxQuestion.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/tests/useCheckboxQuestion.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/tests/CheckboxQuestionView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/CheckboxView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/useCheckbox.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/tests/useCheckbox.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/tests/CheckboxView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/DragAndDropListQuestionView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/useDragAndDropListQuestion.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/tests/useDragAndDropListQuestion.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/tests/DragAndDropListQuestionView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/ItemView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/useItem.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/tests/useItem.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/tests/ItemView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DragAndDropQuestionView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/useDragAndDropQuestion.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/tests/useDragAndDropQuestion.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/tests/DragAndDropQuestionView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/DropZoneSlotView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/useDropZoneSlot.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/tests/useDropZoneSlot.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/tests/DropZoneSlotView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/ItemView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/useItem.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/tests/useItem.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/tests/ItemView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/OpenQuestionView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/useOpenQuestion.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/tests/useOpenQuestion.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/tests/OpenQuestionView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/index.tsx` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/InputView.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/useInput.ts` | Modify | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/tests/useInput.test.ts` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/tests/InputView.test.tsx` | Create | T8 | RF-04, RF-08, CA-19, CA-20 | completed | none |

### apps/web — ajustes da revisão 2

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/rpc/next-safe-action/lessonActions.ts` | Modify | T15 | RF-02, CA-20 | completed | none |
| `apps/web/src/ui/global/hooks/useSecondsCounter.ts` | Modify | T15 | RF-07, CA-32 | completed | none |
| `apps/web/src/ui/global/widgets/components/Dialog/DialogContent.tsx` | Modify | T15 | RF-09, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/useEnergyDepletedDialog.ts` | Create | T15 | RF-05, RF-09, CA-21, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/tests/useEnergyDepletedDialog.test.ts` | Create | T15 | RF-05, CA-21, CA-29 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHeading/index.tsx` | Create | T15 | RF-09, CA-15, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHeading/StoryHeadingView.tsx` | Create | T15 | RF-09, CA-15, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHeading/tests/StoryHeadingView.test.tsx` | Create | T15 | RF-09, CA-15 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/CurrentQuestion/index.tsx` | Create | T15 | RF-04, CA-18 | completed | none |
| `apps/web/src/ui/reporting/widgets/layouts/FeedbackLayout/useFeedbackLayout.ts` | Modify | T15 | RF-09, CA-36 | completed | none |
| `apps/web/src/ui/reporting/widgets/layouts/FeedbackLayout/tests/useFeedbackLayout.test.ts` | Modify | T15 | RF-09, CA-36 | completed | none |

### apps/web — ajustes da revisão 4

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/public/lotties/feedback-success.json` | Create | T16 | RF-15, CA-40 | completed | none |
| `apps/web/public/lotties/feedback-danger.json` | Create | T16 | RF-15, CA-40 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/types/AnimationName.ts` | Modify | T16 | RF-15, CA-40 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/lotties.ts` | Modify | T16 | RF-15, CA-40 | completed | none |

### apps/web — remoção da etapa de história

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/index.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryStageView.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/useStoryStage.ts` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryChunk/index.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryChunk/StoryChunkView.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryChunk/useStoryChunk.ts` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/TextBlockMdx/index.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/TextBlockMdx/TextBlockMdxView.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/TextBlockMdx/useTextBlockMdx.ts` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/Title/index.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/Title/TitleView.tsx` | Remove | T13 | RF-11, CA-31 | completed | none |

### apps/web — tokens e integração

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/styles/global.css` | Modify | T3 | RF-09, CA-17, CA-30 | completed | none |
| `apps/web/tailwind.config.js` | Modify | T3 | RF-09, CA-17, CA-30 | completed | none |
| `apps/web/tests/lesson/pages/lesson.page.test.ts` | Modify | T14 | RF-03, RF-04, RF-05, RF-07, RF-08, RF-09, RF-11, CA-15, CA-16, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-29, CA-30, CA-31, RF-14, CA-37 | completed | RF-14 (Q20) |

### scripts e documentação

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `scripts/web-quality.config.json` | Modify | T14 | RF-12, CA-34 | completed | none |
| `documentation/design.md` | Modify | T3 | RF-09, CA-30 | completed | none |

## Criteria without a contracted path

- None
