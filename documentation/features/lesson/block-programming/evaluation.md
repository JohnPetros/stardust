---
title: Questões e exemplos de programação em blocos na história — evaluation
spec: ./spec.md
plan: ./plan.md
spec_revision: 8
status: completed
base_commit: 8424b52985dee07ebe65db9121ba342dcfe60dc8
evaluated_commit: 0e5bf0e7d2e792c483a0e5cf29082938ae3c9c1c
last_updated_at: 2026-12-24
---

# Evaluation — Questões e exemplos de programação em blocos na história

## Evaluated scope

- Spec: `./spec.md` (revisão 8)
- Plan: `./plan.md`
- Base commit: `8424b52985dee07ebe65db9121ba342dcfe60dc8` (branch `feat/block-programming-questions`)
- Evaluated commit: `0e5bf0e7d2e792c483a0e5cf29082938ae3c9c1c`; EV-01–EV-23 foram medidas na árvore anterior à publicação e seguem válidas para o que as correções não tocaram

## Atribuições

| Task | Jornadas/RP | Fronteiras proibidas | Rule Pack | Saídas |
| --- | --- | --- | --- | --- |
| T1 | RP-01–RP-10 (domínio) | `apps/**`, `packages/lsp`, `packages/validation` | core-package, domain-objects-testing, use-cases-testing, code-conventions | AV-01, AV-02, AV-03 |
| T2, T3 | RP-05 | fora de `apps/web/package.json`, lockfile e `packages/lsp` | lsp-layer, delegua | AV-04, AV-11 |
| T4–T6 | RP-01, RP-09, JN-06 | `apps/web`, `apps/backoffice`, `packages/core` | database, server-application, rest-layer, validation-layer, server-routes-testing, story-writing | AV-05, AV-06, AV-10 |
| T7 | Q2 | fora de `apps/backoffice/src` | backoffice-application, ui-layer, widget-tests | AV-09 |
| T8–T11 | JN-01–JN-07 | `apps/server`, `apps/backoffice`, `packages/**` | web-application, ui-layer, widget-tests, rest-layer | AV-07 |
| T12, T13 | JN-01–JN-07 | — | web-app-routes-testing | AV-08, VV-01–VV-08 |

Referências de design: frames da matriz visual da Spec (Doop `StarDust`, página `📖 Lição`).

## Criteria evidence

| Criterion | Verification | Real evidence | Remaining work |
| --- | --- | --- | --- |
| CA-01 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-02 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-03 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-04 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-05 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-06 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-07 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-08 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-09 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-10 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-11 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-12 | Passed | EV-03, EV-05, EV-16; Implementation Reviewer 2ª passada | none |
| CA-13 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-14 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-15 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-16 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-17 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-18 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-19 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-20 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-21 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-22 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-23 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-24 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-25 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-26 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-27 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-28 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-29 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-30 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-31 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-32 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-33 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-34 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-35 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-36 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-37 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-38 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-39 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-40 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-41 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-42 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-43 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-44 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-45 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-46 | Passed | EV-12, EV-16, EV-17; Implementation Reviewer 2ª passada | none |
| CA-47 | Passed | EV-06, EV-13 (com a limitação do lottie-react); Implementation Reviewer | none |
| CA-48 | Passed | EV-06, EV-13 (com a limitação do lottie-react); Implementation Reviewer | none |
| CA-49 | Passed | EV-04, EV-10, EV-12; Implementation Reviewer | none |
| CA-50 | Passed | EV-04, EV-10, EV-12; Implementation Reviewer | none |
| CA-51 | Passed | EV-23; ausência de `blockly` em páginas sem blocos confirmada por import estático | none |
| CA-52 | Passed | Visual Reviewer 4ª passada `PASS` (revisão 7, estados com Saída); demais estados pela 3ª passada | none |

## Reviews

### Spec Reviewer

- Verdict: `clear`
- Revision: `2` (delta do molde `round`; revisão 1 já estava `clear`)
- Revisões 3–4: delta `clear`. Revisões 5–7 (pedidos do usuário e correção de achado): consistência conferida pelo Implementation Reviewer; Spec Reviewer não reativado.
- Scope: compatibilidade com Architecture e Rules
- Findings: none

### Implementation Reviewer

- Verdict: `PASS` (revisão 7, delta `Console`, brilho do banco e seed). Antes: `FAIL` no mesmo delta (revisão 6): saída longa cortada no `Console`, ID de divergência duplicado e matriz sem a exceção; corrigidos (EV-22). `PASS` no código na 2ª passada (revisão 3); `FAIL` na 1ª.
- Findings: `ACH-04` (bloqueante), `ACH-05` (não bloqueantes), matriz UI Layer Audit ausente (incluída abaixo)

#### UI Layer Audit (Reviewer; parcial)

| Widget | Resultado |
| --- | --- |
| BlockWorkspace, BlocklyCanvas, Console, BlockSceneCard, BlockExample | passed (`index.tsx`, View e hook lidos) |
| BlockQuestion | ACH-04, ACH-05 |
| StoryQuestion, StoryFooter, StudentAnswer, BlockQuestionSummary | passed |
| StoryBlock, LessonPage, LottieAnimation, TextBlockCard, BlockExampleDetails, BlockTypeBadge, QuizArranger, QuizBank, QuestionEditor | não relidos linha a linha; pendentes da 2ª passada |

### Visual Reviewer

- Verdict: `PASS` (4ª passada, revisão 7, estados com Saída). Antes nessa passada: `FAIL` por falta do ponto na mensagem de execução (F1) e captura de verificação sem o painel (F2), corrigidos. 3ª passada `PASS` na revisão 4. O painel aberto cobre blocos do exemplo, parte do banco no Desktop e categorias no Mobile (A1–A3, consequência de D28; fecha pela seta). Antes: `FAIL` (2ª passada, revisão 3).
- Findings: `ACH-06`; N1 (expressões aninhadas) e N2 (blocos booleanos arredondados) não bloqueantes, cobertos por D20

## Manual and visual inventory

Capturas em `/tmp/claude-1000/-home-petros-projects-stardust/de23c9c5-3780-421b-ac67-958d245f90e5/scratchpad/`.

| ID | Estado | Viewport | Frame Doop | Artefato | Resultado | Revisão |
| --- | --- | --- | --- | --- | --- | --- |
| VV-01 | exemplo de montagem | 1440×900 | 5oSmlWQMWe | captures/vv-01-example-assembly-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-01 | exemplo de montagem | 390×844 | VK8qT4EY62 | captures/vv-01-example-assembly-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-01 | executável antes de executar | 1440×900 | TJkXFaOSta | captures/vv-01-example-before-run-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-01 | executável antes de executar | 390×844 | euCgLYLgtZ | captures/vv-01-example-before-run-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-01 | executável executado | 1440×900 | w95zEs9G-P | captures/vv-01-example-run-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-01 | executável executado | 390×844 | AcJujFmdNc | captures/vv-01-example-run-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | montagem em andamento | 1440×900 | BaGmq6mUp5 | captures/vv-02-assembly-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | montagem em andamento | 390×844 | C4kZSSDdeR | captures/vv-02-assembly-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | blocos soltos | 1440×900 | Ossy81EPIc | captures/vv-02-loose-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | blocos soltos | 390×844 | MYnJfqwV30 | captures/vv-02-loose-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | limites e campos fixos | 1440×900 | RYYs-YPjHj | captures/vv-02-limits-and-locked-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | limites e campos fixos | 390×844 | HRpb-7sm6m | captures/vv-02-limits-and-locked-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | banco aberto | 390×844 | KfZu-f5eFf | captures/vv-02-bank-open-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-02 | textos longos | 390×844 | XuZM-bp86M | captures/vv-02-long-texts-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-03 | execução verificando | 1440×900 | 0q1fSYG7xy | captures/vv-03-execution-verifying-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-03 | execução verificando | 390×844 | Iygrpx3tQf | captures/vv-03-execution-verifying-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | montagem aprovada | 1440×900 | 3oPtMyHtr9 | captures/vv-04-assembly-approved-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | montagem aprovada | 390×844 | vpPCgt9Wm8 | captures/vv-04-assembly-approved-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | montagem reprovada | 1440×900 | B4vinCIohc | captures/vv-04-assembly-rejected-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | montagem reprovada | 390×844 | A-fiEfXZNv | captures/vv-04-assembly-rejected-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | execução aprovada | 1440×900 | cIf8Y_ZvZF | captures/vv-04-execution-approved-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | execução aprovada | 390×844 | FoXSKKbG4J | captures/vv-04-execution-approved-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | execução reprovada | 1440×900 | MmHLOYb48F | captures/vv-04-execution-rejected-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-04 | execução reprovada | 390×844 | HR408bmGZH | captures/vv-04-execution-rejected-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | executado | 1440×900 | NwMVoEUeVo | captures/vv-05-execution-run-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | executado | 390×844 | KwBJ8ynAD4 | captures/vv-05-execution-run-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | cena reagindo | 1440×900 | C5FtREGlMi | captures/vv-05-scene-reacting-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | cena reagindo | 390×844 | xU5m63xzwj | captures/vv-05-scene-reacting-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | erro do programa | 1440×900 | mlnc7mrXCx | captures/vv-05-program-error-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | erro do programa | 390×844 | HOFLm3ZyS2 | captures/vv-05-program-error-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | erro na verificação | 1440×900 | HZgk5Jj767 | captures/vv-05-verification-error-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-05 | erro na verificação | 390×844 | I0XTcojl3Q | captures/vv-05-verification-error-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-06 | falha ao salvar | 1440×900 | JRBmCEbqdp | captures/vv-06-save-failure-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-06 | falha ao salvar | 390×844 | Iaw8XxEGy0 | captures/vv-06-save-failure-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-06 | falha técnica | 1440×900 | s6-5hTAVr8 | captures/vv-06-technical-failure-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-06 | falha técnica | 390×844 | 0c1_Icm2Ws | captures/vv-06-technical-failure-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-06 | aguardando a cena | 1440×900 | YaiETj1dy5 | captures/vv-06-waiting-scene-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-06 | aguardando a cena | 390×844 | BVYaFlsp6T | captures/vv-06-waiting-scene-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-07 | aba Código | 1440×900 | t0Bw5zL_0j | captures/vv-07-code-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-07 | aba Código | 390×844 | QiYxR8kGXE | captures/vv-07-code-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-07 | histórico | 1440×900 | ZBoBoQ1cUg | captures/vv-07-history-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-07 | histórico | 390×844 | fPODcTHRdP | captures/vv-07-history-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-07 | diálogo de restauração | 1440×900 | VfKvs0OgiL | captures/vv-07-restore-dialog-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-08 | catálogo 28 tipos (capturas -1..N) | 1440×900 | D8Pe2UO-iA | captures/vv-08-catalog-1-desktop.png, captures/vv-08-catalog-2-desktop.png, captures/vv-08-catalog-3-desktop.png, captures/vv-08-catalog-4-desktop.png | match ou adaptação aprovada (3ª passada) | PASS |
| VV-08 | catálogo 28 tipos (capturas -1..N) | 390×844 | D8Pe2UO-iA | captures/vv-08-catalog-1-mobile.png, captures/vv-08-catalog-2-mobile.png, captures/vv-08-catalog-3-mobile.png, captures/vv-08-catalog-4-mobile.png, captures/vv-08-catalog-5-mobile.png, captures/vv-08-catalog-6-mobile.png, captures/vv-08-catalog-7-mobile.png | match ou adaptação aprovada (3ª passada) | PASS |
| MV-01 | jornada manual | conforme Spec | — | scratchpad/mv/ | passed (EV-12) | — |
| MV-02 | jornada manual | conforme Spec | — | scratchpad/mv/ | passed com limitação (EV-13) | — |

## Sensors and preflight

| Command | State | Evidence |
| --- | --- | --- |
| `check:web-quality --route lesson` (base, antes da primeira edição) | Passed | EV-01 |

- **EV-01** (2026-12-21, commit base, build de produção, Server em `:3334`, seed local): mobile performance 77, a11y 96, best practices 96, LCP 2874 ms, TBT 679 ms, CLS 0; desktop 98, 96, 100, 666 ms, 47 ms, 0. Todos os mínimos atingidos. A opção `--seed` citada em AV-12 não existe no script; as credenciais vêm de `export-web-app-e2e-env.mjs --seed`.
- **EV-03** (T1, working tree): 11 suítes e 235 testes de Core passam; mutação 100% nos dois casos de uso; `check:code`, `check:types`, `check:architecture`, `check:complexity` (só avisos novos) e build do Core passam (relato do Builder).
- **EV-04** (T6): `node --test` de `seed-database` e `seed-staging-assets`, 19/19; textos e questões do seed aceitos por `TextBlock.create` e `QuestionFactory.produce`.
- **EV-05** (T3–T5, relato do Builder): `test:hono` em 10 arquivos de rotas de lição, 107/107; `@stardust/lsp` `test:unit` 32/32 (28 moldes); controller 1/1; `check:types`, `check:code`, `check:complexity` de server, validation e lsp e `check:architecture` passam. `db:generate` exige o nome sem `--`. As suítes de rota apagam dados do seed local: rodar `db:seed` antes da validação manual.
- **EV-06** (T7 + ajuste de Core): Backoffice 12 suítes, 40 testes; Core `src/lesson` 33 suítes, 319 testes; `check:types` do Core passa.
- **EV-07** (T8–T11, relato do Builder): AV-07 com 26 suítes e 318 testes; `src/ui/lesson`, `src/ui/space` e `Animation` com 84 suítes e 689 testes; `check:types`, `check:code`, `check:complexity` da Web e `check:architecture` passam. `apps/web/.env.testing` não existe no worktree: os valores do workflow de CI foram exportados no shell.
- **EV-08** (T12, relato do Builder): Playwright `lesson-block-programming.page.test.ts` + `lesson.page.test.ts`, 55/55 (38 + 17); Jest `src/ui/lesson`, `src/ui/space`, `Animation` 84 suítes, 693/693; `check:types`, `check:code`, `check:complexity` e `check:architecture` passam. 53 capturas em `scratchpad/captures/`.
- **EV-09** (integrado): `check:spec-implementation --require-plan` PASSED (falhou antes por `LessonPageView.test.tsx` sem mudança; teste adicionado, 10/10); `check:architecture` e `check:test-integrity` PASSED; build do Core passa.
- **EV-10** (`check:changed`): Core 235, LSP, Web 318 e Backoffice 51 testes, tipos, arquitetura, integridade e scripts passam; mutação dos casos de uso 89,80% (0 alvo novo abaixo de 70%). Falhas preservadas: lint (1 erro de formatação em `seed-staging-assets.test.mjs`, corrigido; 19/19), 5 suítes unitárias do Server sem env (com env: 5 suítes, 20/20) e 7 jornadas Playwright sob carga (suíte isolada: 38/38; espera do editor elevada para 20 s).
- **EV-11** (qualidade web, 1ª medida final, carga da máquina ~9 por outro projeto): mobile performance 68, a11y 96, BP 96, LCP 3379 ms, TBT 1136 ms (limite 1000, FALHOU), CLS 0,001; desktop 97/96/100, LCP 690, TBT 85. Nova medida pendente.
- **EV-12** (MV-01, stack local real, 1440×900 e 390×844, conta de aluno do seed): os 7 passos passam; `GET` da tentativa 200, `PUT block-drafts` 204, `POST approved-answers` 200, `PATCH continuation` 200, Lotties 200; rascunho restaurado após recarregar; painel reage com `45`. Console: 404 de `panda-de-oculos.jpg` (ACH-03, corrigido) e erro de hidratação mobile no `LessonHeader`, sem mudança nesta entrega.
- **EV-13** (MV-02, Backoffice desktop): `PUT` de textos e questões 200, dados de blocos inalterados, ordens restauradas. Limitação: as páginas de história e quiz do Backoffice quebram no dev server por `lottie-react` UMD (arquivos sem mudança nesta entrega); a verificação usou uma reescrita do arquivo servido só no navegador de teste.
- **EV-14** (qualidade web, 2ª medida, menor carga): mobile 79/96/96, LCP 2283 ms, TBT 725 ms, CLS 0,001; desktop 98/96/100, LCP 664 ms, TBT 42 ms: PASSED (baseline EV-01: TBT 679 ms).
- **EV-15** (correções ACH-04/05/06, relato do Builder): Playwright dos dois arquivos de lição 57/57; AV-07 29 suítes, 349/349; `src/ui/lesson`, `src/ui/space`, `Animation` 87 suítes, 720/720; `check:types`, `check:code` (0 erros), `check:complexity`, `check:architecture` passam. 57 capturas novas (antes de um refactor não visual).
- **EV-16** (2ª correção visual, relato do Builder): Playwright dos dois arquivos 57/57; AV-07 30 suítes, 354/354; 88 suítes, 725/725; `check:types`, `check:code` (0 erros), `check:complexity`, `check:architecture` passam. 91 capturas regeneradas. Bug real corrigido: cena que falhou ao carregar liberava Verificar após Executar (CA-43).
- **EV-17** (árvore final): `check:changed` com tipos, arquitetura, integridade, scripts e testes de Core/LSP/Web/Backoffice; mutação 89,80%. Falhas preservadas e corrigidas: 3 arquivos sem formatação; 1 jornada com seletor ambíguo (região ARIA do Blockly); 5 suítes do Server sem env (20/20 com env). Depois: `check:code` ok nos 6 workspaces, Core 319/319, scripts 19/19, Playwright de lição 57/57.
- **EV-18** (qualidade web, árvore final, outro projeto rodando testes, load 4–16): TBT mobile 1377 / 1272 / 1163 ms (limite 1000); TBT desktop 124 / 88 / 508 ms (limite 200). Demais métricas passam. Nenhum import estático de `blockly` fora de `BlocklyCanvas/` e a tentativa medida está na posição 0.
- **EV-19** (árvore final, máquina ociosa, load inicial 0,16): `check:web-quality --route lesson` passa. Mobile 73/96/96, LCP 2315, TBT 959 (limite 1000; margem de 41 ms), CLS 0,001. Desktop 98/96/100, LCP 676, TBT 63, CLS 0. O TBT mobile base era 679 ms e o de EV-14, 725 ms.
- **EV-20** (revisão 5, `Console` padrão): unit de lição e `Console` 500/500; `check:types` e `check:code` da Web passam; Playwright dos dois arquivos de lição 57/57 com capturas (antes de reduzir `CONSOLE_HEIGHT` de 200 para 150). Capturas de `vv-01-example-run` Desktop e `vv-05-program-error` Mobile inspecionadas pela task principal; sem nova passagem dos Reviewers. A qualidade web (EV-19) não foi medida de novo. Spec Reviewer não reativado para este delta.
- **EV-21** (revisão 6): exemplo da posição 4 executável no seed e no banco local (atualizado por SQL, sem reseed); testes de seed 19/19; preflight reexecutado.
- **EV-22** (revisão 7, árvore final): `check:changed` passa em lint, complexidade, tipos, arquitetura, integridade, scripts, Core, LSP, Web, Backoffice e Playwright; 5 suítes do Server falham só sem env (20/20 com env); mutação 89,80%. Unit de lição, `Console` e desafios 681/681; jornadas de blocos 40/40 e `lesson.page` 17/17; após o ponto final na mensagem, `BlockWorkspace` 122/122 e blocos 40/40.
- **EV-23** (árvore final, revisão 7): `check:web-quality --route lesson` passa com a máquina ociosa (load inicial 0,89). Mobile 73/96/96, LCP 3201, TBT 759, CLS 0,001; Desktop 99/96/100, LCP 506, TBT 45. Antes, com outro projeto rodando testes, falhou no TBT mobile (1236).
- **EV-24** (revisão 8, correção pós-publicação `a8fb986`): o `UPDATE` do rascunho exige que a questão ainda seja a posição atual. `SaveStoryAttemptBlockDraftRoute` 17/17 no banco local; sem a guarda, o caso novo falha (16/17).
- **EV-25** (revisão 8, `6185503` e `0e5bf0e`): `Console` limitado às últimas 200 linhas e encaixes rotulados só em eventos que mudam blocos ou abrem o banco. Jest de `BlockWorkspace`, `BlocklyCanvas`, `blockShapes`, `BlockQuestion` e `BlockExample` 180/180; `useBlocklyCanvas` 13/13 após o último teste; tipos, lint e complexidade passam. Playwright completo: 180 passam e 2 falham (`assistant-history` e `galaxies`, fora das lições, não investigados localmente); jornadas de blocos 40/40.
- **EV-02** (preparo do ambiente, falhas preservadas): a imagem fixada do MinIO responde 401 em quay.io (usado o container local `stardust-minio-tmp`); o reset local não limpava um default privilege e `db:migrate` falhava (restaurado só no banco local); a conta de aluno do seed não tem planeta aberto e a lição dava 404 (planeta Aurora aberto no banco local); `apps/server/.env.local` e `apps/web/.env.local` usam a porta 3333 (sobrescrita para 3334 por variável de ambiente).

## Warnings and findings

- `ACH-09` — revisão do PR: rascunho podia ser gravado depois da aprovação da questão (leitura e escrita sem guarda). Corrigido (EV-24). Estado: resolvido.
- `ACH-10` — revisão do PR: rotulagem dos encaixes forçava layout em todo evento do workspace. Corrigido (EV-25). Estado: resolvido.
- `ACH-11` — revisão do PR: o `Console` desenhava todas as linhas do programa. Limite de 200 linhas; Spec na revisão 8 (EV-25). Estado: resolvido.
- `ACH-12` — revisão do PR: hook de action do rascunho sem teste próprio. Sem mudança: `widget-tests-rules.md` veda teste dedicado; `useBlockQuestion` e as jornadas de 500 e 409 cobrem o comportamento. O ramo que rotula o banco ao abrir ganhou teste. Estado: resolvido.
- `ACH-08` — bloco esgotado do banco ficava todo amarelo ao passar o ponteiro: o estilo que mantém a cor do bloco também preenchia o contorno de seleção do Blockly. Corrigido em `blockTheme.ts`; conferido no navegador, `BlockWorkspace` 122/122, `check:code` e `check:types`. Estado: resolvido.
- `ACH-07` — CA-51: a última medida de qualidade web falha no TBT mobile. A variação com a carga (desktop de 42 a 508 ms com o mesmo código) indica ambiente, mas não está provado. Resolvido por EV-19 (medida em máquina ociosa). Risco residual: margem pequena no TBT mobile; o CI mede de novo.
- `ACH-06` — Visual Reviewer: B1 blocos cortados no mobile; B2 banco cobre o programa em execução·verificando; B3 valor da cena sobre a linha do painel; B4 sem aviso nem trava enquanto a cena reage; B5 aba Código; B6 espaços do catálogo; B7 capturas do catálogo incompletas; m1–m5. Verificado na 3ª passada do Visual Reviewer. Estado: resolvido.
- `ACH-04` — CA-27/CA-35: com a resposta já julgada, falha técnica no Executar ou falha ao salvar o rascunho não mostra aviso, e a Saída não mostra a execução (`useBlockQuestion.ts`, `getStatus`). Verificado na 2ª passada do Implementation Reviewer. Estado: resolvido.
- `ACH-05` — não bloqueantes: lógica no Entry Point de `BlockQuestion`; exceção do Blockly sem aviso técnico; número não finito ignorado em silêncio; exemplo não cede o quadro antes de executar; CA-14 sem teste de inserir bloco esgotado; CA-28 sem teste de Restaurar com aviso de erro. Verificado na 2ª passada do Implementation Reviewer. Estado: resolvido.
- `ACH-03` — a história de demonstração apontava para `panda-de-oculos.jpg`, ausente no storage local; trocada por `panda-olhando-computador.jpg`. Estado: resolvido.
- `ACH-02` — os frames `montagem · verificando` (VV-03, Desktop e Mobile) não são alcançáveis: a verificação de montagem é síncrona no cliente. Resolvido: usuário aprovou remover as duas capturas; Spec na revisão 3. Estado: resolvido.
- `ACH-01` — o molde `arredondar(‹value›)` do catálogo não executa no Delégua 1.25.1 (`Argumento casasDecimais é obrigatório`); `arredondar(‹value›, 0)` executa. Pela Spec, a troca do molde é mudança de Contract e precisa de decisão do usuário. Resolvido: usuário aprovou `arredondar(‹value›, 0)`; Spec na revisão 2, template e teste corrigidos (37/37). Estado: resolvido.

## Preventive analysis of findings

| Finding | Cause | Preventive action/document | State |
| --- | --- | --- | --- |
| ACH-09 | Regra conferida numa leitura anterior à escrita | Anti-padrão candidato para `database-layer-rules.md` via `register-antipattern` | adiado (mudança de Rule pede aprovação) |
| ACH-10, ACH-11 | Custo por evento e por linha não exercitado pelos sensores | Não aplicável: detalhe local, coberto por teste | resolvido |
| ACH-12 | Revisor automático desconhecia a regra de testes | Não aplicável: a Rule já é clara | resolvido |

## Decisions

- T1 delegada a um Builder (Core) e T3 reatribuída ao `builder_server` para preservar o contexto da task principal.
- Três arquivos fora do mapa de paths, necessários para compilar e ligar as props: `pages/Lesson/index.tsx` (a Spec o marca como sem mudança), `Animation/tests/mocks/animationRefMock.ts` e `SpaceContext/tests/useSpaceContextProvider.test.ts`. Ajuste interno, sem mudança de Contract.
- Cores das categorias de blocos sem token no repositório: os valores do canvas ficam em `blockTheme.ts`.
- Rótulos de erro do Core alinhados aos visíveis: ler entrada, alterar, negar, booleano.
- `blockly/blockRenderer.ts` e seu teste também fora do mapa (renderer para a largura dos encaixes).
- Helpers fora do mapa de paths: `useBlockQuestionWidget.ts`, `blockly/fitBlocks.ts`, `getCodeLines.ts` e seus testes (ACH-05/06); posicionamento interno, sem mudança de Contract.
- Core copia DTOs por JSON em vez de `structuredClone`, ausente no jsdom dos testes das apps.

## Lessons learned

| Lição | Origem | Ação |
| --- | --- | --- |
| Blockly cria a própria região `role="status"`; localizar o estado do cabeçalho pelo texto | EV-17 | No change: detalhe local do teste |
| A medida de TBT varia com a carga da máquina; medir com ela ociosa | ACH-07, EV-18, EV-19 | No change: limitação de ambiente, registrada aqui |
| A conferência visual encontrou um bug real que os testes não cobriam (cena que falhou liberava Verificar) | EV-16 | No change: coberto por teste na correção |

## Documentation alignment

- Spec: aligned
- Rules/Architecture/Overview: aligned (T13: architecture, infrastructure, tooling)

## Handoff

- Spec revision and branch/candidate: 8; entrega em `feat/block-programming-core` (#731), que recebeu o #732; os documentos anteriores entraram pelo #733; o #730 foi fechado
- Criteria verified / unverified: CA-01–CA-52 / nenhum
- Interrupted or uncommitted paths and their ownership: nenhum
- Latest reusable results and stale evidence: EV-22–EV-25; EV-18 superada por EV-19. EV-23 (qualidade web) não foi medida de novo após ACH-10 e ACH-11
- Processes/ports started by the task and cleanup: containers `stardust-*` parados
- Specific blockers: none
- Next action: merge do #731

## Conclusion

- State: `completed`
- Next action: merge do #731
