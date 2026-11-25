---
title: Agente e2e-tester no Crew — evaluation
spec: ./spec.md
plan: ./plan.md
spec_revision: 3
status: in_progress
base_commit: 8e42b51aff962518e530c98cc295a545fea173ac
evaluated_commit: pending
last_updated_at: 2026-11-22
---

# Evaluation — Agente e2e-tester no Crew

## Evaluated scope

- Spec: `./spec.md`
- Plan: `./plan.md`
- Base commit: `8e42b51aff962518e530c98cc295a545fea173ac` (`origin/main`)
- Evaluated commit: pending (branch `chore/crew-e2e-tester`, árvore de trabalho sem commit)

## Criteria evidence

| Criterion | Verification | Real evidence | Remaining work |
| --------- | ------------ | ------------- | -------------- |
| CA-01 | Passed | EV-05 — 401 nas quatro rotas, key cruzada nos dois sentidos | none |
| CA-02 | Passed | EV-05 — suíte create-run (400/202/replay/409) | none |
| CA-03 | Passed | EV-05 — suíte get-run | none |
| CA-04 | Passed | EV-04 — app.test.ts (timeout e mensagens por agente; revisor inalterado) | none |
| CA-05 | Passed | EV-04 — e2e-test-workflow.test.ts | none |
| CA-06 | Passed | EV-04 — browser-session.test.ts (17 ferramentas, `filename`, origem) | none |
| CA-07 | Passed | EV-04 — e2e-test-workflow.test.ts | none |
| CA-08 | Passed | EV-04 — e2e-test-workflow.test.ts (inclui margem de 60 s) | none |
| CA-09 | Passed | EV-04 — workflow e browser-session tests | none |
| CA-10 | Passed | EV-04 — workflow tests (DT-13) | none |
| CA-11 | Passed | EV-04 — workflow tests (inclui segredo cruzando o corte) | none |
| CA-12 | Passed | EV-04 — trace-sanitizer.test.ts | none |
| CA-13 | Passed | EV-04 — workflow tests (valores-limite) | none |
| CA-14 | Passed | EV-05 — suíte get-artifact | none |
| CA-15 | Passed | EV-04, EV-05 — purge no App e cascade no banco | none |
| CA-16 | Passed | EV-04, EV-05 — App.stopRun e controller stop | none |
| CA-17 | Partial | EV-04 (close/limpeza em abort); falta MV-01 (sem processo Chromium remanescente) | ver evidência |
| CA-18 | Passed | EV-06 — prepare-crew-e2e-manifest.test.mjs | none |
| CA-19 | Passed | EV-06 — run-crew-e2e-tester.test.mjs | none |
| CA-20 | Passed | EV-06 — publish-crew-e2e-conclusion.test.mjs | none |
| CA-21 | Partial | Seletor exato em create-release.yaml (revisão); execução real em MV-03 (pós-merge) | ver evidência |
| CA-22 | Passed | EV-09 — greps de AV-06 vazios | none |
| CA-23 | Passed | EV-10 (com o perfil seccomp de DT-14) e EV-08 | aplicar o perfil no Coolify (MV-02) |
| CA-24 | Blocked | EV-11: AV-08 executado; bloqueado pelo staging (Server API desabilitado, login impossível) | habilitar o Server de staging no Coolify (com o seed do Explorer) e repetir AV-08 completo |
| CA-25 | Pending | MV-01 ainda não executado | ver evidência |
| CA-26 | Passed | EV-06, EV-07 | none |

## Reviews

### Spec Reviewer

- Verdict: `clear`
- Revision: `1`
- Scope: compatibility with `architecture.md` and Rules before implementation
- Findings: none (rodada 3, ver histórico da Spec)

### Implementation Reviewer

- Verdict: `BLOCKED` (rodada 2, Spec revisão 2): nenhum defeito bloqueante de código, teste ou documentação; restam apenas AV-08, MV-01, MV-02 e MV-03, fora do alcance do revisor. Rodada 1 foi `FAIL` (ACH-01).
- Commit: árvore de trabalho sem commit, base `8e42b51af`
- Findings: ACH-01 (bloqueante, resolvido em código, testes e EV-10), ACH-02 a ACH-06 (baixos, resolvidos), ACH-07 (documentado); rodada 2: F-1 e F-2 (bookkeeping, corrigidos), F-3 (nota de processo, ver Decisions)

### Visual Reviewer

- Verdict: not applicable (no design-backed UI)

## Manual and visual inventory

| MV/VV | CA | Surface/route | State | Viewport | Doop frame | Candidate | Artifact | Observed result | Reviewer disposition |
| ----- | -- | ------------- | ----- | -------- | ---------- | --------- | -------- | --------------- | -------------------- |
| MV-01 | CA-17, CA-25 | Crew local → staging | run real, artifact, stop | n/a | n/a | pending | n/a | pending (precisa de chaves e senha do staging) | n/a |
| MV-02 | CA-21, CA-23 | Coolify e GitHub | variáveis e secrets | n/a | n/a | pending | n/a | pending (ação do usuário, antes do merge; remoção dos secrets após o merge) | n/a |
| MV-03 | CA-19 a CA-21 | primeira release real | follow-up pós-merge (DV-01) | n/a | n/a | n/a | n/a | pending (não bloqueia conclude-spec) | n/a |

## Sensors and preflight

| Command | State | Evidence |
| ------- | ----- | -------- |
| `pnpm --filter @stardust/crew run check:code` / `check:types` / `check:architecture` | passed | EV-03 |
| `pnpm --filter @stardust/crew run test:unit` | passed (11 arquivos, 173 testes) | EV-04 |
| `pnpm --filter @stardust/crew run test:integration` | passed (9 arquivos, 40 testes, Testcontainers) | EV-05 (anterior ao ajuste de ACH-01; o workflow real não participa desses testes) |
| `node --test` dos 3 scripts + check-test-integrity | passed (74 testes) | EV-06 |
| `pnpm run check:test-integrity --base origin/main` | passed | EV-07 |
| `pnpm run check:spec-implementation … --base origin/main --require-plan` | passed (98 linhas, 12 tasks, revisão 2) | EV-02 |
| `check:complexity` | not applicable — `scripts/check-complexity.mjs` não cobre `apps/crew` nem `scripts/` (lacuna AV-09) | — |
| AV-08 `pnpm --filter @stardust/crew run eval -- …/e2e-tester.test.ts` | pending | precisa de chaves reais e staging |

## Warnings and findings

- ACH-01 (bloqueante) — nenhum lançamento do Chromium ativava o sandbox. O código agora o ativa (testes unitários). EV-10 mostrou que ele não inicia no seccomp padrão do Docker (R-01); o usuário decidiu por um perfil seccomp customizado (DT-14, Spec revisão 2) e AV-05 passou com ele. Resta aplicá-lo no Coolify (MV-02).
- ACH-02 — sem margem entre o orçamento de casos e o prazo do App; corrigido (margem de 60 s com teste de fronteira).
- ACH-03 — truncamento antes da redação; corrigido (redação antes do corte, com teste).
- ACH-04 — mapa de segredos por run podia vazar em cancelamento; corrigido (segredos no RequestContext do run).
- ACH-05 — stop do trap de saída com retentativas além do tempo de vida do job; corrigido (tentativa única de 5 s no abort).
- ACH-06 — evaluation.md desatualizada; corrigido neste checkpoint.
- ACH-08 — plano com 0 casos era rejeitado (`invalid_plan`) quando todos os requisitos eram `não_aplicável`; corrigido (Spec revisão 3, teste do workflow).
- ACH-09 — scorers do eval deixavam passar uma execução inteira `bloqueado` por ambiente; endurecidos, e o log do eval agora mostra causa e sugestão de cada caso não-`passou`.
- ACH-10 (aberto, fora do código) — o Server de staging está desabilitado no Coolify; sem ele nenhum caso `explorer` roda (AV-08, MV-01 e a release real). Além disso, o gate de saúde do workflow e do helper só consulta a raiz da Web (200 mesmo com a API fora) e não detectaria isso.
- ACH-07 — somente `browser_navigate` é restrito à origem do staging (aceito pela Spec, DT-07); registrado como limitação conhecida em `crew-app-rules.md` e `tooling.md`.

## Preventive analysis of findings

| Finding | Cause | Preventive action/document | State |
| ------- | ----- | -------------------------- | ----- |
| ACH-01 | Playwright e o MCP assumem sandbox desligado no Linux sem canal; o smoke de AV-05 usou um launch avulso | regra em `crew-app-rules.md`: afirmar o sandbox na chamada de launch e provar pelos caminhos reais | completed (docs e EV-10) |
| ACH-02..ACH-05 | detalhes de borda do workflow e do caller | corrigidos com testes; sem regra nova | completed |
| ACH-07 | limitação conhecida da ferramenta | documentada | completed |

## Decisions

- Plano com 3 Builders (`builder_runtime`, `builder_agent`, `builder_delivery`) e T1 `Direct`, conforme o limite definido pelo usuário; T12 iniciou antes de T7 (dependência apenas documental, registrada em `Notes`).
- R-02: o `mastra build` só instala externals que enxerga em imports estáticos; foi adicionado `import '@playwright/mcp'` em `browser-session.ts` (tree-shaken do bundle, sem custo no boot). Uma primeira tentativa com import JSON quebrou o boot (`ERR_IMPORT_ATTRIBUTE_MISSING`) e foi descartada. Sem mudança no Dockerfile além da linha do mapa.
- A revisão 2 da Spec (perfil seccomp, DT-14/R-07) foi decidida pelo usuário e não passou por nova rodada do Spec Reviewer; o Implementation Reviewer (rodada 2) a conferiu contra o código e a documentação.
- Q11a reaberta (R-01): perfil seccomp customizado em vez de `--no-sandbox` (DT-14, Spec revisão 2; decisão do usuário em 2026-11-22). O Crew só funciona em produção com o perfil aplicado no Coolify (R-07, MV-02).
- O `cli.js` do `@playwright/mcp` não é subpath exportado: resolução via diretório do `package.json` (documentado).
- Arquivos fora do mapa da Spec (checker os ignora): `constants/structuring-models-key.ts`, `structuring-provider-options.ts`, `executor-provider-options.ts`, `usage-recorder-key.ts`, `types/e2e-eval-ground-truth.ts`. Seguem nomes internos sem alterar o Contrato; ficam registrados aqui.
- Mudanças fora do Plano original pedidas pelo usuário: coluna `Parallel with` e limite de 3 Builders em `plan-spec-prompt.md` e `sdd.md`.

## Lessons learned

- Um contrato "sandbox ligado" precisa ser afirmado na chamada de launch; um smoke com launch avulso não prova o caminho de produção.
- `mastra build` só descobre externals por imports estáticos; um `require.resolve` em runtime não basta.

## Documentation alignment

- Spec: aligned (arquivos extras registrados em Decisions)
- Rules/Architecture/Overview: aligned (T12; `crew-app-rules.md` atualizada com a regra do sandbox)

## Handoff

- Spec revision and branch/candidate: `2`, `chore/crew-e2e-tester`, base `8e42b51af`, sem commit
- Criteria verified / unverified: verificados por automação todos exceto CA-17 (parcial, falta MV-01), CA-21 (parcial, falta MV-03), CA-24 (AV-08) e CA-25 (MV-01); CA-23 passou (EV-10) e depende de aplicar o perfil no Coolify (MV-02)
- Interrupted or uncommitted paths and their ownership: todo o candidato está sem commit
- Latest reusable results and stale evidence: EV-02..EV-07 atuais; EV-05 anterior aos ajustes de ACH-01..05 (não afetado: o workflow é stub nesses testes); EV-08 substituído por EV-10 no que toca ao sandbox
- Processes/ports started by the task and cleanup: `crew-db` do compose parado; nenhuma imagem remanescente
- Specific blockers: ACH-10 (Server de staging desabilitado; ação do usuário no Coolify) bloqueia AV-08 e MV-01; MV-02 inclui instalar `seccomp-chromium.json` no host do Coolify (R-07); AV-08 e MV-01 precisam de `ANTHROPIC_API_KEY`, `CREW_E2E_EXPLORER_PASSWORD` (valor do staging) e `E2E_TESTER_API_KEY` no `.env.local` e staging saudável; MV-02 é ação do usuário
- Next action: concluir EV-10 (AV-05 pelos caminhos reais), nova rodada do Implementation Reviewer, depois AV-08 e MV-01

## Evidence log

- EV-01 — T1: `check:code` e `check:types` após as dependências e variáveis (2026-11-22).
- EV-02 — `check:spec-implementation --base origin/main --require-plan`: passed, 98 linhas e 12 tasks completed (Spec revisão 2).
- EV-03 — Crew `check:code`, `check:types`, `check:architecture`: passed.
- EV-04 — Crew `test:unit`: 11 arquivos, 173 testes passed (inclui app, middlewares, workflow, browser-session, trace-sanitizer).
- EV-05 — Crew `test:integration`: 9 arquivos, 40 testes passed com PostgreSQL de Testcontainers e migration 0001.
- EV-06 — `node --test` dos 3 scripts e `check-test-integrity.test.mjs`: 74 testes passed.
- EV-07 — `check:test-integrity --base origin/main`: PASSED.
- EV-08 — AV-05 (pré-ACH-01): build da imagem, usuário `node`, pacotes resolvidos de `/app`, `/health` 200. CORREÇÃO: o launch avulso da época usava o padrão do Playwright (`--no-sandbox`), então NÃO provou o sandbox; essa parte da evidência é inválida.
- EV-09 — AV-06: `git grep -n -i hermes` (fora de features/reports/CHANGELOG) e `git grep -n 'REQ-' documentation/infrastructure.md` vazios.
- EV-11 — AV-08 (2026-11-22, real: Anthropic, Chromium, staging). 1ª execução (4 datasets): 2 passaram, 2 falharam; galaxy (11 RPs) voltou todo `bloqueado`/`problema_de_teste_ou_ambiente` e passou nos scorers de forma vazia; backoffice falhou com `invalid_plan` (plano com 0 casos). Diagnóstico: o login no staging é impossível porque o Server de staging está desabilitado (503 do Cloudflare em `/health`; `infrastructure.md` o lista como desabilitado no Coolify); a Web responde 200 e o login mostra um toast sem mensagem. Não é seletor, credencial nem sandbox. Correções (ACH-08, ACH-09): plano com 0 casos aceito (Spec revisão 3) e scorers endurecidos (galaxy exige ao menos um RP decidido e nenhum bloqueio de ambiente; `bloqueado` só vale com causa esperada). 2ª execução (datasets baratos, com o staging fora): backoffice PASSOU (`não_aplicável`, sem navegador); planted e ambiguous FALHARAM corretamente (`bloqueado`/ambiente). Galaxy não foi reexecutado. CA-24 segue sem prova.
- EV-10 — AV-05 pelos caminhos reais de launch (2026-11-22). 1ª tentativa, perfil seccomp padrão: FALHOU (`No usable sandbox`, R-01). 2ª tentativa, com `apps/crew/seccomp-chromium.json` (DT-14, revisão 2): PASSOU — usuário `node`; MCP via `MCPClient` com os args exatos do `BrowserSession` (incluindo `--sandbox`) navegou para `about:blank` e gerou snapshot; 13 processos Chromium sem `--no-sandbox` nem `--disable-setuid-sandbox`; `chromium.launch({ chromiumSandbox: true })` do login abriu e fechou; `/health` 200 contra o `crew-db` local.

## Conclusion

- State: `in_progress`
- Next action: após habilitar o Server de staging: AV-08 completo (inclui galaxy, ~45 min) e MV-01; MV-02 e MV-03 são ações do usuário
