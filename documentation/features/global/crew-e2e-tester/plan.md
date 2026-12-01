---
title: Agente e2e-tester no Crew em substituição ao E2E de release do Hermes — plan
spec: ./spec.md
spec_revision: 9
evaluation: ./evaluation.md
status: in_progress
updated_at: 2026-12-01
---

# Plan — Agente e2e-tester no Crew em substituição ao E2E de release do Hermes

## Tasks

| Task | Outcome | Builder | Depends on | Status | Notes | Parallel with |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | Dependências, lockfile, variáveis de ambiente e configs de teste do Crew | Direct | none | completed | retomada como Direct na revisão 4 (ACH-07): correção coesa e pequena, feita pela task principal Renomeação da revisão 9 feita Direct. | T10, T11 |
| T2 | Persistência de artifacts de run (modelo, repositório e migration) | builder_runtime | T1 | completed | none | T4, T5, T10, T11 |
| T3 | `App` com políticas por agente, `stopRun`, artifacts e middlewares de chave e erro | builder_runtime | T2 | completed | none | T4, T5, T6, T8, T10, T11 |
| T4 | Contratos do `e2e-tester`: constantes, schemas e tipos | builder_agent | T1 | completed | none | T2, T3, T10, T11 |
| T5 | Sessão de navegador, login determinístico e sanitizador de trace | Direct | T4 | completed | main task adicionou `import '@playwright/mcp'` em browser-session.ts para o bundler instalar o pacote (R-02); retomada como Direct na revisão 4 (ACH-07): correção coesa e pequena, feita pela task principal Correções da revisão 8 (EV-33) feitas Direct. Renomeação da revisão 9 feita Direct. | T2, T3, T10, T11 |
| T6 | Workflow `e2e-test`, agente pai, subagentes e fixture | Direct | T2, T4, T5 | completed | retomada como Direct na revisão 4 (ACH-07): correção coesa e pequena, feita pela task principal Correções da revisão 8 (EV-33) feitas Direct. Renomeação da revisão 9 feita Direct. | T3, T10, T11 |
| T7 | Rotas HTTP do `e2e-tester` e composição Mastra | builder_runtime | T3, T4, T6 | completed | none | T8, T10, T11 |
| T8 | Evals ao vivo: datasets, helper, scorers, orçamentos e preços | Direct | T6 | completed | Renomeação da revisão 9 feita Direct. | T3, T7, T9, T10, T11, T12 |
| T9 | Imagem do Crew com Chromium fixado e perfil seccomp | builder_runtime | T1, T7 | completed | reaberta pela revisão 2 da Spec (DT-14, decisão do usuário sobre R-01) | T8, T10, T11, T12 |
| T10 | Scripts de caller do E2E de release e `check:test-integrity` do Crew | Direct | none | completed | Correções da revisão 8 (EV-33) feitas Direct. | T1 a T9 |
| T11 | Workflows do GitHub: novo E2E, gate de release, CI do Crew e remoção do Hermes | Direct | T10 | completed | Correções da revisão 8 (EV-33) feitas Direct. | T1 a T9 |
| T12 | Documentação viva, prompts e Rules | Direct | T7, T10, T11 | completed | T12 inicia antes de T7 concluir (dependência só documental: descreve o Contrato já fixado na Spec), decidido pela task principal em 2026-11-22; retomada como Direct na revisão 4 (ACH-07): correção coesa e pequena, feita pela task principal Renomeação da revisão 9 feita Direct. | T8, T9 |

Lanes (no máximo 3 Builders): na entrega inicial, `builder_runtime` executou T2, T3, T7, T9; `builder_agent`, T4, T5, T6, T8; `builder_delivery`, T10, T11, T12; a task principal fez T1 (lockfile e configs compartilhadas) e integrou os diffs. A task principal retomou como Direct: T1, T5, T6 e T12 na revisão 4; T5, T6, T10 e T11 nas correções da revisão 8; T1, T5, T6, T8 e T12 na renomeação da revisão 9.

## Progress

### apps/crew — manifest, ambiente e testes

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/crew/package.json` | Modify | T1 | RF-11, RF-03, CA-23, CA-27 | completed | none |
| `apps/crew/.env.example` | Modify | T1 | RF-03, RF-12 | completed | none |
| `apps/crew/seccomp-chromium.json` | Create | T9 | RF-11, CA-23 | completed | none |
| `apps/crew/vitest.config.mts` | Modify | T1 | RF-01, RF-03, CA-01, CA-02, CA-27 | completed | none |
| `apps/crew/vitest.evals.config.mts` | Modify | T1 | RF-03 | completed | none |
| `apps/crew/src/env.ts` | Modify | T1 | RF-01, RF-03, CA-09 | completed | none |

### apps/crew — App e middlewares

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/crew/src/app.ts` | Modify | T3 | RF-01, RF-05, RF-06, CA-04, CA-15, CA-16, CA-17 | completed | none |
| `apps/crew/src/app.test.ts` | Modify | T3 | RF-01, RF-05, RF-06, CA-04, CA-15, CA-16, CA-17 | completed | none |
| `apps/crew/src/mastra/agents/pr-reviewer/controllers/tests/pr-reviewer-rest-fixture.ts` | Modify | T3 | RF-01, CA-01 | completed | none |
| `apps/crew/src/mastra/agents/pr-reviewer/controllers/tests/pr-reviewer-create-run-controller.test.ts` | Modify | T3 | RF-01, CA-01 | completed | none |
| `apps/crew/src/middlewares/agent-api-key-middleware.ts` | Modify | T3 | RF-01, CA-01 | completed | none |
| `apps/crew/src/middlewares/error-middleware.ts` | Modify | T3 | RF-05, CA-14 | completed | none |
| `apps/crew/src/middlewares/tests/error-middleware.test.ts` | Modify | T3 | RF-05, CA-14 | completed | none |

### apps/crew — database

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/crew/src/database/models/agent-run-artifacts-model.ts` | Create | T2 | RF-05, CA-14, CA-15 | completed | none |
| `apps/crew/src/database/schema.ts` | Modify | T2 | RF-05, CA-14 | completed | none |
| `apps/crew/src/database/repositories/agent-run-artifacts-repository.ts` | Create | T2 | RF-05, CA-14, CA-15 | completed | none |
| `apps/crew/src/database/migrations/0001_agent_run_artifacts.sql` | Generate | T2 | RF-05, CA-14, CA-15 | completed | none |
| `apps/crew/src/database/migrations/meta/0001_snapshot.json` | Generate | T2 | RF-05, CA-14, CA-15 | completed | none |
| `apps/crew/src/database/migrations/meta/_journal.json` | Generate | T2 | RF-05, CA-14, CA-15 | completed | none |

### apps/crew — composição Mastra e workflow

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/crew/src/mastra/run-id-key.ts` | Create | T6 | RF-05, CA-13 | completed | none |
| `apps/crew/src/mastra/index.ts` | Modify | T7 | RF-01, RF-05, RF-06, RF-11, CA-04 | completed | none |
| `apps/crew/src/mastra/workflows/e2e-test-workflow.ts` | Create | T6 | RF-02, RF-03, RF-04, RF-05, RF-06, CA-05, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-17 | completed | ACH-33, ACH-35 |
| `apps/crew/src/mastra/workflows/tests/e2e-test-workflow.test.ts` | Create | T6 | RF-02, RF-03, RF-04, RF-05, RF-06, CA-05, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-17 | completed | ACH-33, ACH-34, ACH-35, ACH-39 |

### apps/crew — agente e2e-tester

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `apps/crew/src/mastra/agents/e2e-tester/config.ts` | Create | T6 | RF-02, RF-03 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/instructions.md` | Create | T6 | RF-02, RF-03 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/planner/config.ts` | Create | T6 | RF-02 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/planner/instructions.md` | Create | T6 | RF-02 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/executor/config.ts` | Create | T6 | RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/executor/instructions.md` | Create | T6 | RF-03, RF-04, CA-27 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-agent.ts` | Create | T4 | RF-01 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-models.ts` | Create | T4 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-limits.ts` | Create | T4 | RF-02, RF-03, RF-05, CA-05, CA-08, CA-13 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-failures.ts` | Create | T4 | RF-01, RF-06, CA-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/staging-target.ts` | Create | T4 | RF-03, CA-07 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/browser-tools-allowlist.ts` | Create | T4 | RF-03, CA-06 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/structuring-instructions.ts` | Create | T4 | RF-02, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/model-prices.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/constants/eval-budgets.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/browser/browser-session.ts` | Create | T5 | RF-03, RF-06, CA-06, CA-09, CA-17, CA-27 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/browser/explorer-login.ts` | Create | T5 | RF-03, CA-07, CA-28 | completed | ACH-33 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/trace-sanitizer.ts` | Create | T5 | RF-05, CA-12 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/browser-session.test.ts` | Create | T5 | RF-03, RF-06, CA-06, CA-09, CA-17, CA-28 | completed | ACH-33 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/trace-sanitizer.test.ts` | Create | T5 | RF-05, CA-12 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/browser/origin-guard.ts` | Create | T5 | RF-03, CA-27, CA-09 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/origin-guard.test.ts` | Create | T5 | RF-03, CA-27 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/origin-guard.browser.test.ts` | Create | T5 | RF-03, CA-06, CA-09, CA-27 | completed | ACH-38 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-create-run-controller.ts` | Create | T7 | RF-01, CA-01, CA-02 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-get-run-controller.ts` | Create | T7 | RF-01, CA-01, CA-03 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-stop-run-controller.ts` | Create | T7 | RF-06, CA-01, CA-16 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-get-artifact-controller.ts` | Create | T7 | RF-05, CA-01, CA-14 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-rest-fixture.ts` | Create | T7 | RF-01, CA-01 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-create-run-controller.test.ts` | Create | T7 | RF-01, CA-01, CA-02 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-get-run-controller.test.ts` | Create | T7 | RF-01, CA-01, CA-03 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-stop-run-controller.test.ts` | Create | T7 | RF-06, CA-01, CA-16 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-get-artifact-controller.test.ts` | Create | T7 | RF-05, CA-01, CA-14, CA-15 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/e2e-test-input-schema.ts` | Create | T4 | RF-01, CA-02 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/e2e-test-output-schema.ts` | Create | T4 | RF-04, CA-10, CA-11 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/test-plan-schema.ts` | Create | T4 | RF-02, CA-05 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/case-result-schema.ts` | Create | T4 | RF-04, CA-10 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/eval-case-schema.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/types/e2e-test-input.ts` | Create | T4 | RF-01 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/types/e2e-test-output.ts` | Create | T4 | RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/types/test-case.ts` | Create | T4 | RF-02 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/types/case-result.ts` | Create | T4 | RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/types/eval-case.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/galaxy-page-milestone-case.json` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/planted-missing-button-case.json` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/backoffice-only-requirement-case.json` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/ambiguous-requirement-case.json` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/helpers/e2e-eval-helper.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/valid-output-scorer.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/coverage-scorer.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/evidence-scorer.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/planted-verdicts-scorer.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/credentials-leak-scorer.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/cost-scorer.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/duration-scorer.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/tests/e2e-tester-fixture.ts` | Create | T6 | RF-02, RF-03, CA-05 | completed | none |
| `apps/crew/src/mastra/agents/e2e-tester/tests/e2e-tester.test.ts` | Create | T8 | RF-02, RF-03, RF-04 | completed | none |

### Imagem, lockfile e CI/CD

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `Dockerfile.crew` | Modify | T9 | RF-11, CA-23 | completed | none |
| `pnpm-lock.yaml` | Generate | T1 | RF-11, CA-23 | completed | none |
| `.github/workflows/crew-e2e-testing.yaml` | Create | T11 | RF-07, RF-08, CA-19, CA-20 | completed | ACH-36 |
| `.github/workflows/create-release.yaml` | Modify | T11 | RF-09, CA-21 | completed | none |
| `.github/workflows/crew-app-ci.yaml` | Modify | T11 | RF-07, CA-18, CA-19, CA-20 | completed | none |
| `.github/workflows/hermes-e2e-testing.yaml` | Remove | T11 | RF-10, CA-22 | completed | none |

### scripts

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `scripts/prepare-crew-e2e-manifest.mjs` | Create | T10 | RF-07, CA-18 | completed | none |
| `scripts/run-crew-e2e-tester.mjs` | Create | T10 | RF-07, CA-19 | completed | ACH-36 |
| `scripts/publish-crew-e2e-conclusion.mjs` | Create | T10 | RF-08, CA-20 | completed | ACH-37 |
| `scripts/check-test-integrity.mjs` | Modify | T10 | RF-13, CA-26 | completed | none |
| `scripts/tests/check-test-integrity.test.mjs` | Modify | T10 | RF-13, CA-26 | completed | none |
| `scripts/tests/prepare-crew-e2e-manifest.test.mjs` | Create | T10 | RF-07, CA-18 | completed | none |
| `scripts/tests/run-crew-e2e-tester.test.mjs` | Create | T10 | RF-07, CA-19 | completed | ACH-36 |
| `scripts/tests/publish-crew-e2e-conclusion.test.mjs` | Create | T10 | RF-08, CA-20 | completed | ACH-37 |

### Documentação

| Path | Change | Task | RF/CA | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `documentation/infrastructure.md` | Modify | T12 | RF-10, RF-12, CA-22 | completed | none |
| `documentation/architecture.md` | Modify | T12 | RF-10, RF-12, CA-22 | completed | none |
| `documentation/tooling.md` | Modify | T12 | RF-12, RF-13, RF-03, CA-22, CA-26, CA-27 | completed | none |
| `documentation/sdd.md` | Modify | T12 | RF-12, RF-13, CA-26 | completed | none |
| `documentation/github-flow.md` | Modify | T12 | RF-09, RF-12, CA-22 | completed | none |
| `documentation/prompts/create-release-pr-prompt.md` | Modify | T12 | RF-10, RF-12, CA-22 | completed | none |
| `documentation/prompts/open-pr-prompt.md` | Modify | T12 | RF-12, CA-22 | completed | none |
| `documentation/rules/crew-app-rules.md` | Modify | T12 | RF-05, RF-12, RF-03, CA-22, CA-27 | completed | none |

## Criteria without a contracted path

- None
