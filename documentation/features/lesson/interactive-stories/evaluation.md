---
title: Histórias interativas com sequência única e tentativa na conta — evaluation
spec: ./spec.md
plan: ./plan.md
spec_revision: 4
status: ready
base_commit: 66065c95f2ceaeb75f603dfdbb64e2455cc703f7
evaluated_commit: 66065c95f2ceaeb75f603dfdbb64e2455cc703f7
last_updated_at: 2026-12-15
---

# Evaluation — Histórias interativas

## Evaluated scope

- Spec: `./spec.md`
- Plan: `./plan.md`
- Base commit: `66065c95f2ceaeb75f603dfdbb64e2455cc703f7` (`origin/main`, inclui o PR #721)
- Evaluated commit: árvore de trabalho não commitada no branch `feat/interactive-stories`
- Issue #720; PRD `documentation/prds/lesson/lesson-page-prd.md` (RP-01, RP-02, RP-04–RP-09; JN-01–JN-06)

## Assignments

Builder, paths e RF/CA de cada task vêm do `plan.md`. Proibido para todo Builder: `spec.md`, `plan.md`,
`evaluation.md`, PRDs, Rules, canvas Doop e qualquer path fora das linhas da task; sem commit, stash ou
troca de branch.

| Task | Rule Pack | Referências de design | Exits |
| --- | --- | --- | --- |
| T1 | core-package, code-conventions, domain-objects-testing, use-cases-testing | — | AV-01, AV-02, AV-03, AV-04 |
| T2 | ui-layer, code-conventions | — | typecheck integrado (AV-10) |
| T3 | ui-layer, `documentation/design.md` | tokens `--color-story-*` | VV-01–VV-06 |
| T4–T6 | database, server-application, validation-layer, rest-layer, handlers-testing, server-routes-testing, backoffice-application, code-conventions | — | AV-05, AV-06, AV-10 |
| T7–T12 | ui-layer, widget-tests, web-application, rpc-layer, rest-layer, handlers-testing, code-conventions | frames da matriz visual da Spec | AV-07, AV-08 |
| T13–T14 | ui-layer, web-application, web-app-routes-testing, widget-tests | frames da matriz visual da Spec | AV-07–AV-11, MV-01, VV-01–VV-07 |

## Baseline facts

- CodeGraph não está disponível nesta sessão; a exploração usa leitura e busca locais.
- A dependência externa de AV-11 (Q15) foi integrada pelo PR #721, presente no commit base.

## Criteria evidence

| Criterion | Verification | Real evidence | Remaining work |
| --- | --- | --- | --- |
| CA-01 | Passed | EV-01 | — |
| CA-02 | Passed | EV-01 | — |
| CA-03 | Passed | EV-01, EV-06 | — |
| CA-04 | Passed | EV-01, EV-06 | — |
| CA-05 | Passed | EV-05, EV-06 | — |
| CA-06 | Passed | EV-06 | — |
| CA-07 | Passed | EV-01, EV-06 | — |
| CA-08 | Passed | EV-01, EV-06 | — |
| CA-09 | Passed | EV-01, EV-06 | — |
| CA-10 | Passed | EV-01, EV-06 | — |
| CA-11 | Passed | EV-06 | — |
| CA-12 | Passed | EV-01, EV-06 | — |
| CA-13 | Passed | EV-06 | — |
| CA-14 | Passed | EV-01, EV-06 | — |
| CA-15 | Passed | EV-18, EV-19, EV-26, EV-29 | VV aprovados na 3ª rodada (EV-29) |
| CA-16 | Passed | EV-18, EV-19, EV-20 | — |
| CA-17 | Passed | EV-18, EV-26, EV-29 | VV aprovados na 3ª rodada (EV-29) |
| CA-18 | Passed | EV-18, EV-19, EV-20, EV-29 | VV aprovados na 3ª rodada (EV-29) |
| CA-19 | Passed | EV-18, EV-19 | — |
| CA-20 | Passed | EV-18, EV-19, EV-20, EV-29 | VV aprovados na 3ª rodada (EV-29) |
| CA-21 | Passed | EV-18, EV-19, EV-29 | VV aprovados na 3ª rodada (EV-29) |
| CA-22 | Passed | EV-18, EV-19, EV-20 | — |
| CA-23 | Passed | EV-18, EV-19 | — |
| CA-24 | Passed | EV-18 | — |
| CA-25 | Passed | EV-18 | — |
| CA-26 | Passed | EV-18 | — |
| CA-27 | Passed | EV-18 | — |
| CA-28 | Passed | EV-18, EV-26, EV-29 | VV-07 por código; sem captura (D7, D12), a captura vem com #614 |
| CA-29 | Passed | EV-18, EV-19, EV-29 | três botões do `CodeSnippet` global abaixo de 44 px no Mobile (D10, aceito) |
| CA-30 | Passed | EV-19, EV-26, EV-29 | VV aprovados na 3ª rodada (EV-29) |
| CA-31 | Passed | EV-19, EV-18 | — |
| CA-32 | Passed | EV-18, EV-26 | — |
| CA-33 | Passed | EV-18 | — |
| CA-34 | Passed | EV-21 | — |
| CA-35 | Passed | EV-07, EV-18 | — |
| CA-36 | Passed | EV-26 | `useFeedbackLayout.test.ts`: oculto em `/lesson/<estrela>`, visível em `/space` e `/lesson/ending` |
| CA-37 | Passed | EV-31, EV-32, EV-33 | `RestartStoryButtonView.test.tsx` (confirmar chama `onRestart`; cancelar não chama; desabilitado com `isBusy`), `useLessonPage.test.ts` (reinício de história em andamento, falha na releitura, segundo reinício ignorado), `LessonPageView.test.tsx` (desabilitado ao concluir), jornada de AV-09 (cancelar sem `DELETE`, confirmar com `DELETE`, energia 10, "0 de N") e MV-02 na stack real (persiste após recarregar, alvo de 44 px no Mobile) |
| CA-38 | Passed | EV-36, EV-39, EV-40, EV-42 | `useStoryHistory.test.ts` (marcador visível e oculto muda `isScrolled`; desconecta ao desmontar), `StoryHistoryView.test.tsx` (as classes da sombra só com `isScrolled`; o marcador é renderizado) e MV-03 (sem sombra no início; `::after` de 112 px depois da rolagem) |
| CA-39 | Passed | EV-40 | MV-03: o último `article` aos ~50/250/900 ms tem opacidade 0,00/0,35/1,00 e deslocamento de 16/10,3/0 px; sem teste de unidade do movimento (limite aceito na Spec) |
| CA-40 | Passed | EV-36, EV-38, EV-40 | `StoryFooterView.test.tsx` (nome da animação, `hasLoop` falso, ausente sem feedback) e MV-03: o rodapé de erro mostra o X em Lottie (captura `footer-danger-lottie.png`); o check foi visto em `vv-04-right-desktop.png` |
| CA-41 | Passed | EV-36 | `DragAndDropQuestionView.test.tsx` (sem `li li` nem `ul > ul`); AV-09 não chega a essa questão, então a ausência do erro no console do usuário não foi conferida |

## Reviews

### Spec Reviewer

- Verdict: `clear` na revisão 1 e, sobre a emenda, na 2ª rodada da revisão 2 (EV-28)
- Revision: `2`
- Scope: compatibilidade com Architecture e Rules; na revisão 2, só a emenda (Q17–Q19, CA-15, CA-17, CA-25, CA-33, CA-36, D8–D12, mapa de T15)
- Findings: 1ª rodada da revisão 2 com 3 bloqueios e 6 itens (ver EV-28), todos resolvidos; restam ajustes editoriais já aplicados

### Implementation Reviewer

- Verdict: `PASS` na 3ª rodada, sobre a revisão 2 (EV-27); a 1ª reprovou (EV-16) e a 2ª passou (EV-22)
- Revision: `2`
- Scope: candidato integrado e, na 3ª e na 2ª rodadas, as correções
- Findings: ACH-05 a ACH-10 e ACH-13 resolvidos; ACH-14 segue como limitação registrada; itens baixos: referências de evidência (ajustadas) e redação de CA-17 na Spec
- Revisão 3 (EV-33): `PASS` sem bloqueios; ACH-17 e ACH-18 corrigidos, ACH-19 aceito como limitação, ACH-20 resolvido. O reviewer só leu (sem Bash): as contagens de EV-31 e EV-32 são da task principal.

### Visual Reviewer

- Verdict: `PASS` na 3ª rodada (EV-29); a 1ª e a 2ª reprovaram (EV-17, EV-23)
- Revision: `2`
- Scope: todos os estados do inventário em Desktop e Mobile; VV-07 só por código (D7); MV-01 sem frame, não revisado
- Findings: ACH-12, ACH-15 e ACH-16 resolvidos; resta o ajuste de largura de texto dos botões do rodapé, coberto por D11

## Manual and visual inventory

| MV/VV | CA | Surface/route | State | Viewport | Doop frame | Candidate | Artifact | Observed result | Reviewer disposition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MV-01 | CA-16, CA-18, CA-20, CA-22 | `/lesson/logica-de-programacao` | história completa com retomada | 1440×900 | — | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/mv01/` | fluxo completo concluído até `/rewarding/star`; erros de console só de mídia (MinIO ausente) | não revisado: sem frame; a evidência é manual (EV-13, EV-20) | n/a |
| MV-02 | CA-37 | `/lesson/logica-de-programacao` (Web 3000, Server 3333) | botão "Recomeçar história" no cabeçalho: cancelar e confirmar | 1440×900 e 390×844 | — (D13: sem frame) | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures5/` (`header-desktop.png`, `confirm-desktop.png`, `header-mobile.png`) | com 18 de 30: cancelar manteve 18 de 30 sem chamar o Server; confirmar chamou `DELETE` 204 e `GET` 200 e mostrou "0 de 30" com energia 10, e a tela recarregada continuou em "0 de 30"; botão de 44×44 px no Mobile e de 32×32 px no Desktop, como os outros botões do cabeçalho; diálogo com o `AlertDialog` global; foco após confirmar cai no `body` (ACH-19) | não aplicável (sem frame; D13) |
| MV-03 | CA-38, CA-39, CA-40 | `/lesson/logica-de-programacao` (Web 3000, Server 3333) | recomeçar a história; "Continuar"; primeira questão errada; rolagem do histórico | 1440×900 | — (D14: sem frame) | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures5/footer-danger-lottie.png` | recomeçou em "0 de 30"; o bloco novo foi de opacidade 0 e 16 px abaixo para 1 e sem deslocamento em 0,9 s; o rodapé de erro mostrou o círculo vermelho com o X em Lottie e `svg` com 2 formas; o console ficou sem erros; sombra do título ausente no início e presente depois da rolagem (EV-39) | não aplicável (sem frame; D14) |
| VV-01 | CA-15, CA-17, CA-30 | `/lesson/[starSlug]` | leitura | 1440×900 | Leitura sem destaque / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-01-reading-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-01 | CA-15, CA-17, CA-30 | idem | leitura | 390×844 | Leitura sem destaque / Mobile | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-01-reading-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-02 | CA-18, CA-30 | idem | questão sem seleção | 1440×900 | Questão / sem seleção / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-02-unselected-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-02 | CA-18, CA-30 | idem | questão sem seleção | 390×844 | Questão / sem seleção / Mobile | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-02-unselected-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-02 | CA-18, CA-30 | idem | alternativa selecionada | 1440×900 | Questão / alternativa selecionada / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-02-selected-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-02 | CA-18, CA-30 | idem | alternativa selecionada | 390×844 | Questão / alternativa selecionada / Mobile | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-02-selected-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-03 | CA-18, CA-30 | idem | resposta incorreta | 1440×900 | Questão / resposta incorreta / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-03-wrong-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-03 | CA-18, CA-30 | idem | resposta incorreta | 390×844 | Questão / resposta incorreta / Mobile | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-03-wrong-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-03 | CA-18, CA-30 | idem | nova tentativa | 1440×900 | Questão / nova tentativa / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-03-new-choice-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-03 | CA-18, CA-30 | idem | nova tentativa | 390×844 | Questão / nova tentativa / Mobile | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-03-new-choice-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-04 | CA-18, CA-30 | idem | resposta correta | 1440×900 | Questão / resposta correta / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-04-right-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-04 | CA-18, CA-30 | idem | resposta correta | 390×844 | Questão / resposta correta / Mobile | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-04-right-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-05 | CA-20, CA-30 | idem | consulta no histórico | 1440×900 | Questão / consulta no histórico / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-05-history-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-05 | CA-20, CA-30 | idem | consulta no histórico | 390×844 | Questão / consulta no histórico / Mobile | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-05-history-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-06 | CA-21, CA-30 | idem | energia esgotada | 1440×900 | Diálogo de energia esgotada / Desktop | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-06-energy-desktop.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-06 | CA-21, CA-30 | idem | energia esgotada | 390×844 | sem frame (D6) | árvore de trabalho | `/tmp/claude-1000/-home-petros-projects-stardust/8f92a0d3-fb20-431f-9152-cacf56d0bf93/scratchpad/captures4/vv-06-energy-mobile.png` | aprovado na 3ª rodada; diferenças só as de D1–D12 | pass |
| VV-07 | CA-28 | idem | destaque atual e passado | Desktop e Mobile | 4 frames de destaque (só Doop, D7) | — | — | aprovado por código na 3ª rodada (geometria igual aos frames; D7, D12); sem captura, que fica para #614 | pass |

## Sensors and preflight

| Command | State | Evidence |
| --- | --- | --- |
| `pnpm run check:spec-implementation <spec> --plan-only` | passed | 212 paths, 14 tasks (kickoff) |
| EV-01 `pnpm --filter @stardust/core run test:unit -- src/lesson` (inclui AV-01, AV-02, AV-03) | passed | 24 suítes, 94 testes; 2026-12-14, árvore não commitada após T1 |
| EV-02 `pnpm --filter @stardust/core run test:mutation --files <6 casos de uso>` (AV-04) | passed | total 95,24% (60 mortos, 3 sobreviventes); mínimo por arquivo 90,91% |
| EV-03 `check:types`, `check:code`, `check:architecture` (@stardust/core) | passed | exit 0; arquitetura sem violações (827 módulos) |
| EV-04 `pnpm --filter @stardust/core run check:complexity` | passed | base `66065c95`; 3 avisos novos de volume de Halstead em `execute` dos casos de uso, não bloqueantes |
| EV-05 `test:unit` dos 7 arquivos de controller (AV-05), executado por `builder_server` | passed | 7 suítes, 9 testes; 2026-12-14 |
| EV-06 rotas de `lesson/story-attempts` no projeto `hono` (AV-06) | passed | 6 suítes, 54 testes; Supabase local com migration `0012` aplicada; 2026-12-14 |
| EV-07 `check:types`/`check:code` (server, validation, backoffice), `check:complexity` e `check:architecture` (server, backoffice), executado por `builder_server` | passed | exit 0; avisos não bloqueantes em `LessonRouter.registerRoutes` e `StoryAttemptRequests` |
| EV-08 `test:unit` das cinco pastas de questão (T7, T8), repetido pela task principal | passed | 22 suítes, 95 testes; 2026-12-14; sem comparação renderizada ainda |
| EV-09 `test:unit` da Web (AV-07: 3 arquivos; AV-08: `src/ui/lesson/widgets/pages/Lesson`) | passed | AV-07 3 suítes, 17 testes; AV-08 39 suítes, 204 testes; seleção ampla `ui/lesson` + `rpc` + `app/lesson` 46 suítes, 242 testes; 2026-12-14 |
| EV-10 `test:integration tests/lesson/pages/lesson.page.test.ts` (AV-09) | passed | 7 jornadas; 2026-12-14; 16 capturas em 1440×900 e 390×844; imagens do CDN substituídas por uma imagem local |
| EV-11 `check:code` e `check:types` (core, validation, server, web, backoffice), `check:complexity` nos cinco, `check:architecture`, `check:test-integrity` (AV-10) | passed | exit 0; backoffice com as variáveis públicas de CI; arquitetura sem violações (4046 módulos) |
| EV-12 `check:changed` | passed com ressalva | falhou só em 5 suítes do Server sem variáveis de ambiente; repetidas com o ambiente do Server: 5 suítes, 20 testes. Integração do Server (coberta por EV-06) e cobertura de linhas de Server e Web ficaram `SKIPPED`: o CI mede. Mutação dos casos de uso novos entre 90,91% e 100% |
| EV-13 MV-01 com Server e Web reais | passed | energia 10 → 9; retomada com resposta no histórico e energia 9; `PATCH continuation`, `POST incorrect-answers`, `approved-answers` e `completion` 200; recompensa exibida (50% de acerto) |
| EV-14 `check:web-quality --route lesson` (AV-11) | passed | Mobile 72/96/96, LCP 2731 ms, TBT 985 ms (máximo 1000), CLS 0; Desktop 98/96/96, LCP 599 ms, TBT 60 ms |
| EV-15 `check:spec-implementation <spec> --base 66065c95 --require-plan` | passed | 212 paths (124 criados, 62 modificados, 3 gerados, 23 removidos); 14 tasks concluídas |
| EV-16 Implementation Reviewer, 1ª rodada | failed | F1–F9; ver ACH-05–ACH-10, ACH-13, ACH-14 |
| EV-17 Visual Reviewer, 1ª rodada | failed | ver ACH-11 e ACH-12 |
| EV-18 após as correções: `test:unit` (`ui/lesson`, `app/lesson`, `rpc`, `Dialog`, `ui/global/hooks`), `check:types`, `check:code`, `check:complexity` da Web, `check:architecture`, `check:test-integrity`, `check:spec-implementation --require-plan` | passed | 59 suítes, 296 testes; arquitetura 4049 módulos; 212 paths; 2026-12-14 |
| EV-19 após as correções: AV-09 e capturas | passed | 7 jornadas em 1440×900, incluindo o foco devolvido após recomeçar; capturas móveis em rodada carregada a 390×844 em `scratchpad/captures3/` (a jornada de leitura falha nessa largura por exigir o contador, oculto no Mobile; suas capturas móveis vêm do redimensionamento) |
| EV-20 após as correções: MV-01 com Server e Web reais | passed | mesmo roteiro; `completion` 200, recompensa exibida e 0 linhas em `story_attempts` depois da conclusão |
| EV-21 após as correções: `check:web-quality --route lesson` | passed | Mobile 73/96/96, LCP 2436 ms, TBT 950 ms (máximo 1000), CLS 0; Desktop 98/96/96, LCP 559 ms, TBT 77 ms |
| EV-22 Implementation Reviewer, 2ª rodada | passed | bloqueios resolvidos; restam só itens baixos: CA-29 e referências (ajustados), falha da action (ACH-14), `CurrentQuestion` sem View própria (ressalva aceita) |
| EV-23 Visual Reviewer, 2ª rodada | failed | diferenças de ACH-12 e ACH-15 |
| EV-24 após ACH-15: `test:unit` das telas da lição, `check:types`, `check:code`, `check:complexity` da Web, `check:spec-implementation`, AV-09 e capturas móveis | passed | 40 suítes, 207 testes; 7 jornadas; EV-21 mantido (só classes CSS mudaram) |
| EV-25 Spec revisão 2: `check:spec-implementation --require-plan` | passed | 223 paths (130 criados, 67 modificados, 3 gerados, 23 removidos); 15 tasks concluídas |
| EV-26 após a revisão 2: `test:unit` (`ui/lesson`, `ui/reporting`, `ui/global/hooks`, `app/lesson`), `check:types`, `check:code`, `check:complexity` e `check:test-integrity` da Web, AV-09 e capturas | passed | 47 suítes, 249 testes (`ui/lesson`, `ui/reporting`, `app/lesson`; o teste dedicado de `useSecondsCounter` saiu por Rule); 7 jornadas; capturas em `scratchpad/captures3/`; EV-21 e EV-20 mantidos: mudaram só classes CSS, título de bloco e a visibilidade do botão de feedback, sem tocar a rota nem o fluxo de dados |
| EV-27 Implementation Reviewer, 3ª rodada (Spec revisão 2) | passed | sem bloqueios; itens baixos tratados |
| EV-28 Spec Reviewer sobre a emenda da revisão 2 | passed | 1ª rodada: 3 bloqueios (teste de hook global, CA-17, CA-36/AV-08) e itens médios, corrigidos; 2ª rodada: `clear`, com 4 ajustes editoriais aplicados |
| EV-29 Visual Reviewer, 3ª rodada | passed | todas as linhas do inventário aprovadas contra os frames exportados em `captures4/`; D11 e D12 aceitas; F4 (largura do texto do botão do rodapé) coberta por D11 |
| EV-30 após a 3ª rodada visual: `test:unit` (`ui/lesson`, `ui/reporting`, `app/lesson`), `check:types`, `check:code`, `check:complexity` (Web), `check:spec-implementation --require-plan`, `check:test-integrity`, AV-09 e capturas | passed | 47 suítes, 250 testes; 7 jornadas em 1440×900; 223 paths e 15 tasks; capturas móveis recarregadas a 390×844 (3 das 7 jornadas falham nessa largura só por exigirem o contador, ocultado no Mobile; as capturas foram feitas); `scroll-mt-4` e teste do cabeçalho sem planeta. Implementation Reviewer não repetido: mudanças só de classe CSS e de teste |

| EV-31 Spec revisão 3: `check:spec-implementation --require-plan` | passed | 229 paths (136 criados, 67 modificados, 3 gerados, 23 removidos); 15 tasks concluídas; entram `RestartStoryButton/` e `EnergyCounter/` (3 arquivos cada) |
| EV-32 após a revisão 3: `test:unit` (`ui/lesson`, `ui/reporting`, `app/lesson`), `check:types`, `check:code` (sem erros nos arquivos da entrega), `check:complexity` (Web, saída 0), `check:test-integrity`, AV-09 (`lesson.page.test.ts`) e MV-02 | passed | 49 suítes, 262 testes; 8 jornadas (a nova: "restarts the story from the header only after the confirmation"); MV-02 na stack real local (Web 3000, Server 3333, Supabase 54321, MinIO temporário em 9000) |
| EV-33 Implementation Reviewer, 4ª rodada (Spec revisão 3) | passed | sem bloqueios; 4 itens não bloqueantes tratados em ACH-17 a ACH-20 |
| EV-34 `check:code` da Web inteira | not applicable | falha por avisos e importações sem uso de `src/app/(home)/ranking/page.tsx` e outros arquivos fora da entrega (dívida anterior); o recorte `--diagnostic-level=error` de `src` e `tests` passa |
| EV-35 Spec Reviewer sobre a emenda da revisão 3 | passed | 1ª rodada: 2 bloqueios (CA-37 sem MV para recarregar e 44 px; D13 fora da matriz visual) e 6 itens não bloqueantes, todos corrigidos na Spec (MV-02, D13 em toda a matriz e nos VV, linha de matriz sem frame, `AlertDialog` na precedência, linhas de auditoria estrutural, Runtime Flow, CA-15, histórico, células de testes); `check:spec-implementation --require-plan` segue passando; sem segunda rodada |
| EV-36 Ajustes pós-revisão 3 (ACH-21 e ACH-22, antes da revisão 4): sem `mt-auto` no histórico (Q21), sombra do título só com rolagem, entrada animada dos blocos, check e X em Lottie no rodapé, `<li>` aninhado no banco do arrastar e soltar. `test:unit` (`ui/lesson`, `ui/reporting`, `app/lesson`, `ui/global/widgets/components/Animation`), `check:types`, `check:complexity` (Web), `check:code` com `--diagnostic-level=error` em `src` e `tests`, `check:test-integrity`, AV-09 | passed | 51 suítes, 276 testes; tipos e complexidade com saída 0; sem erros do Biome; `check:test-integrity` passou; 8 jornadas de `lesson.page.test.ts`, com a posição do primeiro bloco abaixo do título após reiniciar (Q21). O Implementation Reviewer não foi repetido (ver ACH-21) |
| EV-37 após os ajustes: `check:spec-implementation --require-plan` | passed | 229 paths e 15 tasks, iguais a EV-31; os dois JSON novos de `apps/web/public/lotties/` só entraram no mapa na revisão 4 (EV-40: 233 paths); antes disso apareciam entre os caminhos não relacionados ignorados |
| EV-38 rodapé em navegador real: check em Lottie | passed | captura de AV-09 (`vv-04-right-desktop.png`) mostra o círculo verde com o check ao fim da animação, em 48 px; o X em Lottie (`feedback-danger`) foi visto no rodapé de erro real em MV-03 (`footer-danger-lottie.png`, círculo vermelho com o X, `svg` com 2 formas, console sem erros). O render isolado dos dois arquivos falhou por erro do script de teste (não do ativo) e foi descartado |
| EV-39 sombra do título só ao rolar, em navegador real (Web 3000) | passed | no início o `::after` do título não tem sombra (`content: none`); depois de 9 avanços em "Continuar" o `::after` tem 112 px de altura; o teste de `useStoryHistory.test.ts` cobre o marcador (visível e oculto) |
| EV-40 Spec revisão 4: `test:unit` (`ui/lesson`, `ui/reporting`, `app/lesson`, `ui/global/widgets/components/Animation`), `check:types`, `check:spec-implementation --require-plan` e MV-03 | passed | testes novos de `StoryFooterView` (3) e de `DragAndDropQuestionView` (1); `check:spec-implementation`: 233 paths (138 criados, 69 modificados, 3 gerados, 23 removidos), 16 tasks concluídas, 233 rows; MV-03 na stack real local (veja o inventário) |
| EV-41 Spec Reviewer sobre a emenda da revisão 4 | passed | `clear`, sem bloqueios; 4 itens não bloqueantes corrigidos na Spec (D14 nas linhas de VV-01 e no alcance VV-01 a VV-07; passo de movimento reduzido em MV-03, conferido na stack real: com `reducedMotion` o bloco novo vai de opacidade 0 a 0,87 em ~480 ms com transformação `none`; assinatura de `useStoryHistory`); sem segunda rodada |
| EV-42 Implementation Reviewer sobre o delta da revisão 4 | passed | 1ª rodada: `needs-changes`, 2 itens (CA-38 sem teste de View; X Lottie sem prova de renderização) e 6 não bloqueantes. Corrigidos em ACH-23; não houve 2ª rodada do reviewer (leitura somente; a prova nova é de teste de unidade e de MV-03) |
| EV-43 após ACH-23: `test:unit` (`ui/lesson`, `ui/reporting`, `app/lesson`, `ui/global/widgets/components/Animation`), `check:code` (erros), `check:complexity`, `check:types` | passed | 51 suítes, 283 testes; sem erros do Biome; complexidade e tipos com saída 0 |

## Warnings and findings

| ID | Problem | Disposition |
| --- | --- | --- |
| ACH-01 | CA-15 pedia "3 de N" com continuação 2, contra a definição de progresso e CA-27. | corrigido na Spec revisão 2 (Q17); a implementação já mostrava "2 de N" |
| ACH-02 | A página nova não tocava os sons de acerto, erro e energia esgotada que a antiga tocava (o PRD manda preservar em RP-12). | corrigido em `useStoryFooter` e `useEnergyDepletedDialog`, com testes |
| ACH-03 | `StudentAnswer` mostrava a imagem da questão, ausente no frame. | corrigido |
| ACH-04 | `fetchLessonStoryAndQuestions` precisou desligar o cache para a retomada ler a tentativa atual; `lessonActions.ts` não está no mapa de paths. | lacuna do mapa; mudança mantida |
| ACH-05 | Falha ao ler a tentativa deixava a página em branco, porque `next-safe-action` converte o erro em `serverError` (CA-26). | corrigido: a página relança e o erro chega à fronteira do App Router |
| ACH-06 | Gravar o cookie de recompensa re-renderizava a rota e recriava a tentativa logo após a conclusão (CA-12); confirmado no banco local. | corrigido com `setCookieAndRedirect`; verificado em EV-20 |
| ACH-07 | Os segundos de uma história abandonada entravam no contador global e somavam no desafio seguinte. | corrigido: chave própria por estrela |
| ACH-08 | Desvios do Widget Pattern: hooks chamando contexto, lógica na View do diálogo, derivações no Entry Point do bloco, componente interno sem diretório. | corrigido |
| ACH-09 | O foco não voltava à página ao fechar o diálogo de energia e o botão de narração ficava abaixo de 44 px no Mobile (CA-29). | corrigido; os três botões do `CodeSnippet` global seguem menores que 44 px |
| ACH-10 | Faltava a auditoria de UI por widget. | corrigido (seção abaixo) |
| ACH-11 | Visual: enunciado encoberto pelo esmaecimento, título grande, peso do rodapé, botões do header abaixo de 44 px no Mobile, layout de destaque e altura do esmaecimento. | corrigido; aprovado no Visual Reviewer da 3ª rodada |
| ACH-12 | Visual: explicação sob "Resposta correta!", "Executar" no código da questão, escala global de 90,5% no Mobile e botões do `CodeSnippet` abaixo de 44 px; botão flutuante de feedback. | divergências D8–D10 aceitas na revisão 2 (Q19); botão de feedback oculto na página da história (Q18), com teste |
| ACH-13 | Títulos dos blocos `default` e `alert` não apareciam. | corrigido: `default`, `quote` e `alert` mostram o título (Q8, revisão 2), com teste |
| ACH-15 | Visual: pergunta colada no header no Mobile; no layout de destaque, título fixo indevido no Mobile e sem esmaecimento no topo do histórico. | corrigido; confirmado na 3ª rodada visual (EV-29) |
| ACH-16 | Visual, 3ª rodada: borda do bloco anterior sob o header no Mobile (margem de rolagem em px contra o `gap` em rem); `CodeSnippet` e `Button` globais diferentes dos frames; título no Mobile após o destaque, em que os dois frames se contradizem. | margem trocada por `scroll-mt-4` e recapturada; D11 e D12 registradas na Spec (decisão do orquestrador, a confirmar pelo usuário) |
| ACH-14 | Se a resposta da conclusão se perder depois de o Server aceitá-la, ou se a action de cookie e redirecionamento falhar, não há nova tentativa e a recompensa se perde (decorre do `404` sem tentativa). | limitação registrada, sem mudança de contrato nesta entrega; candidata a follow-up |
| ACH-17 | Reviewer, revisão 3: o botão do cabeçalho só era desabilitado por `isRestarting`; durante a conclusão, confirmar o diálogo não fazia nada e sem aviso. | corrigido: `LessonPageView` passa `isBusy` (reinício ou conclusão); Q20 e CA-37 dizem "recomeçar ou concluir"; teste em `LessonPageView.test.tsx`. "Continuar" não desabilita: o reinício espera a fila (`waitForWrites`) |
| ACH-18 | Reviewer, revisão 3: sem teste do reinício de uma história em andamento, da falha na releitura (`GET`) nem do segundo reinício durante o primeiro. | corrigido em `useLessonPage.test.ts` (3 testes) |
| ACH-19 | Reviewer, revisão 3: depois de confirmar, o foco cai no `body`, porque o gatilho está desabilitado enquanto o reinício corre (conferido em MV-02). | aceito como limitação de baixa gravidade: o `AlertDialog` global devolve o foco ao gatilho e não oferece `onCloseAutoFocus`; mudar isso é do componente global. Candidato a ajuste futuro |
| ACH-20 | Reviewer, revisão 3: `EnergyCounter` extraído do cabeçalho (limite de complexidade) sem prova de marcação idêntica. | resolvido: o JSX foi movido sem mudança de classes, a captura de MV-02 mostra o contador igual e o teste do cabeçalho segue pedindo "Energia" e o valor |
| ACH-21 | Pedidos do usuário após a revisão 3 (agora na Spec revisão 4: Q22–Q24, RF-15, CA-38–CA-40, D14): (a) o histórico começa sob o título, sem `mt-auto` (Q21, já na Spec); (b) a sombra do título só aparece quando blocos saem por baixo dele (`useStoryHistory` com `topRef` e `isScrolled`, `StoryHistoryView`); (c) cada `StoryBlock` entra com fade e subida de 16 px (0,5 s, atraso de 0,15 s; respeita a preferência de movimento reduzido); (d) o ícone do rodapé de feedback usa as animações Lottie `feedback-success` e `feedback-danger`, uma reprodução e sem loop (dois JSON novos em `apps/web/public/lotties/`; `AnimationName` e `lotties.ts` ganham os nomes); (e) um fade próprio do rodapé foi tentado e removido a pedido do usuário. | aplicado como ajuste de implementação (EV-36 a EV-39), resolvido pela emenda da Spec para a revisão 4 (plan reconciliado com T16; Spec Reviewer `clear` em EV-41). O Implementation Reviewer não foi repetido. O Doop segue sem frame de movimento (D14) |
| ACH-22 | Console do navegador: "In HTML, `<li>` cannot be a descendant of `<li>`" e "`<li>` cannot contain a nested `<li>`" na pergunta de arrastar e soltar. | corrigido: `DragAndDropQuestionView` embrulhava `DropZoneBank` (que já renderiza `<li>`) em outro `<li>`; o embrulho saiu e a `key` foi para o `DropZoneBank`. Os testes do arrastar e soltar (23) e as 8 jornadas passam; as jornadas não chegam a essa pergunta, então o erro sumir no navegador do usuário ainda não foi conferido |
| ACH-23 | Implementation Reviewer, revisão 4: (1) CA-38 citava um teste de View que não existia; (2) EV-38 dizia que o X Lottie nunca foi visto, mas CA-40 estava `Passed`; (3) EV-37 desatualizado; (4) Spec dizia `lotties.ts` coberto por `StoryFooterView.test.tsx`, que mocka `Animation`; (5) `[&_div]:!size-full` na caixa do ícone; (6) `Avatar` e `Feedback` no mesmo arquivo da View. | (1) corrigido: 2 testes novos em `StoryHistoryView.test.tsx` (sombra só com `isScrolled`, marcador) e 1 em `useStoryHistory.test.ts` (desconecta ao desmontar); (2) corrigido: o X foi visto em MV-03 e EV-38 foi reescrito; (3) EV-37 reescrito; (4) texto da Spec trocado para `check:types` e MV-03; (5) aceito: o `Animation` global não expõe tamanho responsivo e a caixa do ícone precisa de 40/48 px; limite baixo; (6) anterior à revisão 4 (`Avatar` na entrega, `Feedback` no `StoryFooterView` desde a primeira implementação): sem mudança nesta revisão |

Limitações registradas: sem MinIO (quay.io responde 401), mídia local não carrega; com o seed
novo o aluno não tem planeta aberto e `/lesson/logica-de-programacao` responde 404, o que
`check:web-quality` não detecta (ele só reprova redirecionamento para `/auth`). A medição de EV-14
foi feita com a estrela já concluída por MV-01.

## Preventive analysis of findings

| Finding | Cause | Preventive action/document | State |
| --- | --- | --- | --- |
| ACH-02 | Os sons estavam dentro de componentes substituídos e a Spec só tratou RP-12 como fora do escopo | sem mudança de Rule; caso pontual | fechado |
| ACH-05 | O teste cobria `action.handle`, que ignora o invólucro `next-safe-action` | Rule não alterada; candidata a `rpc-layer-rules.md`: testar o que a rota faz com `serverError` | fechado |
| ACH-06 | Efeito do Next ao gravar cookie em Server Action não considerado | sem mudança de Rule; `setCookieAndRedirect` já era o padrão do desafio | fechado |
| ACH-08 | O sensor de arquitetura não detecta o Widget Pattern | a Rule já é clara; sem mudança | fechado |

## UI Layer Audit

Varredura dos widgets alterados: nenhuma View com efeito, estado ou contexto; nenhum hook de widget chamando context/provider; nenhum `index.tsx` com estado ou efeito. Todos os caminhos são relativos a `apps/web/src/ui/`.

| Widget (`lesson/widgets/pages/Lesson`) | Entry Point | View | Hook | Resultado | Evidência |
| --- | --- | --- | --- | --- | --- |
| `LessonPage` | `index.tsx:1-68` | `LessonPageView.tsx` | `useLessonPage.ts`, `useStoryAudioFiles.ts` | passed; lê o store direto no hook, como o contrato da Spec define | EV-18, EV-19 |
| `LessonHeader` | `index.tsx:1-41` | `LessonHeaderView.tsx` | `useLessonHeader.ts:1-24` | passed | EV-18 |
| `StoryHeading` | `index.tsx` (alias) | `StoryHeadingView.tsx` | — | passed | EV-18 |
| `StoryHistory` | `index.tsx:1-41` | `StoryHistoryView.tsx` | `useStoryHistory.ts:1-75` | passed | EV-18 |
| `StudentAnswer` | `index.tsx` (alias) | `StudentAnswerView.tsx` | — | passed | EV-18 |
| `StoryBlock` | `index.tsx` | `StoryBlockView.tsx` | `useStoryBlock.ts` | passed | EV-18 |
| `StoryHighlight` | `index.tsx` (alias) | `StoryHighlightView.tsx` | — | passed | EV-18 |
| `StoryQuestion` | `index.tsx` | `StoryQuestionView.tsx` | `useStoryQuestion.ts:1-39` | passed | EV-18 |
| `StoryQuestion/CurrentQuestion` | `index.tsx:1-12` | usa a View do pai | usa o hook do pai | passed com ressalva: sem View própria, para manter os paths do contrato | EV-18 |
| `StoryFooter` | `index.tsx` | `StoryFooterView.tsx` | `useStoryFooter.ts` | passed | EV-18 |
| `EnergyDepletedDialog` | `index.tsx` | `EnergyDepletedDialogView.tsx` | `useEnergyDepletedDialog.ts` | passed | EV-18 |
| `QuizStage/CheckboxQuestion` e `Checkbox` | `index.tsx` | `*View.tsx` | `use*.ts` | passed | EV-09, EV-18 |
| `QuizStage/SelectionQuestion` e `Option` | `index.tsx` | `*View.tsx` | `use*.ts` | passed | EV-09, EV-18 |
| `QuizStage/OpenQuestion` e `Input` | `index.tsx` | `*View.tsx` | `use*.ts` | passed | EV-09, EV-18 |
| `QuizStage/DragAndDropQuestion`, `DropZoneSlot`, `Item` | `index.tsx` | `*View.tsx` | `use*.ts` | passed | EV-09, EV-18 |
| `QuizStage/DragAndDropListQuestion` e `Item` | `index.tsx` | `*View.tsx` | `use*.ts` | passed | EV-09, EV-18 |
| `global/widgets/components/Dialog` | `index.tsx` | `DialogContent.tsx` | `useDialog.ts` | passed; só ganhou o repasse de `onCloseAutoFocus` | EV-18 |
| `LessonHeader/RestartStoryButton` | `index.tsx` (alias) | `RestartStoryButtonView.tsx` | — | passed; View sem estado, efeito ou contexto | EV-32 |
| `LessonHeader/EnergyCounter` | `index.tsx` (alias) | `EnergyCounterView.tsx` | — | passed; View sem estado, efeito ou contexto | EV-32 |

## Decisions

- Branch `feat/interactive-stories` criado de `origin/main`, levando `spec.md` e `plan.md` ainda não commitados.
- `Option` recebe `isReadOnly` além do contrato interno, para distinguir a linha compacta do histórico.
- `PATCH continuation`, `POST incorrect-answers`, `POST approved-answers` e `POST completion` também usam `verifyStarExists`, para estrela desconhecida responder `404` em vez de `500`. Não é checagem de trilha (Q7 A mantida).
- O repositório de tentativas só aceita acesso `user`/`god` com a própria conta.
- Ambiente local para AV-06 e verificação manual: portas `55421/55432/55434/55435` só nas variáveis dos comandos (o Windows reserva a faixa padrão); MinIO fora da subida (pull do quay.io responde 401); antes de `db:migrate`, os default privileges do role `postgres` foram normalizados no banco local. Problemas anteriores a esta entrega.
- Com o pnpm atual, `db:generate -- --name` falha; o comando usado foi sem `--`.
- Arquivos fora do mapa de paths: `useEnergyDepletedDialog.ts` e seu teste (ACH-02), `lessonActions.ts` (ACH-04), `useSecondsCounter.ts` (ACH-07), `DialogContent.tsx`, `StoryQuestion/CurrentQuestion/` e `StoryHeading/` (ACH-08, ACH-09, ACH-11).
- VV-05 usa o layout de duas colunas coberto por D7, além de D1, D3 e D4.
- MV-01: o conteúdo da estrela foi preparado e restaurado pelos endpoints de conteúdo do Server (os mesmos dos editores do Backoffice), não pela interface; o planeta Aurora foi aberto para o aluno no banco local e a linha removida depois. A conclusão e a recompensa ficaram no banco local descartável.
- Mocks `apps/web/src/mocks/lesson/planets/*` com mudanças só de aspas no working tree: não fazem parte da entrega e não foram tocados.
- Divergências dos Builders para o review: planeta pode ser nulo (virou texto de CA-33 na revisão 2) (estrela revisitada de outra galáxia); o rodapé de acerto mostra só o título; blocos `default` e `alert` não mostram título; a barra de progresso não tem nome acessível.
- Revisão 4 (Q21–Q25): início do histórico sob o título, sombra do título só com rolagem, entrada animada dos blocos e check/X em Lottie no rodapé, a pedido do usuário (ACH-21), e o `<li>` aninhado corrigido (ACH-22). Os dois Lottie foram escritos à mão (não havia check nem X no projeto), com as cores `--theme-success` e `--theme-danger`.
- Revisão 3 (Q20): botão "Recomeçar história" no cabeçalho com `AlertDialog` de confirmação, sem frame Doop (D13); `EnergyCounter` extraído do cabeçalho só para respeitar o limite de complexidade; os arquivos novos entraram no mapa e no plan.
- Ambiente local de MV-02: MinIO temporário (`stardust-minio-tmp`, imagem pública da Chainguard, porta 9000) porque a imagem do `quay.io` responde 401; bucket criado, `storage:seed` rodado e 10 imagens de apoio em `images/story/` (cópias dos PNGs de `packages/motion-studio/shared/images/panda/`) com leitura pública só para esse prefixo. Nada disso entra no repositório. Os `.env.local` do Server e da Web foram ajustados pelo usuário (Supabase 54321, banco 54332, CDN e S3 em 9000).

## Lessons learned

- ACH-05 e ACH-06 (EV-18, EV-20): candidatos a `rpc-layer-rules.md` (testar o que a página faz com `serverError`) e a nota de que gravar cookie em Server Action re-renderiza a rota. Disposição: sem mudança de Rule nesta entrega; fica como candidato para o usuário decidir.
- ACH-16 (EV-29): medir folgas de rolagem em `rem`, como o `gap` vizinho, para acompanhar a escala global do Mobile. Sem mudança de Rule: caso pontual.

## Documentation alignment

- Spec: aligned (revisão 4 inclui Q21–Q25, RF-15, CA-38 a CA-41, MV-03 e D14); o Doop não ganha frame para o movimento, pendência do fluxo `design`
- Rules/Architecture/Overview: DT-11 registrado sem correção

## Handoff

- Spec revision and branch/candidate: 3, `feat/interactive-stories`, base `66065c95f`, árvore não commitada
- Criteria verified / unverified: CA-01 a CA-37 com prova atual (`Passed`); CA-28 sem captura de destaque por D7; CA-37 sem frame (D13)
- Unfinished `plan.md` rows: nenhuma (nenhuma: os quatro paths novos da revisão 4 estão em T16)
- Interrupted or uncommitted paths and their ownership: toda a entrega (task principal)
- Latest reusable results and stale evidence: EV-01–EV-08 atuais (Core/Server inalterados); EV-18–EV-21 substituem a parte Web de EV-09–EV-15
- Processes/ports started by the task and cleanup: Server de teste na 3335 (pid 70066) e Web de teste na 3001 (pid 70056) iniciados pela task e ainda ativos; Web na 3000 e Server na 3333 são do usuário; containers `stardust-*` e `stardust-minio-tmp` ativos
- Specific blockers: nenhum; revisão 4 aprovada pelo usuário e Spec em `in_progress`; publicação (commit, push, PR) depende de autorização do usuário
- Next action: `conclude-spec` com a autorização do usuário para commitar, publicar e abrir o PR; o usuário também confirma D11, D12, D13 (botão sem frame Doop) e o planeta nulo (CA-33); o desenho do botão no Doop fica para o fluxo `design`

## Conclusion

- State: `ready`
- Next action: `conclude-spec`, após a autorização do usuário para publicar
