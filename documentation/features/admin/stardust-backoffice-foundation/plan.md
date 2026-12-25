---
title: Login, ambientes e planos do StarDust Backoffice — plan
spec: ./spec.md
spec_revision: 7
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-25
---

# Plan — Login, ambientes e planos do StarDust Backoffice

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes | Parallel with |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Pacote `apps/backoffice-cli` criado (manifesto, TypeScript, Jest e build) e lockfile com `commander` | Direct | none | completed | none | T2 a T9 |
| T2 | Core: contratos globais de linha de comando (`Command`, `Terminal`) e cabeçalho da sessão | builder_core | none | completed | none | T1, T6 a T8, T13 |
| T3 | Core `space`: rótulo e troca de estrela, porta de renomeação e árvore de galáxias | builder_core | none | completed | none | T1, T6, T13 |
| T4 | Core: módulo `backoffice` (plano aplicado, casos de uso, contrato do service) e exports do pacote | builder_core | T3 | completed | none | T1, T6, T13 |
| T5 | Core `auth`: sessão do Backoffice, portas, erros e casos de uso | builder_core | none | completed | none | T1, T6, T10 a T13 |
| T6 | Schemas de validação do Backoffice | builder_server | none | completed | none | T1 a T5, T10 a T13 |
| T7 | Server: tabelas, migration gerada, mappers e repositories | builder_server | T3, T4, T5 | completed | none | T1, T2, T10 a T13 |
| T8 | Server: controllers, provider de credenciais e configuração de ambiente | builder_server | T3, T4, T5 | completed | none | T1, T2, T10 a T13 |
| T9 | Server: middleware, router, limites e testes de rota com banco real | builder_server | T2, T6, T7, T8 | completed | none | T1, T10 a T13 |
| T10 | Ferramenta: peças de apoio (REST, arquivos locais, terminal, erros e constantes) | builder_backoffice_cli | T1, T2, T3, T4 | completed | none | T5 a T9, T13 |
| T11 | Ferramenta: handlers dos comandos e seus testes | builder_backoffice_cli | T10 | completed | none | T5 a T9, T13 |
| T12 | Ferramenta: grupos de comandos, programa, testes unitários das peças e README | builder_backoffice_cli | T11 | completed | none | T5 a T9, T13 |
| T13 | Script de instalação, gates do repositório e workflow de CI do app | Direct | T1 | completed | none | T2 a T12 |
| T14 | Documentação alinhada e baseline de cobertura medido na entrega | Direct | T9, T12, T13 | completed | documentação escrita a partir da Spec em paralelo a T9 e T12; conferida contra o código e com o baseline medido depois deles | none |

## Progress

### packages/core — pacote e global

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/package.json` | Modify | T4 | RF-07, RF-08, RF-11, RF-16, CA-16, CA-18, CA-27, CA-35 | completed | none |
| `packages/core/src/main.ts` | Modify | T4 | RF-07, RF-08, RF-11, RF-16, CA-16, CA-18, CA-27, CA-35 | completed | none |
| `packages/core/src/global/interfaces/cli/Terminal.ts` | Create | T2 | RF-02, RF-05, RF-13, CA-05, CA-06, CA-14, CA-30 | completed | none |
| `packages/core/src/global/interfaces/cli/Command.ts` | Create | T2 | RF-05, RF-13, CA-14, CA-30 | completed | none |
| `packages/core/src/global/interfaces/cli/index.ts` | Create | T2 | RF-02, RF-05, RF-13, CA-05, CA-14, CA-30 | completed | none |
| `packages/core/src/global/interfaces/index.ts` | Modify | T2 | RF-02, RF-05, RF-13, CA-05, CA-14, CA-30 | completed | none |
| `packages/core/src/global/constants/http-headers.ts` | Modify | T2 | RF-01, RF-03, RF-04, CA-07, CA-11 | completed | none |

### packages/core — auth

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/auth/domain/entities/BackofficeSession.ts` | Create | T5 | RF-01, RF-03, CA-01, CA-07 | completed | none |
| `packages/core/src/auth/domain/entities/index.ts` | Modify | T5 | RF-01, RF-03, CA-01, CA-07 | completed | none |
| `packages/core/src/auth/domain/entities/dtos/BackofficeSessionDto.ts` | Create | T5 | RF-01, RF-03, CA-01, CA-07 | completed | none |
| `packages/core/src/auth/domain/entities/dtos/index.ts` | Modify | T5 | RF-01, RF-03, CA-01, CA-07 | completed | none |
| `packages/core/src/auth/domain/entities/fakers/BackofficeSessionsFaker.ts` | Create | T5 | RF-01, RF-03, CA-01, CA-07 | completed | none |
| `packages/core/src/auth/domain/entities/fakers/index.ts` | Modify | T5 | RF-01, RF-03, CA-01, CA-07 | completed | none |
| `packages/core/src/auth/domain/entities/tests/BackofficeSession.test.ts` | Create | T5 | RF-03, CA-07 | completed | none |
| `packages/core/src/auth/domain/errors/BackofficeSessionInvalidError.ts` | Create | T5 | RF-03, CA-07 | completed | none |
| `packages/core/src/auth/domain/errors/BackofficeAccessDeniedError.ts` | Create | T5 | RF-01, RF-03, CA-02, CA-09 | completed | none |
| `packages/core/src/auth/domain/errors/AdminPasswordDeniedError.ts` | Create | T5 | RF-04, CA-10, CA-12 | completed | none |
| `packages/core/src/auth/domain/errors/index.ts` | Modify | T5 | RF-01, RF-03, RF-04, CA-02, CA-07, CA-09, CA-10, CA-12 | completed | none |
| `packages/core/src/auth/interfaces/BackofficeSessionsRepository.ts` | Create | T5 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `packages/core/src/auth/interfaces/AccountCredentialsProvider.ts` | Create | T5 | RF-01, RF-04, CA-02, CA-04, CA-10 | completed | none |
| `packages/core/src/auth/interfaces/index.ts` | Modify | T5 | RF-01, RF-03, RF-04, CA-01, CA-02, CA-07, CA-08, CA-10 | completed | none |
| `packages/core/src/auth/use-cases/VerifyAccountCredentialsUseCase.ts` | Create | T5 | RF-01, CA-02 | completed | none |
| `packages/core/src/auth/use-cases/OpenBackofficeSessionUseCase.ts` | Create | T5 | RF-01, CA-01 | completed | none |
| `packages/core/src/auth/use-cases/AuthenticateBackofficeSessionUseCase.ts` | Create | T5 | RF-03, CA-07 | completed | none |
| `packages/core/src/auth/use-cases/CloseBackofficeSessionUseCase.ts` | Create | T5 | RF-03, CA-08 | completed | none |
| `packages/core/src/auth/use-cases/VerifyAdminPasswordUseCase.ts` | Create | T5 | RF-04, CA-10, CA-12 | completed | none |
| `packages/core/src/auth/use-cases/index.ts` | Modify | T5 | RF-01, RF-03, RF-04, CA-01, CA-02, CA-07, CA-08, CA-10 | completed | none |
| `packages/core/src/auth/use-cases/tests/VerifyAccountCredentialsUseCase.test.ts` | Create | T5 | RF-01, CA-02 | completed | none |
| `packages/core/src/auth/use-cases/tests/OpenBackofficeSessionUseCase.test.ts` | Create | T5 | RF-01, CA-01 | completed | none |
| `packages/core/src/auth/use-cases/tests/AuthenticateBackofficeSessionUseCase.test.ts` | Create | T5 | RF-03, CA-07 | completed | none |
| `packages/core/src/auth/use-cases/tests/CloseBackofficeSessionUseCase.test.ts` | Create | T5 | RF-03, CA-08 | completed | none |
| `packages/core/src/auth/use-cases/tests/VerifyAdminPasswordUseCase.test.ts` | Create | T5 | RF-04, CA-10, CA-12 | completed | none |

### packages/core — space

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/space/domain/structures/StarLabel.ts` | Create | T3 | RF-07, RF-09, RF-11, CA-17, CA-22, CA-27 | completed | none |
| `packages/core/src/space/domain/structures/StarRename.ts` | Create | T3 | RF-07, RF-08, RF-11, CA-16, CA-24, CA-27, CA-28 | completed | none |
| `packages/core/src/space/domain/structures/index.ts` | Modify | T3 | RF-07, RF-11, CA-16, CA-27 | completed | none |
| `packages/core/src/space/domain/structures/dtos/StarLabelDto.ts` | Create | T3 | RF-07, RF-09, RF-11, CA-17, CA-22, CA-27 | completed | none |
| `packages/core/src/space/domain/structures/dtos/StarRenameDto.ts` | Create | T3 | RF-07, RF-08, RF-11, CA-16, CA-24, CA-27, CA-28 | completed | none |
| `packages/core/src/space/domain/structures/dtos/index.ts` | Create | T3 | RF-07, RF-11, CA-16, CA-27 | completed | none |
| `packages/core/src/space/domain/structures/tests/StarLabel.test.ts` | Create | T3 | RF-07, RF-09, RF-11, CA-17, CA-22, CA-27 | completed | none |
| `packages/core/src/space/domain/structures/tests/StarRename.test.ts` | Create | T3 | RF-07, RF-08, RF-11, CA-16, CA-24, CA-27, CA-28 | completed | none |
| `packages/core/src/space/domain/errors/StarNameUnchangedError.ts` | Create | T3 | RF-07, RF-11, CA-17, CA-28 | completed | none |
| `packages/core/src/space/domain/errors/StarLinkInUseError.ts` | Create | T3 | RF-07, RF-09, CA-17, CA-23 | completed | none |
| `packages/core/src/space/domain/errors/StarChangedError.ts` | Create | T3 | RF-09, CA-22 | completed | none |
| `packages/core/src/space/domain/errors/index.ts` | Modify | T3 | RF-07, RF-09, CA-17, CA-22, CA-23 | completed | none |
| `packages/core/src/space/interfaces/StarRenamesRepository.ts` | Create | T3 | RF-08, RF-09, CA-18, CA-22, CA-23 | completed | none |
| `packages/core/src/space/interfaces/index.ts` | Modify | T3 | RF-08, RF-09, CA-18, CA-22, CA-23 | completed | none |
| `packages/core/src/space/domain/entities/dtos/GalaxyTreeDto.ts` | Create | T3 | RF-06, CA-15 | completed | none |
| `packages/core/src/space/domain/entities/dtos/index.ts` | Modify | T3 | RF-06, CA-15 | completed | none |
| `packages/core/src/space/use-cases/ListGalaxyTreeUseCase.ts` | Create | T3 | RF-06, CA-15 | completed | none |
| `packages/core/src/space/use-cases/index.ts` | Modify | T3 | RF-06, CA-15 | completed | none |
| `packages/core/src/space/use-cases/tests/ListGalaxyTreeUseCase.test.ts` | Create | T3 | RF-06, CA-15 | completed | none |

### packages/core — backoffice

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/backoffice/domain/entities/AppliedPlan.ts` | Create | T4 | RF-11, RF-16, CA-27, CA-35 | completed | none |
| `packages/core/src/backoffice/domain/entities/index.ts` | Create | T4 | RF-08, RF-16, CA-18, CA-35 | completed | none |
| `packages/core/src/backoffice/domain/entities/dtos/AppliedPlanDto.ts` | Create | T4 | RF-11, RF-16, CA-27, CA-35 | completed | none |
| `packages/core/src/backoffice/domain/entities/dtos/StarRenameOperationDto.ts` | Create | T4 | RF-07, RF-08, RF-11, CA-16, CA-18, CA-27 | completed | none |
| `packages/core/src/backoffice/domain/entities/dtos/index.ts` | Create | T4 | RF-08, RF-16, CA-18, CA-35 | completed | none |
| `packages/core/src/backoffice/domain/entities/fakers/AppliedPlansFaker.ts` | Create | T4 | RF-11, RF-16, CA-27, CA-35 | completed | none |
| `packages/core/src/backoffice/domain/entities/fakers/index.ts` | Create | T4 | RF-11, RF-16, CA-27, CA-35 | completed | none |
| `packages/core/src/backoffice/domain/entities/tests/AppliedPlan.test.ts` | Create | T4 | RF-11, RF-16, CA-27, CA-35 | completed | none |
| `packages/core/src/backoffice/domain/errors/PlanAlreadyAppliedError.ts` | Create | T4 | RF-08, CA-21 | completed | none |
| `packages/core/src/backoffice/domain/errors/PlanMismatchError.ts` | Create | T4 | RF-08, CA-24 | completed | none |
| `packages/core/src/backoffice/domain/errors/AppliedPlanNotFoundError.ts` | Create | T4 | RF-11, CA-28 | completed | none |
| `packages/core/src/backoffice/domain/errors/index.ts` | Create | T4 | RF-08, RF-11, CA-21, CA-24, CA-28 | completed | none |
| `packages/core/src/backoffice/interfaces/AppliedPlansRepository.ts` | Create | T4 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `packages/core/src/backoffice/interfaces/BackofficeService.ts` | Create | T4 | RF-01, RF-06, RF-07, RF-08, RF-11, RF-12, CA-01, CA-15, CA-16, CA-18, CA-27, CA-29 | completed | none |
| `packages/core/src/backoffice/interfaces/index.ts` | Create | T4 | RF-08, RF-16, CA-18, CA-35 | completed | none |
| `packages/core/src/backoffice/use-cases/PreviewStarRenameUseCase.ts` | Create | T4 | RF-07, RF-11, CA-16, CA-17, CA-27, CA-28 | completed | none |
| `packages/core/src/backoffice/use-cases/ApplyStarRenameUseCase.ts` | Create | T4 | RF-08, RF-09, RF-11, RF-16, CA-18, CA-21, CA-22, CA-23, CA-24, CA-27 | completed | none |
| `packages/core/src/backoffice/use-cases/GetAppliedPlanUseCase.ts` | Create | T4 | RF-12, CA-29 | completed | none |
| `packages/core/src/backoffice/use-cases/index.ts` | Create | T4 | RF-07, RF-08, RF-12, CA-16, CA-18, CA-29 | completed | none |
| `packages/core/src/backoffice/use-cases/tests/PreviewStarRenameUseCase.test.ts` | Create | T4 | RF-07, RF-11, CA-16, CA-17, CA-27, CA-28 | completed | none |
| `packages/core/src/backoffice/use-cases/tests/ApplyStarRenameUseCase.test.ts` | Create | T4 | RF-08, RF-09, RF-11, RF-16, CA-18, CA-21, CA-22, CA-23, CA-24, CA-27 | completed | none |
| `packages/core/src/backoffice/use-cases/tests/GetAppliedPlanUseCase.test.ts` | Create | T4 | RF-12, CA-29 | completed | none |

### packages/validation

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/package.json` | Modify | T6 | RF-01, RF-07, RF-08, CA-01, CA-16, CA-18 | completed | none |
| `packages/validation/src/main.ts` | Modify | T6 | RF-01, RF-07, RF-08, CA-01, CA-16, CA-18 | completed | none |
| `packages/validation/src/modules/backoffice/schemas/openBackofficeSessionSchema.ts` | Create | T6 | RF-01, CA-01, CA-02, CA-33 | completed | none |
| `packages/validation/src/modules/backoffice/schemas/previewStarRenameSchema.ts` | Create | T6 | RF-07, RF-11, CA-17, CA-27 | completed | none |
| `packages/validation/src/modules/backoffice/schemas/applyPlanSchema.ts` | Create | T6 | RF-04, RF-08, CA-10, CA-18, CA-24 | completed | none |
| `packages/validation/src/modules/backoffice/schemas/index.ts` | Create | T6 | RF-01, RF-07, RF-08, CA-01, CA-16, CA-18 | completed | none |

### apps/server — banco

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/drizzle/models/auth/backoffice-session-model.ts` | Create | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/models/auth/index.ts` | Modify | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/models/backoffice/applied-plan-model.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/models/backoffice/index.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/models/index.ts` | Modify | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/types/entities/auth/DrizzleBackofficeSession.ts` | Create | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/types/entities/auth/index.ts` | Modify | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/types/entities/backoffice/DrizzleAppliedPlan.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/types/entities/backoffice/index.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/types/entities/index.ts` | Modify | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/mappers/auth/DrizzleBackofficeSessionMapper.ts` | Create | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/mappers/auth/index.ts` | Modify | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/mappers/backoffice/DrizzleAppliedPlanMapper.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/mappers/backoffice/index.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/mappers/index.ts` | Modify | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/repositories/auth/DrizzleBackofficeSessionsRepository.ts` | Create | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/repositories/auth/index.ts` | Modify | T7 | RF-01, RF-03, CA-01, CA-07, CA-08 | completed | none |
| `apps/server/src/database/drizzle/repositories/backoffice/DrizzleAppliedPlansRepository.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/repositories/backoffice/index.ts` | Create | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/repositories/index.ts` | Modify | T7 | RF-08, RF-16, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/mappers/space/DrizzleStarLabelMapper.ts` | Create | T7 | RF-08, RF-09, CA-18, CA-22, CA-23 | completed | none |
| `apps/server/src/database/drizzle/mappers/space/index.ts` | Modify | T7 | RF-08, RF-09, CA-18, CA-22, CA-23 | completed | none |
| `apps/server/src/database/drizzle/repositories/space/DrizzleStarRenamesRepository.ts` | Create | T7 | RF-08, RF-09, CA-18, CA-22, CA-23 | completed | none |
| `apps/server/src/database/drizzle/repositories/space/index.ts` | Modify | T7 | RF-08, RF-09, CA-18, CA-22, CA-23 | completed | none |

### apps/server — migration gerada

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/drizzle/migrations/0014_create_backoffice_tables.sql` | Generate | T7 | RF-01, RF-08, RF-16, CA-01, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/0014_snapshot.json` | Generate | T7 | RF-01, RF-08, RF-16, CA-01, CA-21, CA-35 | completed | none |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | T7 | RF-01, RF-08, RF-16, CA-01, CA-21, CA-35 | completed | none |

### apps/server — REST, provision e configuração

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/rest/controllers/backoffice/OpenBackofficeSessionController.ts` | Create | T8 | RF-01, CA-01 | completed | none |
| `apps/server/src/rest/controllers/backoffice/CloseBackofficeSessionController.ts` | Create | T8 | RF-03, CA-08 | completed | none |
| `apps/server/src/rest/controllers/backoffice/ListGalaxyTreeController.ts` | Create | T8 | RF-06, CA-15 | completed | none |
| `apps/server/src/rest/controllers/backoffice/PreviewStarRenameController.ts` | Create | T8 | RF-07, RF-11, CA-16, CA-27 | completed | none |
| `apps/server/src/rest/controllers/backoffice/ApplyStarRenameController.ts` | Create | T8 | RF-08, RF-16, CA-18 | completed | none |
| `apps/server/src/rest/controllers/backoffice/FetchAppliedPlanController.ts` | Create | T8 | RF-12, CA-29 | completed | none |
| `apps/server/src/rest/controllers/backoffice/index.ts` | Create | T8 | RF-01, RF-06, RF-07, RF-08, CA-01, CA-15, CA-16, CA-18 | completed | none |
| `apps/server/src/rest/controllers/backoffice/tests/OpenBackofficeSessionController.test.ts` | Create | T8 | RF-01, CA-01 | completed | none |
| `apps/server/src/rest/controllers/backoffice/tests/CloseBackofficeSessionController.test.ts` | Create | T8 | RF-03, CA-08 | completed | none |
| `apps/server/src/rest/controllers/backoffice/tests/ListGalaxyTreeController.test.ts` | Create | T8 | RF-06, CA-15 | completed | none |
| `apps/server/src/rest/controllers/backoffice/tests/PreviewStarRenameController.test.ts` | Create | T8 | RF-07, RF-11, CA-16, CA-27 | completed | none |
| `apps/server/src/rest/controllers/backoffice/tests/ApplyStarRenameController.test.ts` | Create | T8 | RF-08, RF-16, CA-18 | completed | none |
| `apps/server/src/rest/controllers/backoffice/tests/FetchAppliedPlanController.test.ts` | Create | T8 | RF-12, CA-29 | completed | none |
| `apps/server/src/provision/auth/SupabaseAccountCredentialsProvider.ts` | Create | T8 | RF-01, RF-04, RF-17, CA-02, CA-04, CA-10 | completed | none |
| `apps/server/src/provision/auth/index.ts` | Modify | T8 | RF-01, RF-04, RF-17, CA-02, CA-04, CA-10 | completed | none |
| `apps/server/src/constants/env.ts` | Modify | T8 | RF-05, CA-13 | completed | none |
| `apps/server/.env.example` | Modify | T8 | RF-05, CA-13 | completed | none |
| `apps/server/rest-client/backoffice/backoffice.rest` | Create | T8 | RF-01, RF-06, RF-07, RF-08, CA-01, CA-15, CA-16, CA-18 | completed | none |

### apps/server — Hono

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/app/hono/middlewares/BackofficeMiddleware.ts` | Create | T9 | RF-01, RF-03, RF-04, CA-02, CA-07, CA-09, CA-10, CA-12 | completed | none |
| `apps/server/src/app/hono/middlewares/index.ts` | Modify | T9 | RF-01, RF-03, RF-04, CA-02, CA-07, CA-09, CA-10, CA-12 | completed | none |
| `apps/server/src/app/hono/middlewares/RateLimitMiddleware.ts` | Modify | T9 | RF-01, RF-04, CA-37 | completed | none |
| `apps/server/src/app/hono/routers/backoffice/BackofficeRouter.ts` | Create | T9 | RF-01, RF-04, RF-06, RF-07, RF-08, RF-09, RF-16, CA-01, CA-10, CA-15, CA-16, CA-18, CA-22 | completed | none |
| `apps/server/src/app/hono/routers/backoffice/index.ts` | Create | T9 | RF-01, RF-04, RF-06, RF-07, RF-08, RF-09, RF-16, CA-01, CA-10, CA-15, CA-16, CA-18, CA-22 | completed | none |
| `apps/server/src/app/hono/routers/index.ts` | Modify | T9 | RF-01, RF-04, RF-06, RF-07, RF-08, RF-09, RF-16, CA-01, CA-10, CA-15, CA-16, CA-18, CA-22 | completed | none |
| `apps/server/src/app/hono/HonoApp.ts` | Modify | T9 | RF-01, RF-17, CA-01, CA-11 | completed | none |

### apps/server — testes de rota

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/tests/fixtures/BackofficeFixture.ts` | Create | T9 | RF-01, RF-03, CA-01, CA-07 | completed | none |
| `apps/server/src/tests/hono/routes/backoffice/OpenBackofficeSessionRoute.test.ts` | Create | T9 | RF-01, CA-01, CA-02, CA-04, CA-33 | completed | none |
| `apps/server/src/tests/hono/routes/backoffice/CloseBackofficeSessionRoute.test.ts` | Create | T9 | RF-03, CA-07, CA-08, CA-09 | completed | none |
| `apps/server/src/tests/hono/routes/backoffice/ListGalaxyTreeRoute.test.ts` | Create | T9 | RF-06, CA-15 | completed | none |
| `apps/server/src/tests/hono/routes/backoffice/PreviewStarRenameRoute.test.ts` | Create | T9 | RF-05, RF-07, RF-11, CA-13, CA-16, CA-17, CA-27, CA-28 | completed | none |
| `apps/server/src/tests/hono/routes/backoffice/ApplyPlanRoute.test.ts` | Create | T9 | RF-04, RF-08, RF-09, RF-16, CA-04, CA-10, CA-12, CA-18, CA-21, CA-22, CA-23, CA-24, CA-33, CA-35 | completed | none |
| `apps/server/src/tests/hono/routes/backoffice/FetchAppliedPlanRoute.test.ts` | Create | T9 | RF-12, CA-29 | completed | none |
| `apps/server/src/tests/hono/routes/global/RateLimiterRoute.test.ts` | Modify | T9 | RF-01, RF-04, CA-37 | completed | none |
| `apps/server/src/tests/hono/routes/space/stars/FetchStarByIdRoute.test.ts` | Modify | T9 | RF-04, RF-17, CA-11 | completed | none |
| `apps/server/src/tests/hono/routes/space/stars/EditStarNameRoute.test.ts` | Modify | T9 | RF-04, RF-17, CA-11 | completed | none |

### apps/backoffice-cli — pacote

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice-cli/package.json` | Create | T1 | RF-15, CA-34 | completed | none |
| `apps/backoffice-cli/tsconfig.json` | Create | T1 | RF-15, CA-34 | completed | none |
| `apps/backoffice-cli/jest.config.ts` | Create | T1 | RF-15, CA-34 | completed | none |
| `apps/backoffice-cli/tsup.config.ts` | Create | T1 | RF-15, CA-34 | completed | none |
| `apps/backoffice-cli/README.md` | Create | T12 | RF-05, RF-14, RF-15, CA-14, CA-34 | completed | none |

### apps/backoffice-cli — entrada e comandos

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice-cli/src/main.ts` | Create | T12 | RF-15, CA-14, CA-34 | completed | none |
| `apps/backoffice-cli/src/cli/commander/CommanderApp.ts` | Create | T12 | RF-05, RF-13, CA-14, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commander/CommandGroup.ts` | Create | T12 | RF-01, RF-05, CA-03, CA-07, CA-14 | completed | none |
| `apps/backoffice-cli/src/cli/commander/command-groups/SessionCommandGroup.ts` | Create | T12 | RF-01, RF-03, CA-01, CA-08 | completed | none |
| `apps/backoffice-cli/src/cli/commander/command-groups/StarsCommandGroup.ts` | Create | T12 | RF-06, RF-07, CA-15, CA-16 | completed | none |
| `apps/backoffice-cli/src/cli/commander/command-groups/PlansCommandGroup.ts` | Create | T12 | RF-08, CA-18, CA-19 | completed | none |
| `apps/backoffice-cli/src/cli/commander/command-groups/CopiesCommandGroup.ts` | Create | T12 | RF-11, CA-27 | completed | none |
| `apps/backoffice-cli/src/cli/commander/command-groups/index.ts` | Create | T12 | RF-05, RF-13, CA-14 | completed | none |
| `apps/backoffice-cli/src/cli/commander/CommanderTerminal.ts` | Create | T12 | RF-02, RF-13, CA-05, CA-06, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commander/index.ts` | Create | T12 | RF-05, RF-13, CA-14 | completed | none |
| `apps/backoffice-cli/src/cli/commands/auth/LoginCommand.ts` | Create | T11 | RF-01, RF-02, CA-01, CA-02, CA-03, CA-05, CA-06 | completed | none |
| `apps/backoffice-cli/src/cli/commands/auth/LogoutCommand.ts` | Create | T11 | RF-03, CA-03, CA-08 | completed | none |
| `apps/backoffice-cli/src/cli/commands/space/ListStarsCommand.ts` | Create | T11 | RF-06, RF-13, CA-15, CA-31 | completed | none |
| `apps/backoffice-cli/src/cli/commands/space/RenameStarCommand.ts` | Create | T11 | RF-07, RF-13, CA-16, CA-17, CA-31 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/ListPlansCommand.ts` | Create | T11 | RF-08, RF-13, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/ShowPlanCommand.ts` | Create | T11 | RF-08, RF-13, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/ApplyPlanCommand.ts` | Create | T11 | RF-02, RF-04, RF-08, RF-10, RF-12, CA-05, CA-06, CA-18, CA-19, CA-20, CA-25, CA-26, CA-29 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/ListCopiesCommand.ts` | Create | T11 | RF-11, RF-13, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/RestoreCopyCommand.ts` | Create | T11 | RF-11, CA-27, CA-28 | completed | none |
| `apps/backoffice-cli/src/cli/commands/auth/index.ts` | Create | T11 | RF-01, RF-03, CA-01, CA-08 | completed | none |
| `apps/backoffice-cli/src/cli/commands/space/index.ts` | Create | T11 | RF-06, RF-07, CA-15, CA-16 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/index.ts` | Create | T11 | RF-08, RF-11, CA-18, CA-27 | completed | none |
| `apps/backoffice-cli/src/cli/commands/auth/tests/LoginCommand.test.ts` | Create | T11 | RF-01, RF-02, CA-01, CA-02, CA-03, CA-05, CA-06 | completed | none |
| `apps/backoffice-cli/src/cli/commands/auth/tests/LogoutCommand.test.ts` | Create | T11 | RF-03, CA-03, CA-08 | completed | none |
| `apps/backoffice-cli/src/cli/commands/space/tests/ListStarsCommand.test.ts` | Create | T11 | RF-06, RF-13, CA-15, CA-31 | completed | none |
| `apps/backoffice-cli/src/cli/commands/space/tests/RenameStarCommand.test.ts` | Create | T11 | RF-07, RF-13, CA-16, CA-17, CA-31 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ListPlansCommand.test.ts` | Create | T11 | RF-08, RF-13, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ShowPlanCommand.test.ts` | Create | T11 | RF-08, RF-13, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ApplyPlanCommand.test.ts` | Create | T11 | RF-02, RF-04, RF-08, RF-10, RF-12, CA-05, CA-06, CA-18, CA-19, CA-20, CA-25, CA-26, CA-29 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ListCopiesCommand.test.ts` | Create | T11 | RF-11, RF-13, CA-30 | completed | none |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/RestoreCopyCommand.test.ts` | Create | T11 | RF-11, CA-27, CA-28 | completed | none |
| `apps/backoffice-cli/src/cli/commander/tests/CommanderApp.test.ts` | Create | T12 | RF-02, RF-05, RF-13, CA-06, CA-07, CA-14, CA-30 | completed | none |
| `apps/backoffice-cli/src/rest/services/tests/BackofficeService.test.ts` | Create | T12 | RF-12, CA-07, CA-29 | completed | none |
| `apps/backoffice-cli/src/storage/tests/PrivateStorage.test.ts` | Create | T12 | RF-10, RF-14, CA-25, CA-31, CA-32 | completed | none |
| `apps/backoffice-cli/src/terminal/tests/Terminal.test.ts` | Create | T12 | RF-02, RF-13, RF-14, CA-31 | completed | none |
| `apps/backoffice-cli/jest.integration.config.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/fixtures/ServerFixture.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/fixtures/HomeDirectoryFixture.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/fixtures/PromptFixture.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/fixtures/CommanderFixture.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/fixtures/SeedAccountsFixture.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/fixtures/index.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/auth/LoginCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/auth/LogoutCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/space/ListStarsCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/space/RenameStarCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ApplyPlanCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ListPlansCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ShowPlanCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ListCopiesCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/RestoreCopyCommand.test.ts` | Create | T12 | CA-01, CA-05, CA-25 | completed | none |

### apps/backoffice-cli — apoio

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice-cli/src/constants/environments.ts` | Create | T10 | RF-05, CA-14 | completed | none |
| `apps/backoffice-cli/src/constants/exit-codes.ts` | Create | T10 | RF-12, RF-13, CA-30 | completed | none |
| `apps/backoffice-cli/src/constants/index.ts` | Create | T10 | RF-05, RF-13, CA-14, CA-30 | completed | none |
| `apps/backoffice-cli/src/errors/CliError.ts` | Create | T10 | RF-12, RF-13, CA-07, CA-30 | completed | none |
| `apps/backoffice-cli/src/errors/index.ts` | Create | T10 | RF-12, RF-13, CA-07, CA-30 | completed | none |
| `apps/backoffice-cli/src/rest/axios/AxiosRestClient.ts` | Create | T10 | RF-12, CA-07, CA-29 | completed | none |
| `apps/backoffice-cli/src/rest/axios/index.ts` | Create | T10 | RF-12, CA-07, CA-29 | completed | none |
| `apps/backoffice-cli/src/rest/services/BackofficeService.ts` | Create | T10 | RF-01, RF-07, RF-08, CA-01, CA-16, CA-18 | completed | none |
| `apps/backoffice-cli/src/rest/services/index.ts` | Create | T10 | RF-01, RF-07, RF-08, CA-01, CA-16, CA-18 | completed | none |
| `apps/backoffice-cli/src/storage/PrivateFile.ts` | Create | T10 | RF-14, CA-32 | completed | none |
| `apps/backoffice-cli/src/storage/SessionsStorage.ts` | Create | T10 | RF-01, RF-14, CA-03, CA-32 | completed | none |
| `apps/backoffice-cli/src/storage/PlansStorage.ts` | Create | T10 | RF-08, RF-14, CA-20, CA-32 | completed | none |
| `apps/backoffice-cli/src/storage/CopiesStorage.ts` | Create | T10 | RF-10, RF-11, RF-14, CA-25, CA-26, CA-32 | completed | none |
| `apps/backoffice-cli/src/storage/schemas.ts` | Create | T10 | RF-14, CA-32 | completed | none |
| `apps/backoffice-cli/src/storage/index.ts` | Create | T10 | RF-14, CA-32 | completed | none |
| `apps/backoffice-cli/src/terminal/NodePrompt.ts` | Create | T10 | RF-02, CA-05, CA-06 | completed | none |
| `apps/backoffice-cli/src/terminal/Output.ts` | Create | T10 | RF-13, CA-30, CA-31 | completed | none |
| `apps/backoffice-cli/src/terminal/index.ts` | Create | T10 | RF-02, RF-13, CA-05, CA-30 | completed | none |
| `apps/backoffice-cli/src/types/index.ts` | Create | T10 | RF-08, RF-14, CA-16, CA-32 | completed | none |

### raiz — scripts, gates e CI

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `package.json` | Modify | T13 | RF-15, CA-34 | completed | none |
| `pnpm-lock.yaml` | Generate | T1 | RF-15, CA-34 | completed | none |
| `.dependency-cruiser.cjs` | Modify | T13 | RF-15, RF-17, CA-34 | completed | none |
| `knip.json` | Modify | T13 | RF-15, CA-34 | completed | none |
| `coverage-baseline.json` | Modify | T14 | RF-15, CA-34 | completed | none |
| `scripts/install-backoffice-cli.mjs` | Create | T13 | RF-15, CA-34 | completed | none |
| `scripts/tests/install-backoffice-cli.test.mjs` | Create | T13 | RF-15, CA-34 | completed | none |
| `scripts/check-changed.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `scripts/tests/check-changed.test.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `scripts/check-complexity.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `scripts/tests/check-complexity.test.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `scripts/check-test-integrity.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `scripts/tests/check-test-integrity.test.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `scripts/run-hermes-pr-review.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `scripts/tests/run-hermes-pr-review.test.mjs` | Modify | T13 | RF-15, CA-34 | completed | none |
| `.github/workflows/backoffice-cli-ci.yaml` | Create | T13 | RF-15, CA-34 | completed | none |

### raiz — documentação

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `README.md` | Modify | T14 | RF-15, CA-34 | completed | none |
| `documentation/prds/admin/stardust-backoffice-prd.md` | Modify | T14 | RF-03, RF-05, RF-08, CA-07, CA-14, CA-18 | completed | none |
| `documentation/architecture.md` | Modify | T14 | RF-04, RF-08, CA-11, CA-21 | completed | none |
| `documentation/infrastructure.md` | Modify | T14 | RF-05, RF-15, CA-13, CA-34 | completed | none |
| `documentation/modules.md` | Modify | T14 | RF-01, RF-16, CA-01, CA-35 | completed | none |
| `documentation/tooling.md` | Modify | T14 | RF-15, CA-34 | completed | none |
| `documentation/sdd.md` | Modify | T14 | RF-15, CA-34 | completed | none |
| `documentation/rules/rules.md` | Modify | T14 | RF-13, CA-30 | completed | none |
| `documentation/rules/handlers-testing-rules.md` | Modify | T14 | RF-13, CA-30 | completed | none |
| `documentation/rules/database-rules.md` | Modify | T14 | RF-01, RF-03, CA-07 | completed | none |
| `documentation/github-flow.md` | Modify | T14 | RF-15, CA-34 | completed | none |

## Criteria without a contracted path

- `CA-36` — confere que o login e a primeira tela do Studio continuam como antes. Nenhum arquivo do Studio muda; a prova é a verificação manual `MV-03`.
