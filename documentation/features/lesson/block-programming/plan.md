---
title: Questões e exemplos de programação em blocos na história — plan
spec: ./spec.md
spec_revision: 7
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-22
---

# Plan — Questões e exemplos de programação em blocos na história

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes | Parallel with |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Contrato do Core: DTOs, catálogo, montagem, programa, atividade, cena, exemplo, questões, rascunho, interfaces e caso de uso | builder_core | none | completed | Delegada: preserva o contexto da task principal; roda antes das lanes paralelas | T6 |
| T2 | Dependência `blockly` 13 na Web e lockfile | Direct | none | completed | none | T4 a T8 |
| T3 | Interpretador Delégua com entradas definidas e limite de passos | builder_server | T1 | completed | Reatribuída de Direct para preservar o contexto da task principal | T4 a T11 |
| T4 | Server: rascunho de montagem (schemas, migration, persistência, rota) e resposta aprovada `{ assembly }` | builder_server | T1 | completed | none | T2, T3, T7 a T12 |
| T5 | Server: fronteira de conteúdo dos exemplos e das questões de blocos | builder_server | T1, T4 | completed | none | T2, T3, T7 a T13 |
| T6 | Conteúdo: Lottie provisório, catálogo do seed e envio de assets local e de staging | builder_server | none | completed | none | T1 a T3, T7 a T11 |
| T7 | Studio: preserva os conteúdos de blocos, com resumos somente leitura | builder_backoffice | T1 | completed | none | T2 a T6, T8 a T13 |
| T8 | Web: service e action do rascunho e trechos de Lottie na animação global | builder_web | T1 | completed | none | T2 a T7, T13 |
| T9 | Web: editor de blocos (`BlockWorkspace`, `BlocklyCanvas`, Saída no `Console`) | builder_web | T1, T2 | completed | none | T3 a T7, T13 |
| T10 | Web: questão de blocos (`BlockQuestion` e `BlockSceneCard`) | builder_web | T8, T9 | completed | none | T3 a T7, T13 |
| T11 | Web: integração na página da lição (questão atual, exemplos, histórico e rodapé) | builder_web | T9, T10 | completed | none | T3 a T7, T13 |
| T12 | Jornadas Playwright da programação em blocos e capturas dos frames | builder_web | T3, T6, T11 | completed | Reatribuída de Direct: o Builder da Web conhece a UI e corrige o que as jornadas expuserem | T4, T5, T7 |
| T13 | Documentação alinhada: arquitetura, infraestrutura e tooling | Direct | T2, T4, T6 | completed | none | T5, T7 a T11 |

## Progress

### packages/core — global

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/global/domain/types/TextBlockType.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/global/domain/types/LspRunOptions.ts` | Create | T1 | RF-06, RF-15, CA-19, CA-21, CA-46 | completed | none |
| `packages/core/src/global/domain/types/index.ts` | Modify | T1 | RF-06, RF-15, CA-19, CA-21, CA-46 | completed | none |
| `packages/core/src/global/domain/entities/dtos/BlockAssemblyDto.ts` | Create | T1 | RF-01, RF-02, RF-03, CA-01, CA-07, CA-10 | completed | none |
| `packages/core/src/global/domain/entities/dtos/TextBlockBlocksDto.ts` | Create | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/global/domain/entities/dtos/TextBlockDto.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/global/domain/entities/dtos/index.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/global/interfaces/provision/LspProvider.ts` | Modify | T1 | RF-06, RF-15, CA-19, CA-21, CA-46 | completed | none |

### packages/core — lesson domain

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/domain/types/BlockType.ts` | Create | T1 | RF-03, CA-07, CA-08 | completed | none |
| `packages/core/src/lesson/domain/types/QuestionType.ts` | Modify | T1 | RF-02, CA-04 | completed | none |
| `packages/core/src/lesson/domain/types/index.ts` | Modify | T1 | RF-02, RF-03, CA-04, CA-07 | completed | none |
| `packages/core/src/lesson/domain/structures/BlockCatalog.ts` | Create | T1 | RF-03, RF-06, RF-08, CA-07, CA-08, CA-21 | completed | ACH-01 |
| `packages/core/src/lesson/domain/structures/BlockAssembly.ts` | Create | T1 | RF-03, CA-10, CA-11 | completed | none |
| `packages/core/src/lesson/domain/structures/BlockProgram.ts` | Create | T1 | RF-03, RF-05, RF-06, CA-07, CA-09, CA-17, CA-20 | completed | none |
| `packages/core/src/lesson/domain/structures/BlockActivity.ts` | Create | T1 | RF-04, CA-12, CA-14 | completed | none |
| `packages/core/src/lesson/domain/structures/BlockScene.ts` | Create | T1 | RF-13, CA-41 | completed | none |
| `packages/core/src/lesson/domain/structures/TextBlockBlocks.ts` | Create | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/TextBlock.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/index.ts` | Modify | T1 | RF-01, RF-02, RF-03, CA-01, CA-04, CA-07 | completed | none |
| `packages/core/src/lesson/domain/structures/dtos/BlockActivityDto.ts` | Create | T1 | RF-02, RF-04, CA-05, CA-12 | completed | none |
| `packages/core/src/lesson/domain/structures/dtos/BlockSceneDto.ts` | Create | T1 | RF-02, RF-13, CA-05, CA-41 | completed | none |
| `packages/core/src/lesson/domain/structures/dtos/TextBlockDto.ts` | Modify | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/lesson/domain/structures/dtos/index.ts` | Modify | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/BlockAssembly.test.ts` | Create | T1 | RF-03, CA-10, CA-11 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/BlockProgram.test.ts` | Create | T1 | RF-03, CA-07, CA-09 | completed | ACH-01 |
| `packages/core/src/lesson/domain/structures/tests/BlockActivity.test.ts` | Create | T1 | RF-04, CA-12 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/BlockScene.test.ts` | Create | T1 | RF-13, CA-41 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/TextBlockBlocks.test.ts` | Create | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/structures/tests/TextBlock.test.ts` | Modify | T1 | RF-01, CA-01, CA-02 | completed | none |
| `packages/core/src/lesson/domain/entities/BlockAssemblyQuestion.ts` | Create | T1 | RF-02, RF-07, CA-04, CA-05, CA-22, CA-23 | completed | none |
| `packages/core/src/lesson/domain/entities/BlockExecutionQuestion.ts` | Create | T1 | RF-02, RF-06, RF-07, RF-08, CA-04, CA-05, CA-21, CA-24 | completed | none |
| `packages/core/src/lesson/domain/entities/StoryAttempt.ts` | Modify | T1 | RF-11, RF-12, CA-33, CA-36, CA-40 | completed | none |
| `packages/core/src/lesson/domain/entities/index.ts` | Modify | T1 | RF-02, CA-04 | completed | none |
| `packages/core/src/lesson/domain/entities/dtos/BlockAssemblyQuestionDto.ts` | Create | T1 | RF-02, RF-07, RF-12, CA-04, CA-22, CA-23 | completed | none |
| `packages/core/src/lesson/domain/entities/dtos/BlockExecutionQuestionDto.ts` | Create | T1 | RF-02, RF-06, RF-07, RF-08, CA-04, CA-21, CA-24 | completed | none |
| `packages/core/src/lesson/domain/entities/dtos/QuestionDto.ts` | Modify | T1 | RF-02, CA-04, CA-06 | completed | none |
| `packages/core/src/lesson/domain/entities/dtos/StoryAttemptDto.ts` | Modify | T1 | RF-11, RF-12, CA-34, CA-40 | completed | none |
| `packages/core/src/lesson/domain/entities/dtos/index.ts` | Modify | T1 | RF-02, RF-11, CA-04, CA-34 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/BlockAssembliesFaker.ts` | Create | T1 | RF-01, RF-02, CA-01, CA-04 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/BlockAssemblyQuestionsFaker.ts` | Create | T1 | RF-02, RF-07, CA-04, CA-22, CA-23 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/BlockExecutionQuestionsFaker.ts` | Create | T1 | RF-02, RF-07, CA-04, CA-24 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/TextBlocksFaker.ts` | Modify | T1 | RF-01, CA-01 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/StoryAttemptsFaker.ts` | Modify | T1 | RF-11, CA-34 | completed | none |
| `packages/core/src/lesson/domain/entities/fakers/index.ts` | Modify | T1 | RF-01, RF-02, RF-11, CA-01, CA-04, CA-34 | completed | none |
| `packages/core/src/lesson/domain/entities/tests/BlockAssemblyQuestion.test.ts` | Create | T1 | RF-02, RF-07, CA-04, CA-05, CA-22, CA-23 | completed | none |
| `packages/core/src/lesson/domain/entities/tests/BlockExecutionQuestion.test.ts` | Create | T1 | RF-02, RF-06, RF-07, RF-08, CA-04, CA-05, CA-21, CA-24 | completed | none |
| `packages/core/src/lesson/domain/entities/tests/StoryAttempt.test.ts` | Modify | T1 | RF-11, RF-12, CA-33, CA-36, CA-40 | completed | none |
| `packages/core/src/lesson/domain/factories/QuestionFactory.ts` | Modify | T1 | RF-02, CA-04, CA-06 | completed | none |

### packages/core — lesson interfaces e casos de uso

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/interfaces/StoryAttemptsRepository.ts` | Modify | T1 | RF-11, CA-36, CA-39 | completed | none |
| `packages/core/src/lesson/interfaces/LessonService.ts` | Modify | T1 | RF-11, CA-33 | completed | none |
| `packages/core/src/lesson/use-cases/SaveStoryAttemptBlockDraftUseCase.ts` | Create | T1 | RF-11, CA-36 | completed | none |
| `packages/core/src/lesson/use-cases/index.ts` | Modify | T1 | RF-11, CA-36 | completed | none |
| `packages/core/src/lesson/use-cases/tests/SaveStoryAttemptBlockDraftUseCase.test.ts` | Create | T1 | RF-11, CA-36 | completed | none |
| `packages/core/src/lesson/use-cases/tests/RegisterStoryAttemptApprovedAnswerUseCase.test.ts` | Modify | T1 | RF-12, CA-40 | completed | none |

### packages/lsp

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/lsp/src/DeleguaProvedorLsp.ts` | Modify | T3 | RF-03, RF-06, RF-15, CA-08, CA-19, CA-20, CA-21, CA-46 | completed | none |
| `packages/lsp/src/DeleguaInterpretador.ts` | Modify | T3 | RF-06, RF-15, CA-19, CA-21, CA-46 | completed | none |
| `packages/lsp/src/DeleguaProvedorLsp.test.ts` | Create | T3 | RF-03, RF-06, RF-15, CA-08, CA-19, CA-20, CA-21, CA-46 | completed | none |

### packages/validation — lesson

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/modules/lesson/schemas/blockAssemblySchema.ts` | Create | T4 | RF-11, RF-12, CA-36, CA-40 | completed | none |
| `packages/validation/src/modules/lesson/schemas/textBlockBlocksSchema.ts` | Create | T5 | RF-01, CA-02, CA-03 | completed | none |
| `packages/validation/src/modules/lesson/schemas/storyAttemptBlockDraftSchema.ts` | Create | T4 | RF-11, CA-36 | completed | none |
| `packages/validation/src/modules/lesson/schemas/textBlockSchema.ts` | Modify | T5 | RF-01, CA-02, CA-03 | completed | none |
| `packages/validation/src/modules/lesson/schemas/storyAttemptApprovedAnswerSchema.ts` | Modify | T4 | RF-12, CA-40 | completed | none |
| `packages/validation/src/modules/lesson/schemas/index.ts` | Modify | T4 | RF-01, RF-11, RF-12, CA-03, CA-36, CA-40 | completed | none |

### apps/server

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/drizzle/models/lesson/story-attempt-model.ts` | Modify | T4 | RF-11, CA-34, CA-36, CA-39 | completed | none |
| `apps/server/src/database/drizzle/migrations/0013_add_story_attempt_block_drafts.sql` | Generate | T4 | RF-11, CA-34, CA-36, CA-39 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/0013_snapshot.json` | Generate | T4 | RF-11, CA-34, CA-36, CA-39 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | T4 | RF-11, CA-34, CA-36, CA-39 | completed | none |
| `apps/server/src/database/drizzle/mappers/lesson/DrizzleStoryAttemptMapper.ts` | Modify | T4 | RF-11, CA-34 | completed | none |
| `apps/server/src/database/drizzle/repositories/lesson/DrizzleStoryAttemptsRepository.ts` | Modify | T4 | RF-11, CA-36, CA-37, CA-39 | completed | none |
| `apps/server/src/database/drizzle/mappers/lesson/DrizzleQuestionMapper.ts` | Modify | T5 | RF-02, CA-04, CA-06 | completed | none |
| `apps/server/src/rest/controllers/lesson/SaveStoryAttemptBlockDraftController.ts` | Create | T4 | RF-11, CA-36 | completed | none |
| `apps/server/src/rest/controllers/lesson/index.ts` | Modify | T4 | RF-11, CA-36 | completed | none |
| `apps/server/src/rest/controllers/lesson/tests/SaveStoryAttemptBlockDraftController.test.ts` | Create | T4 | RF-11, CA-36 | completed | none |
| `apps/server/src/app/hono/routers/lesson/StoryAttemptsRouter.ts` | Modify | T4 | RF-11, CA-36 | completed | none |
| `apps/server/rest-client/lesson/story-attempts.rest` | Modify | T4 | RF-11, CA-36 | completed | none |
| `apps/server/src/database/seeders/data/seed-catalog.json` | Modify | T6 | RF-17, CA-49 | completed | none |
| `apps/server/src/tests/fixtures/LessonFixture.ts` | Modify | T4 | RF-11, CA-34, CA-37, CA-38 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/SaveStoryAttemptBlockDraftRoute.test.ts` | Create | T4 | RF-11, CA-36, CA-37, CA-39 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/FetchStoryAttemptRoute.test.ts` | Modify | T4 | RF-11, CA-34 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RestartStoryAttemptRoute.test.ts` | Modify | T4 | RF-11, CA-38 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/CompleteStoryAttemptRoute.test.ts` | Modify | T4 | RF-11, CA-38 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptApprovedAnswerRoute.test.ts` | Modify | T4 | RF-12, CA-40 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts` | Modify | T5 | RF-01, CA-03 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/questions/UpdateQuestionsByStarRoute.test.ts` | Modify | T5 | RF-02, CA-04, CA-06 | completed | none |
| `apps/server/src/tests/hono/routes/lesson/questions/FetchQuestionsByStarRoute.test.ts` | Modify | T5 | RF-02, CA-04, CA-06 | completed | none |

### packages/studio — conteúdo

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/studio/public/projects/story/provisional-ship-panel/lottie.json` | Create | T6 | RF-13, RF-17, CA-41, CA-49 | completed | none |

### apps/web — dependência e serviço

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/package.json` | Modify | T2 | RF-04, RF-18, CA-13, CA-15, CA-51 | completed | none |
| `pnpm-lock.yaml` | Generate | T2 | RF-04, RF-18, CA-13, CA-15, CA-51 | completed | none |
| `apps/web/src/rest/services/LessonService.ts` | Modify | T8 | RF-11, CA-33, CA-35 | completed | none |
| `apps/web/src/ui/lesson/hooks/useSaveStoryAttemptBlockDraftAction.ts` | Create | T8 | RF-11, CA-33, CA-35 | completed | none |

### apps/web — animação global

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/widgets/components/Animation/types/AnimationRef.ts` | Modify | T8 | RF-13, CA-41, CA-42 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/useLottieAnimation.ts` | Modify | T8 | RF-13, CA-41, CA-42 | completed | none |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/tests/useLottieAnimation.test.ts` | Modify | T8 | RF-13, CA-41, CA-42 | completed | none |

### apps/web — editor de blocos

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/index.tsx` | Create | T9 | RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-14, CA-17, CA-25, CA-26, CA-27, CA-30, CA-32, CA-45, CA-52 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlockWorkspaceView.tsx` | Create | T9 | RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11, RF-13, RF-14, CA-17, CA-22, CA-23, CA-25, CA-26, CA-27, CA-29, CA-30, CA-31, CA-32, CA-35, CA-43, CA-45, CA-52 | completed | none |
| `apps/web/src/ui/global/widgets/components/Console/ConsoleView.tsx` | Modify | T9 | RF-06, CA-18, CA-52 | completed | revisão 5 |
| `apps/web/src/ui/global/widgets/components/Console/index.tsx` | Modify | T9 | RF-06, CA-18, CA-20 | completed | revisão 7 |
| `apps/web/src/ui/global/widgets/components/Console/AnimatedPanel/AnimatedPanelView.tsx` | Modify | T9 | RF-06, CA-18, CA-20 | completed | revisão 7 |
| `apps/web/src/ui/global/widgets/components/Console/tests/ConsoleView.test.tsx` | Modify | T9 | RF-06, CA-18, CA-20 | completed | revisão 7 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/useBlockWorkspace.ts` | Create | T9 | RF-05, RF-07, RF-08, RF-09, RF-10, RF-11, RF-12, RF-13, CA-17, CA-22, CA-23, CA-26, CA-27, CA-29, CA-31, CA-32, CA-35, CA-43 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/tests/BlockWorkspaceView.test.tsx` | Create | T9 | RF-05, RF-09, RF-14, CA-17, CA-30, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/tests/useBlockWorkspace.test.ts` | Create | T9 | RF-05, RF-08, RF-10, CA-17, CA-27, CA-32 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/index.tsx` | Create | T9 | RF-04, RF-18, CA-13, CA-15, CA-51 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/BlocklyCanvasView.tsx` | Create | T9 | RF-04, RF-18, CA-13, CA-15, CA-51 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/useBlocklyCanvas.ts` | Create | T9 | RF-04, RF-06, RF-08, RF-09, CA-13, CA-14, CA-15, CA-16, CA-20, CA-26, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/blockShapes.ts` | Create | T9 | RF-04, CA-13, CA-15, CA-16 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/blockToolbox.ts` | Create | T9 | RF-04, CA-13, CA-14 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/blockTheme.ts` | Create | T9 | RF-04, CA-13, CA-16, CA-52 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/assemblyMapper.ts` | Create | T9 | RF-04, RF-09, CA-13, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/tests/useBlocklyCanvas.test.ts` | Create | T9 | RF-04, RF-06, RF-08, RF-09, CA-13, CA-14, CA-20, CA-26, CA-30 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/tests/blockShapes.test.ts` | Create | T9 | RF-03, RF-04, CA-13 | completed | none |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/tests/assemblyMapper.test.ts` | Create | T9 | RF-04, CA-13 | completed | none |

### apps/web — página Lesson

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/index.tsx` | Create | T10 | RF-07, RF-09, RF-11, RF-12, CA-22, CA-24, CA-31, CA-33 | completed | ACH-05 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockQuestionView.tsx` | Create | T10 | RF-04, RF-09, RF-13, CA-13, CA-31, CA-43, CA-52 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/useBlockQuestion.ts` | Create | T10 | RF-06, RF-07, RF-08, RF-09, RF-10, RF-11, RF-13, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24, CA-25, CA-26, CA-27, CA-28, CA-29, CA-30, CA-32, CA-33, CA-35, CA-43 | completed | ACH-04 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/tests/BlockQuestionView.test.tsx` | Create | T10 | RF-09, RF-13, CA-31, CA-43 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/tests/useBlockQuestion.test.ts` | Create | T10 | RF-06, RF-07, RF-08, RF-09, RF-10, RF-11, RF-13, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24, CA-25, CA-26, CA-27, CA-28, CA-29, CA-30, CA-32, CA-33, CA-35, CA-43 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/index.tsx` | Create | T10 | RF-13, CA-41, CA-42, CA-43, CA-44 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/BlockSceneCardView.tsx` | Create | T10 | RF-13, CA-41, CA-42, CA-43, CA-44, CA-52 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/useBlockSceneCard.ts` | Create | T10 | RF-13, CA-41, CA-42, CA-43 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/tests/BlockSceneCardView.test.tsx` | Create | T10 | RF-13, CA-43, CA-44 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/tests/useBlockSceneCard.test.ts` | Create | T10 | RF-13, CA-41, CA-42, CA-43 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/useStoryQuestion.ts` | Modify | T11 | RF-02, RF-07, CA-22, CA-24 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/index.tsx` | Modify | T11 | RF-07, RF-11, CA-22, CA-24, CA-33 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/CurrentQuestion/index.tsx` | Modify | T11 | RF-07, RF-11, CA-22, CA-24, CA-33 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/StoryQuestionView.tsx` | Modify | T11 | RF-07, RF-11, CA-22, CA-24, CA-33 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/useStoryQuestion.test.ts` | Modify | T11 | RF-02, RF-07, CA-04, CA-22 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/StoryQuestionView.test.tsx` | Modify | T11 | RF-07, RF-11, CA-22, CA-33 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/useStoryBlock.ts` | Modify | T11 | RF-14, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/StoryBlockView.tsx` | Modify | T11 | RF-14, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/index.tsx` | Create | T11 | RF-14, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/BlockExampleView.tsx` | Create | T11 | RF-14, CA-45, CA-52 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/useBlockExample.ts` | Create | T11 | RF-06, RF-14, CA-18, CA-20, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/tests/BlockExampleView.test.tsx` | Create | T11 | RF-14, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/tests/useBlockExample.test.ts` | Create | T11 | RF-06, RF-14, CA-18, CA-20, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/useStoryBlock.test.ts` | Modify | T11 | RF-14, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/StoryBlockView.test.tsx` | Modify | T11 | RF-14, CA-45 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/StudentAnswerView.tsx` | Modify | T11 | RF-09, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/tests/StudentAnswerView.test.tsx` | Modify | T11 | RF-09, CA-31 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/useStoryFooter.ts` | Modify | T11 | RF-04, RF-08, CA-15, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/index.tsx` | Modify | T11 | RF-07, RF-08, CA-22, CA-23 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/StoryFooterView.tsx` | Modify | T11 | RF-07, RF-08, CA-22, CA-23, CA-52 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/useStoryFooter.test.ts` | Modify | T11 | RF-04, RF-08, CA-15, CA-28 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/StoryFooterView.test.tsx` | Modify | T11 | RF-07, CA-22, CA-23 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useLessonPage.ts` | Modify | T11 | RF-07, RF-08, RF-11, CA-21, CA-22, CA-23, CA-28, CA-33 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonPageView.tsx` | Modify | T11 | RF-07, RF-11, CA-22, CA-23, CA-33 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useLessonPage.test.ts` | Modify | T11 | RF-07, RF-08, CA-21, CA-22, CA-23 | completed | none |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/LessonPageView.test.tsx` | Modify | T11 | RF-07, RF-11, CA-22, CA-33 | completed | none |

### apps/web — integração

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/web/tests/lesson/pages/lesson-block-programming.page.test.ts` | Create | T12 | RF-04, RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11, RF-13, RF-14, CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-20, CA-21, CA-22, CA-23, CA-24, CA-26, CA-27, CA-28, CA-30, CA-31, CA-32, CA-33, CA-34, CA-35, CA-41, CA-42, CA-43, CA-45, CA-52 | completed | none |

### apps/backoffice

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice/src/rest/services/LessonService.ts` | Modify | T7 | RF-11, CA-33 | completed | none |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/useMdx.ts` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/tests/useMdx.test.ts` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/types.ts` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/useLessonStoryPage.ts` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/tests/useLessonStoryPage.test.ts` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/useTextBlockCard.ts` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/useTextBlockCard.test.ts` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/TextBlockCardView.tsx` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/TextBlockCardView.test.tsx` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockTypeBadge/BlockTypeBadgeView.tsx` | Modify | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockExampleDetails/index.tsx` | Create | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockExampleDetails/BlockExampleDetailsView.tsx` | Create | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockExampleDetails/tests/BlockExampleDetailsView.test.tsx` | Create | T7 | RF-16, CA-47 | completed | none |
| `apps/backoffice/src/ui/lesson/contexts/QuizContext/QuizContextValue.ts` | Modify | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/contexts/QuizContext/useQuizContextProvider.ts` | Modify | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/contexts/QuizContext/tests/useQuizContextProvider.test.ts` | Create | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuizArranger/QuizArrangerView.tsx` | Modify | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuizArranger/tests/QuizArrangerView.test.tsx` | Create | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuizBank/QuizBankView.tsx` | Modify | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/QuestionEditorView.tsx` | Modify | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/BlockQuestionSummary/index.tsx` | Create | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/BlockQuestionSummary/BlockQuestionSummaryView.tsx` | Create | T7 | RF-16, CA-48 | completed | none |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/BlockQuestionSummary/tests/BlockQuestionSummaryView.test.tsx` | Create | T7 | RF-16, CA-48 | completed | none |

### scripts e documentação

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `scripts/seed-local-assets.mjs` | Modify | T6 | RF-17, CA-49 | completed | none |
| `scripts/seed-staging-assets.mjs` | Modify | T6 | RF-17, CA-50 | completed | none |
| `scripts/tests/seed-staging-assets.test.mjs` | Modify | T6 | RF-17, CA-50 | completed | none |
| `documentation/infrastructure.md` | Modify | T13 | RF-04, RF-17, RF-18, CA-50, CA-51 | completed | none |
| `documentation/architecture.md` | Modify | T13 | RF-03, RF-11, CA-36 | completed | none |
| `documentation/tooling.md` | Modify | T13 | RF-17, CA-49, CA-50 | completed | none |

## Criteria without a contracted path

- None
