---
title: Agente e2e-tester no Crew — evaluation
spec: ./spec.md
plan: ./plan.md
spec_revision: 9
status: completed
base_commit: 8e42b51aff962518e530c98cc295a545fea173ac
evaluated_commit: e248a26a35e21e5cf9caa9add073acf364868a8a
last_updated_at: 2026-12-01
---

# Evaluation — Agente e2e-tester no Crew

## Evaluated scope

- Spec: `./spec.md`
- Plan: `./plan.md`
- Base commit: `8e42b51aff962518e530c98cc295a545fea173ac` (`origin/main`)
- Evaluated commit: `e248a26a3` (correção do feedback do PR sobre `9fedcd68a`, merge de `origin/main` `c5bdc8a03`, branch `chore/crew-e2e-tester`); os commits seguintes levam só estes artefatos SDD

## Criteria evidence

| Criterion | Verification | Real evidence | Remaining work |
| --------- | ------------ | ------------- | -------------- |
| CA-01 | Passed | EV-23 — 401 nas quatro rotas, key cruzada nos dois sentidos; repetido em EV-40 | none |
| CA-02 | Passed | EV-23 — suíte create-run (400/202/replay/409); repetido em EV-40 | none |
| CA-03 | Passed | EV-23 — suíte get-run; repetido em EV-40 | none |
| CA-04 | Passed | EV-20 — app.test.ts (timeout e mensagens por agente; revisor inalterado); repetido em EV-40 | none |
| CA-05 | Passed | EV-34 — plano com 15 casos aceito e com 16 recusado; EV-35; repetido em EV-40 | none |
| CA-06 | Passed | EV-20 (wrapper em `browser_navigate` e `browser_tabs`, e navegador real); repetido em EV-35; repetido em EV-40 | none |
| CA-07 | Passed | EV-20 — e2e-test-workflow.test.ts; repetido em EV-35; repetido em EV-40 | none |
| CA-08 | Passed | EV-34 — caso excedido bloqueado, evidências gravadas e caso seguinte executado; EV-35; repetido em EV-40; repetido em EV-46 | none |
| CA-09 | Passed | EV-34 — falha de launch no login ou na sessão antes de qualquer sessão falha o run; EV-34 (navegador real, AV-10); EV-35; repetido em EV-40; repetido em EV-46 | none |
| CA-10 | Passed | EV-20 — workflow tests (DT-13); repetido em EV-35; repetido em EV-40 | none |
| CA-11 | Passed | EV-20 — workflow tests (inclui segredo cruzando o corte); repetido em EV-35; repetido em EV-40 | none |
| CA-12 | Passed | EV-20 — trace-sanitizer.test.ts; repetido em EV-35; repetido em EV-40 | none |
| CA-13 | Passed | EV-34 — trace de 20 MB gravado e um byte acima recusado (controle negativo); EV-35; repetido em EV-40 | none |
| CA-14 | Passed | EV-23 — suíte get-artifact; repetido em EV-40 | none |
| CA-15 | Passed | EV-20, EV-23 — purge no App e cascade no banco; repetido em EV-40 | none |
| CA-16 | Passed | EV-20, EV-23 — App.stopRun e controller stop; repetido em EV-40 | none |
| CA-17 | Passed | EV-20, EV-21 — cancelamento do workflow, abort da sessão, `close` e códigos `cancelled`/`timeout` no App; EV-20 — nenhum processo Chromium após `close` na suíte real; repetido em EV-35; repetido em EV-40; repetido em EV-46 | none |
| CA-18 | Passed | EV-06 — prepare-crew-e2e-manifest.test.mjs | none |
| CA-19 | Passed | EV-34 — AV-04; pausa interrompida pelo sinal e `exec node` no workflow | entrega de sinais do runner do GitHub não reproduzida |
| CA-20 | Passed | EV-34 — AV-04, inclusive `prepare` com falha | none |
| CA-21 | Passed | EV-24 — diff e inspeção de `create-release.yaml` | none |
| CA-22 | Passed | EV-31 — buscas de AV-06 vazias; repetido em EV-40 | none |
| CA-23 | Passed | EV-18; MV-02: EV-32, EV-36 a EV-39 | MV-04 após o merge |
| CA-26 | Passed | EV-43 — `check:test-integrity --base origin/main` passou no candidato integrado (18 arquivos de teste); falha anterior em EV-26 e EV-31 (ACH-11) | none |
| CA-27 | Passed | EV-34 — AV-10, `workerblank` afirma o bloqueio (controle negativo); repetido em EV-40 | none |
| CA-28 | Passed | EV-20 (login sem preenchimento fora do staging e destino externo); repetido em EV-35; repetido em EV-40 | none |

CA-24 e CA-25 foram retirados na Spec revisão 6 (Q18); EV-11 permanece como histórico.

## Reviews

### Spec Reviewer

- Verdict: `clear` (revisão 9; revisões 8, 7, 6, 5, 4 e 1 também `clear`)
- Revision: `9`
- Scope: compatibility with `architecture.md` and Rules before implementation
- Findings: revisão 9 com dois baixos resolvidos em `draft` (nível do secret do GitHub; alcance de R-06 e remoção da variável antiga) e confirmação sem achados novos; SR8-1 a SR8-3 baixos, não bloqueantes (ACH-30 a ACH-32); demais resolvidos (ver histórico da Spec)

### Implementation Reviewer

- Revisão 9, recheck (2026-12-01, candidato com a renomeação): `PASS`, sem achado bloqueante, alto ou médio; um baixo de registro (ACH-44), resolvido sem nova rodada (EV-41).
- Candidato integrado `204c45714`: sem nova rodada; o `PASS` da revisão 9 é retido porque o merge não alterou o código revisado (EV-42).
- Correção do feedback do PR (`e248a26a3`, 2026-12-01), recheck do delta: `PASS`, sem achado; leitura de código sem executar sensores (EV-48).
- Revisão 8, recheck (2026-12-01, mesmo candidato com as correções): `PASS`; ACH-33 a ACH-39 resolvidos; quatro achados baixos não bloqueantes (ACH-40 a ACH-43), tratados depois sem nova rodada (EV-35).
- Revisão 8, rodada 1 (2026-12-01, árvore de trabalho sobre `bae680ad9`): `FAIL`; achados F1 a F7 conferidos no código pela task principal (ACH-33 a ACH-39, EV-33).
- Revisões 6 e 7: não executado.
- Revisão 4: rodada 1 `PASS` com nove achados (ACH-12 a ACH-20); rodada 2 `PASS`, com o item médio ACH-15, depois decidido pelo usuário (Q17) e três baixos corrigidos (ACH-21 a ACH-23), sem nova rodada sobre essas três correções.
- Revisão 2, rodada 2: `BLOCKED`: nenhum defeito bloqueante de código, teste ou documentação; restam apenas AV-08, MV-01, MV-02 e MV-03, fora do alcance do revisor. Rodada 1 foi `FAIL` (ACH-01).
- Commit: árvore de trabalho sem commit, base `8e42b51af`
- Findings: ACH-01 (bloqueante, resolvido em código, testes e EV-10), ACH-02 a ACH-06 (baixos, resolvidos), ACH-07 (documentado); rodada 2: F-1 e F-2 (bookkeeping, corrigidos), F-3 (nota de processo, ver Decisions)

### Visual Reviewer

- Verdict: not applicable (no design-backed UI)

## Manual and visual inventory

| MV/VV | CA | Surface/route | State | Viewport | Doop frame | Candidate | Artifact | Observed result | Reviewer disposition |
| ----- | -- | ------------- | ----- | -------- | ---------- | --------- | -------- | --------------- | -------------------- |
| MV-02 | CA-23 | Coolify e GitHub | perfil, variáveis e secret | n/a | n/a | passed | capturas de tela do usuário (EV-36, EV-37, EV-39) e confirmação (EV-38) | passed: opção de seccomp na aplicação do Crew, `E2E_TESTER_API_KEY` e `USER_EXPLORER_PASSWORD` no runtime sem a variável antiga, e secret `E2E_TESTER_API_KEY` no GitHub (EV-40) | n/a |
| MV-04 | CA-23 | Coolify e GitHub | follow-up pós-merge (Q19) | n/a | n/a | n/a | n/a | pending (não bloqueia conclude-spec) | n/a |

## Sensors and preflight

| Command | State | Evidence |
| ------- | ----- | -------- |
| `pnpm --filter @stardust/crew run format` / `check:code` / `check:types` / `check:architecture` | passed | EV-20 |
| AV-02: `pnpm --filter @stardust/crew exec vitest run --project unit <6 arquivos>` | passed (6 arquivos, 162 testes) | EV-21 |
| `pnpm --filter @stardust/crew run test:unit` (projeto inteiro) | passed (12 arquivos, 225 testes) | EV-20 |
| `pnpm --filter @stardust/crew run test:browser` (AV-10), três vezes | passed (30/30 em cada) | EV-20 |
| AV-05: build, imagem, launches na imagem e `/health` | passed | EV-18; retida até EV-35: Dockerfile, dependências e argumentos de launch inalterados, e `build:crew` repetido; imagem, launches e `/health` não repetidos no bundle atual |
| `pnpm --filter @stardust/crew run test:integration` | passed (9 arquivos, 40 testes, Testcontainers) | EV-05 |
| AV-03: `pnpm --filter @stardust/crew exec vitest run --project integration <2 diretórios>` | passed (7 arquivos, 35 testes) | EV-23 |
| AV-06: buscas, diff e inspeção dos workflows | passed | EV-24, EV-28, EV-31 |
| `node --test` dos 3 scripts + check-test-integrity | passed (74 testes) | EV-06 |
| `pnpm run check:test-integrity --base origin/main` | passed no candidato integrado (18 arquivos de teste); antes falhava com o `main` à frente (ACH-11) | EV-26, EV-31, EV-43 |
| `pnpm run check:spec-implementation … --require-plan` (base e `origin/main`) | passed (101 linhas, 12 tasks, revisão 8) | EV-31 |
| Manutenção da renomeação (Q20): `node --test scripts/tests/seed-database.test.mjs`; `check:code`, `check:types` e `check:complexity` do `@stardust/server` | passed (8 testes; `check:code` com 53 avisos e saída 0) | EV-30 |
| `pnpm run build:crew`; `pnpm --filter @stardust/server run build` | passed | EV-32 |
| Correções da revisão 8: Crew `format`, `check:code`, `check:types`, `check:architecture`; AV-02 (6 arquivos, 166 testes); AV-04 (76 testes); AV-10 três vezes (30/30); `build:crew` | passed | EV-34 |
| Após o recheck: Crew `format`, `check:code`, `check:types`, `check:architecture`; AV-02 três vezes (6 arquivos, 167 testes); `build:crew` | passed | EV-35 |
| Revisão 9: Crew `format`, `check:code`, `check:types`, `check:architecture`; AV-02 (167), AV-03 (35), AV-06, AV-10 (30/30); `build:crew` | passed | EV-40 |
| Candidato integrado: AV-02, AV-03, AV-04, AV-06, AV-10, teste do seed, `check:code` e `check:types` de Crew e Server, `check:architecture` do Crew, builds, `check:spec-implementation --require-plan` | passed | EV-43 |
| AV-05 no candidato integrado: build da imagem, launches na imagem e `/health` | passed | EV-44 |
| `pnpm run check:changed` | saída 2: todas as verificações executadas passed; testes do `apps/server` skipped (nenhum teste Jest importa o arquivo alterado) | EV-45 |
| Feedback do PR (`e248a26a3`): Crew `format`, `check:code`, `check:types`, `check:architecture`; AV-02 (169), AV-03 (35), AV-10 três vezes (30/30); `build:crew`; AV-04 e testes dos scripts de revisão vindos do `main`; `check:test-integrity` e `check:spec-implementation --require-plan` | passed | EV-46 |
| `check:complexity` | `@stardust/server`: passed contra `db5e69ac4`; `apps/crew` e `scripts/`: not applicable — `scripts/check-complexity.mjs` não os cobre (lacuna AV-09) | EV-43, EV-45 |

## Warnings and findings

- ACH-01 (bloqueante) — nenhum lançamento do Chromium ativava o sandbox. O código agora o ativa (testes unitários). EV-10 mostrou que ele não inicia no seccomp padrão do Docker (R-01); o usuário decidiu por um perfil seccomp customizado (DT-14, Spec revisão 2) e AV-05 passou com ele. Resta aplicá-lo no Coolify (MV-02).
- ACH-02 — sem margem entre o orçamento de casos e o prazo do App; corrigido (margem de 60 s com teste de fronteira).
- ACH-03 — truncamento antes da redação; corrigido (redação antes do corte, com teste).
- ACH-04 — mapa de segredos por run podia vazar em cancelamento; corrigido (segredos no RequestContext do run).
- ACH-05 — stop do trap de saída com retentativas além do tempo de vida do job; corrigido (tentativa única de 5 s no abort).
- ACH-06 — evaluation.md desatualizada; corrigido neste checkpoint.
- ACH-08 — plano com 0 casos era rejeitado (`invalid_plan`) quando todos os requisitos eram `não_aplicável`; corrigido (Spec revisão 3, teste do workflow).
- ACH-09 — scorers do eval deixavam passar uma execução inteira `bloqueado` por ambiente; endurecidos, e o log do eval agora mostra causa e sugestão de cada caso não-`passou`.
- ACH-10 (fora do Contrato desde a revisão 6, risco aceito em R-09) — o Server de staging está desabilitado no Coolify (503 na última consulta, 2026-11-30). Nenhuma verificação contratada depende dele, mas o gate continua recusando releases cujos requisitos não puderem ser testados. O gate de saúde do workflow e do helper só consulta a raiz da Web (200 mesmo com a API fora) e não detectaria isso.
- ACH-07 (reaberto em 2026-11-29 por decisão do usuário) — somente `browser_navigate` era restrito à origem do staging (EV-12); corrigido pela revisão 4 (DT-15, CA-27) com EV-20.
- ACH-11 (resolved) — `origin/main` está 5 commits à frente do candidato; `check:test-integrity --base origin/main` falha em arquivos que a branch não alterou, e oito arquivos mudaram dos dois lados (`documentation/{architecture,github-flow,infrastructure,sdd,tooling}.md`, `pnpm-lock.yaml`, `scripts/check-test-integrity.mjs` e seu teste). Integrar o `main` antes do PR. Resolvido: `main` `db5e69ac4` integrado em `204c45714` e check aprovado (EV-42, EV-43).
- ACH-12 (médio) — falha de rede ao resolver um salto em aba nova era abortada como bloqueio e o executor a trataria como "não é defeito"; corrigido: aborta como `failed`.
- ACH-13 (médio) — havia corrida entre conferir a origem e preencher o login; corrigido: o preenchimento usa o handle do campo do documento conferido (EV-19, EV-20). Resta só uma navegação confirmada durante o próprio preenchimento (ACH-23).
- ACH-14 (médio, não reproduzido) — hipótese de service worker contornar a guarda; os quatro caminhos testados não saíram da origem com a guarda e saíram sem ela (EV-19); cenário incorporado ao `test:browser`. Sem mudança nos argumentos do servidor.
- ACH-15 (médio) — a instrução tratava todo bloqueio como não defeito; resolvido pela decisão do usuário de 2026-11-30 (Q17, Spec revisão 5): endereço que contradiz o destino esperado é `falhou`/`defeito_da_aplicacao`.
- ACH-16 (baixo) — asserções do teste real podiam passar sem o comportamento e faltavam cenários; corrigido (30 cenários; controle negativo em EV-18).
- ACH-17 (baixo) — critérios citavam EV-04 já substituído; corrigido neste checkpoint.
- ACH-18 (baixo) — o comando de AV-02 executava o projeto `unit` inteiro; corrigido na Spec revisão 5 (EV-21).
- ACH-19 (baixo) — um loop de redirect em aba nova não tinha limite; corrigido: 20 saltos consecutivos.
- ACH-20 (baixo) — o wrapper encaminhava o texto cru da URL conferida; corrigido: encaminha a URL normalizada.
- ACH-21 (baixo) — o contador de saltos era global e acumulava cadeias abortadas; corrigido: contagem por cadeia, com testes. O limite de 20 saltos consta na DT-15 (revisão 5).
- ACH-22 (baixo) — cenários de segunda aba e de service worker não afirmavam a aba nem o bloqueio; corrigido.
- ACH-23 (baixo, aceito) — janela residual no login entre a seleção do campo e a inserção do texto; comentário e ACH-13 ajustados, sem mais código.
- ACH-24 (baixo) — o comando de AV-03 não filtrava os diretórios e esperava oito suítes; corrigido na Spec revisão 6 (sete suítes, EV-23).
- ACH-25 (baixo) — SR6-5: a inspeção de AV-06 não proibia instalar dependências nem executar outro código do head; corrigido na Spec revisão 7 (EV-28).
- ACH-26 — a condição de aprovação de MV-02 incluía fatos posteriores ao merge, o que impedia `ready` antes dele; corrigido na Spec revisão 7 (Q19, MV-04).
- ACH-27 (baixo) — SR7-3: a Spec não dizia que o registro de remoção pendente descreve os secrets sem nomeá-los nem o incluía em AV-06; corrigido na Spec revisão 8 (EV-31).
- ACH-28 (baixo) — `infrastructure.md` afirmava que os secrets do E2E anterior já tinham sido removidos do GitHub, e eles continuavam lá (EV-26); corrigido: a remoção consta como pendente até MV-04.
- ACH-29 (baixo) — a Spec (revisão 7) e a task principal afirmaram que `HERMES_CODE_REVIEWER_API_KEY` não tinha referência no repositório; a busca cobria só este branch e o `main`, e a branch `production` ainda o cita. Corrigido na revisão 8; o secret já não consta nos secrets do repositório (EV-31).
- ACH-30 (baixo, resolvido quanto ao secret renomeado) — SR8-1: a Spec não exige o secret `USER_EXPLORER_PASSWORD` antes do merge. Em EV-32 ele existe como secret do repositório, visível ao job de staging, embora `infrastructure.md` o situe no environment `staging`, que não tem secrets. O CD de staging, que o merge dispara, também lê `DATABASE_URL`, `SEED_ADMIN_PASSWORD` e `S3_*`, ausentes nos dois níveis: falha antes do seed por motivo alheio a esta entrega.
- ACH-31 (baixo, resolved) — SR8-2: o commit de manutenção da renomeação deve levar `server-app-staging-cd.yml`, `seed-config.ts`, o teste e as linhas do seed em `infrastructure.md` e `tooling.md`. Resolvido: commit `57255cdc2` leva exatamente esses arquivos e linhas.
- ACH-32 (baixo, aberto, fora desta entrega) — SR8-3: a Spec `galaxy-trail`, `in_progress`, ainda declara `SEED_EXPLORER_PASSWORD`; informar no PR, a reconciliar pelo usuário.
- ACH-33 (alto, resolved) — F1: `ExplorerLogin` converte falha de `chromium.launch` em `explorer_login_failed`; com casos `explorer` primeiro, o run termina `completed` com casos `bloqueado` em série, contra CA-09(a) e R-07.
- ACH-34 (médio, resolved) — F2: o mock do sanitizador no teste de 20 MB sempre devolve exatamente o limite; remover a verificação não quebra teste algum.
- ACH-35 (médio, resolved) — F3: a sessão recebe o sinal do caso e `close()` apaga o diretório no estouro dos 5 min, antes de `collectScreenshots` e do trace (RF-05).
- ACH-36 (médio, resolved, não reproduzido) — F4: o passo executa `node` como filho do bash, sem `exec`, e a pausa de polling ignora o sinal; o `/stop` pode não ser enviado no cancelamento.
- ACH-37 (baixo, resolved) — F5: sem PRD afetado e com falha de saúde no `prepare`, o comentário publica `aprovado` e o job termina com sucesso.
- ACH-38 (baixo, resolved) — F6: ACH-22 não vale para `workerblank`, que não afirma o bloqueio.
- ACH-39 (baixo, resolved) — F7: faltam as asserções do plano com 15 casos e do caso seguinte ao excedido.
- Resolução de ACH-33 a ACH-39 (EV-34, confirmada no recheck): o login sinaliza `isBrowserUnavailable` quando o Chromium não inicia e o workflow aplica a regra da primeira sessão; teste de 20 MB com tamanhos reais; a sessão iniciada segue o sinal do run, e o prazo do caso só aborta o sinal durante a inicialização (ver ACH-41) e 30 s para finalizar o trace; `exec node` e pausas interrompíveis; `prepare` com falha reprova a conclusão; bloqueio afirmado em `workerblank`; asserções que faltavam.
- ACH-40 (baixo, resolved) — N1: o limite de 30 s para finalizar o trace não tinha teste; `traceStopTimeoutMs` injetável e teste que falha sem o limite (EV-35).
- ACH-41 (baixo, resolved) — N2: o prazo do caso não interrompia a inicialização real, porque `BrowserSession.start` só lia o sinal na entrada e na falha. Aceito como não bloqueante na revisão 8 e reaberto pelo review do Codex no PR (P2), que apontou também o cancelamento do run. Corrigido em `e248a26a3`: a inicialização termina no abort, o cliente MCP é desconectado, inclusive depois de a inicialização abandonada terminar, e o sinal é conferido antes de devolver a sessão (EV-46, EV-47, EV-48).
- ACH-42 (baixo, resolved) — N3: o teste de caso excedido dependia de 100 ms para o segundo caso; prazo de 1 s e ferramenta travada por 2 s.
- ACH-43 (baixo, resolved) — N4: citações, linha de AV-05 e Handoff desatualizados (EV-35).
- ACH-44 (baixo, resolved) — o parágrafo de lanes do Plan contradizia os Builders das tasks retomadas como Direct; corrigido (EV-41).
- ACH-45 (baixo, accepted_non_blocking) — review do Crew no PR (`e79b59166`, nove apontamentos, 2 P2 e 7 P3), conferidos por leitura do código e dos documentos, sem alteração: três improcedentes (a exceção para executar scripts do head está em `crew-app-rules.md`; o limite de artifacts por caso e por run existe no workflow; a leitura com `data` serve só à rota de download), um já atendido (variáveis documentadas e presentes no Coolify, EV-37), três decisões ou limites registrados (seccomp, DT-14; iframes fora da guarda; `test:browser` fora do CI) e dois válidos de baixo impacto não alterados: purge sem lote e `cancelled` aceito de um workflow, que nenhum workflow lança e cuja regra a Spec contrata (decisão do usuário em 2026-12-01 de não emendar).
- ACH-46 (baixo, accepted_non_blocking) — review do Crew no PR (`b7cf62b24`, P3): nenhum teste exercita o caminho em que `signal.throwIfAborted()`, depois de `openBrowser`, lança, alcançável só se o abort chegar entre o fim da inicialização e a criação da sessão. Lacuna aceita por decisão do usuário (2026-12-01): um teste dependeria da ordem interna das microtasks e não foi escrito; os testes de abort cobrem a listagem de ferramentas e a sonda. Conversa respondida e resolvida no PR.

## Preventive analysis of findings

| Finding | Cause | Preventive action/document | State |
| ------- | ----- | -------------------------- | ----- |
| ACH-01 | Playwright e o MCP assumem sandbox desligado no Linux sem canal; o smoke de AV-05 usou um launch avulso | regra em `crew-app-rules.md`: afirmar o sandbox na chamada de launch e provar pelos caminhos reais | completed (docs e EV-10) |
| ACH-02..ACH-05 | detalhes de borda do workflow e do caller | corrigidos com testes; sem regra nova | completed |
| ACH-07 | a origem só era verificada no parâmetro de uma ferramenta | `crew-app-rules.md`: restrição imposta no navegador (wrapper e guarda) e `test:browser` obrigatório ao trocar o Playwright | completed (docs, EV-15) |
| ACH-12, ACH-13, ACH-19, ACH-20 | bordas da guarda e do login | corrigidos com testes; Rule já exige conferir a origem antes de preencher | completed |
| ACH-14 a ACH-16 | cobertura do teste real e redação das instruções | cenários e instrução ajustados; sem Rule nova | completed |
| ACH-21 a ACH-23 | bordas de contagem, asserções e redação | corrigidos ou aceitos; sem Rule nova | completed |
| ACH-24, ACH-25, ACH-27 | redação de verificações | corrigidos nas revisões 6 a 8; sem Rule nova | completed |
| ACH-26 | condição pós-merge numa verificação obrigatória, não percebida na revisão 6 | MV-04 separa o acompanhamento; sem Rule nova | completed |
| ACH-28 | documentação descreveu como feita uma ação manual futura | `infrastructure.md` registra a pendência; sem Rule nova | completed |
| ACH-29 | afirmação de ausência com busca em só duas branches | conferir referências a secrets em todas as branches de deploy antes de afirmar que não são usados (Lessons) | completed |
| ACH-33, ACH-35 | os fakes escondiam a interação entre workflow, login e sessão | testes com falha de launch e com fake que perde evidências ao abortar; sem Rule nova (CA-09 e RF-05 já exigem o comportamento) | completed |
| ACH-34, ACH-38, ACH-39 | asserções que passavam sem o comportamento | testes corrigidos e conferidos por controle negativo; sem Rule nova | completed |
| ACH-36, ACH-37 | caminhos de cancelamento e de falha do workflow sem teste | testes dos scripts e prova local de sinal; sem Rule nova | completed |
| ACH-40 a ACH-43 | bordas de teste, redação e registro | corrigidos ou aceitos; sem Rule nova | completed |
| ACH-44 | nota de ownership não atualizada com as retomadas | parágrafo corrigido; sem Rule nova | completed |
| ACH-41 (reaberto) | limite aceito que um revisor externo tratou como defeito; os testes não cobriam o abort durante a inicialização | testes com listagem e sonda pendentes; sem Rule nova | completed |
| ACH-45 | apontamentos sem o contexto completo das Rules, da Spec e dos chamadores, ou sobre limites já decididos | resposta registrada em cada conversa do PR; sem Rule nova | completed |
| ACH-46 | defesa nova sem teste do caminho de exceção | lacuna aceita e registrada no PR; sem Rule nova | completed |
| ACH-30 | pré-condição operacional da renomeação não contratada | secret criado (EV-32); informar no PR o nível divergente e o CD de staging; sem Rule nova | completed |
| ACH-31 | renomeação do seed fora do mapa | commit próprio `57255cdc2`; sem Rule nova | completed |
| ACH-32 | Spec de outra entrega ainda declara o nome antigo | informar na descrição do PR para reconciliação pelo usuário; sem Rule nova | completed |
| ACH-06, ACH-17, ACH-18 | registro e redação de verificações | corrigidos; sem Rule nova | completed |
| ACH-08, ACH-09 | borda do plano vazio e scorers permissivos | corrigidos, ACH-08 com teste; sem Rule nova | completed |
| ACH-10 | gate de saúde consulta só a raiz da Web | risco aceito em R-09; sem Rule nova | not applicable |
| ACH-11 | `main` avançou durante a entrega | integrado antes do PR, como o fluxo já exige; sem Rule nova | completed |

## Decisions

- Plano com 3 Builders (`builder_runtime`, `builder_agent`, `builder_delivery`) e T1 `Direct`, conforme o limite definido pelo usuário; T12 iniciou antes de T7 (dependência apenas documental, registrada em `Notes`).
- R-02: o `mastra build` só instala externals que enxerga em imports estáticos; foi adicionado `import '@playwright/mcp'` em `browser-session.ts` (tree-shaken do bundle, sem custo no boot). Uma primeira tentativa com import JSON quebrou o boot (`ERR_IMPORT_ATTRIBUTE_MISSING`) e foi descartada. Sem mudança no Dockerfile além da linha do mapa.
- A revisão 2 da Spec (perfil seccomp, DT-14/R-07) foi decidida pelo usuário e não passou por nova rodada do Spec Reviewer; o Implementation Reviewer (rodada 2) a conferiu contra o código e a documentação.
- Q11a reaberta (R-01): perfil seccomp customizado em vez de `--no-sandbox` (DT-14, Spec revisão 2; decisão do usuário em 2026-11-22). O Crew só funciona em produção com o perfil aplicado no Coolify (R-07, MV-02).
- O `cli.js` do `@playwright/mcp` não é subpath exportado: resolução via diretório do `package.json` (documentado).
- Arquivos fora do mapa da Spec (checker os ignora): `constants/structuring-models-key.ts`, `structuring-provider-options.ts`, `executor-provider-options.ts`, `usage-recorder-key.ts`, `types/e2e-eval-ground-truth.ts`. Seguem nomes internos sem alterar o Contrato; ficam registrados aqui.
- Mudanças fora do Plano original pedidas pelo usuário: coluna `Parallel with` e limite de 3 Builders em `plan-spec-prompt.md` e `sdd.md`.
- 2026-11-30: o usuário decidiu manter a regra de destino contraditório (Q17), informado de que isso exigiria a revisão 5; a task principal aplicou a emenda após o `clear` do Spec Reviewer, sem nova aprovação do texto escrito.
- 2026-11-30: o usuário aprovou a Spec revisão 4. Kickoff: T1 (`package.json`, `vitest.config.mts`), T5 (guarda, sessão, login e testes), T6 (instruções do executor) e T12 (Rules e docs) retomadas como Direct; base `bae680ad9` mais a emenda sem commit; Rule `crew-app-rules.md`; proibido: `trace-sanitizer.ts`, workflow, `Dockerfile.crew` e outros apps; saídas: AV-01, AV-02, AV-05, AV-06, AV-07, AV-10, `check:test-integrity`.
- 2026-11-30: o usuário decidiu retirar do Contrato o que depende do staging, mantendo todo o código (Q18), e aprovou o texto escrito da revisão 6, informado dos riscos de R-09 e de SR6-5.
- 2026-11-30: para SR6-1 não foi criado teste da composição de produção (o pedido era só retirar verificações); a lacuna consta em R-09.
- 2026-11-30: o usuário pediu a emenda de MV-02 e aprovou o texto da revisão 7, informado de SR7-3. `HERMES_CODE_REVIEWER_API_KEY` ficou fora do escopo.
- 2026-12-01: o usuário pediu a renomeação do secret para `USER_EXPLORER_PASSWORD` e aprovou o texto da revisão 8, informado de SR8-1 a SR8-3. A renomeação é manutenção direta, em commit próprio (Q20).
- 2026-12-01: correções de ACH-33 a ACH-39 feitas Direct na conclusão. `TRACE_STOP_TIMEOUT_MS` (30 s) é um limite interno novo, para que um navegador travado não consuma a margem de 60 s do run; o código de erro do `ExplorerLogin` não mudou, só ganhou `isBrowserUnavailable`.
- 2026-12-01: o usuário pediu a renomeação da variável do Crew para `USER_EXPLORER_PASSWORD` e aprovou o texto da revisão 9, com a exceção em `crew-app-rules.md` (Q21). A renomeação foi feita Direct; o `.env.local` do usuário não foi editado.
- 2026-12-01: o usuário autorizou commit, merge do `main` e abertura do PR; merge no `main` e deploy não foram autorizados.

## Lessons learned

- Um contrato "sandbox ligado" precisa ser afirmado na chamada de launch; um smoke com launch avulso não prova o caminho de produção.
- `mastra build` só descobre externals por imports estáticos; um `require.resolve` em runtime não basta.
- Restringir a navegação de um agente exige agir na rede do navegador e provar com navegador real: filtrar parâmetros de ferramenta não cobre cliques, redirects nem abas (ACH-07, EV-12, EV-15).
- Comandos CDP enviados enquanto uma navegação de aba nova está pausada só respondem após o commit; aguardá-los dentro da rota trava (EV-12).
- Um sinal de bloqueio mostrado ao modelo precisa ser distinto de uma falha comum, e a conferência de origem antes de um segredo precisa estar presa ao mesmo documento do campo (ACH-12, ACH-13).
- Ao retirar uma verificação de ambiente externo, conferir cada critério e path restante contra o que o sensor que sobra realmente mostra (SR6-1 a SR6-3).
- Antes de afirmar que um secret ou variável não é usado, procurar também nas branches de deploy, como `production` (ACH-29).
- Um critério de falha de launch precisa ser testado em todo caminho que abre um navegador, e um fake deve reproduzir os efeitos do abort da dependência real (ACH-33, ACH-35).
- Um teste de limite precisa falhar quando a verificação é removida (ACH-34).

## Documentation alignment

- Spec: aligned (arquivos extras registrados em Decisions)
- Rules/Architecture/Overview: aligned (T12; `crew-app-rules.md` e `tooling.md` descrevem a guarda de origem, seu alcance e `test:browser`; `crew-app-rules.md` registra a exceção do nome da senha do Explorer; `infrastructure.md` ajustada)

## Handoff

- Spec revision and branch/candidate: `9` `completed`, `chore/crew-e2e-tester`, base `8e42b51af`, candidato `e248a26a3` (inclui `origin/main` `c5bdc8a03`)
- Criteria verified / unverified: todos os critérios ativos verificados; MV-02 passou; MV-04 após o merge; o que a Spec deixa sem prova está em R-09
- Interrupted or uncommitted paths and their ownership: nenhum além destes artefatos SDD; o `apps/crew/.env.local` do usuário ainda usa o nome antigo da senha do Explorer e não foi editado
- Latest reusable results and stale evidence: EV-46 a EV-48 no candidato atual; AV-02 e AV-10 anteriores substituídos pela mudança na sessão do navegador; AV-05 (EV-44) retida: `Dockerfile.crew`, dependências, argumentos e caminhos de launch inalterados, e `build:crew` repetido; AV-06 (EV-43) retida: o merge e a correção não tocam o workflow nem o gate; verificações do Server (EV-43) retidas, sem mudança no Server; EV-18 e EV-34 substituídos para AV-04 e AV-05; EV-17 (AV-09) retida; EV-02 a EV-04, EV-07 a EV-10 e EV-13 a EV-16 substituídos; EV-11 é histórico de verificação retirada
- Processes/ports started by the task and cleanup: `crew-db` do compose parado; contêiner e imagem de smoke removidos; contêineres de teste encerrados pelo Testcontainers
- Specific blockers: nenhum
- Next action: MV-04 após o merge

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
- EV-12 — ACH-07 (2026-11-29/30, protótipo fora do repositório, `@playwright/mcp` 0.0.84 e Chromium fixados, dois servidores locais). Configuração atual: 14 de 14 caminhos geraram requisição na outra origem (link, `_blank`, `window.open`, script, formulário GET e POST com redirect, redirect de um e dois saltos na aba e em aba nova, `browser_tabs` com URL externa, redirect e contexto isolado). Protótipo da guarda (DT-15): 8 execuções seguidas com 0 requisições externas, 3 de 3 navegações de mesma origem e iframe externo carregado; sonda, páginas públicas do staging (3 execuções) e sanitização de trace com aba nova sem cookie no zip. Descartadas no protótipo: CDP aguardado dentro da rota (travou em redirect de dois saltos em aba nova), CDP em todas as abas (vazou 1 vez) e sonda por bloqueio (página de erro interrompia a navegação seguinte). Ainda não é evidência do candidato.
- EV-13 — revisão 4 (2026-11-30): `format`, `check:code`, `check:types` e `check:architecture` do Crew passaram (152 módulos sem violação).
- EV-14 — AV-02 (2026-11-30): o comando da Spec executa o projeto `unit` inteiro (o `--` não filtra): 12 arquivos, 216 testes passed; a seleção direta de `origin-guard.test.ts` e `browser-session.test.ts` passou com 67 testes; `vitest list --project unit` não inclui testes `*.browser.test.ts`.
- EV-15 — AV-10 (2026-11-30, Chromium e `@playwright/mcp` reais, dois servidores locais): `test:browser` passou três vezes seguidas, 22/22, sem processo Chromium remanescente. Controle negativo: com `isForeign` desligado na guarda, os 11 cenários que dependem dela falharam e os outros 11 passaram; o arquivo foi restaurado antes das três execuções.
- EV-16 — AV-05 (2026-11-30): `build:crew` e `docker build` passaram; usuário `node`; pacotes resolvidos de `/app`; na imagem, sem rede e com o perfil seccomp, a guarda extraída do bundle respondeu à sonda, `about:blank` abriu e uma URL externa terminou em `ERR_BLOCKED_BY_CLIENT`; processos do MCP e do `chromium.launch` com `chromiumSandbox: true` sem `--no-sandbox`; `/health` 200 com env falso contra o `crew-db` local.
- EV-17 — AV-06, AV-07 e AV-09 (2026-11-30): buscas de AV-06 conforme a condição (sem Hermes, sem `REQ-`, nome do workflow no gate, sem a limitação antiga); `check:spec-implementation --require-plan` passou contra `8e42b51af` e `origin/main`; `check:test-integrity` passou contra `8e42b51af` (17 arquivos de teste) e falhou contra `origin/main` (`db5e69ac4`) em arquivos não alterados pela branch.
- EV-18 — correções do Implementation Reviewer (2026-11-30): `format`, `check:code`, `check:types` e `check:architecture` passaram; `test:unit` 12 arquivos, 220 testes; `test:browser` três vezes seguidas, 30/30, sem Chromium remanescente; controle negativo com a guarda desligada: 20 cenários dependentes dela falharam e 10 passaram, arquivo restaurado; AV-05 repetido (bundle com o código atual, usuário `node`, sonda, URL externa `ERR_BLOCKED_BY_CLIENT` sem rede, launches sem `--no-sandbox`, `/health` 200, imagem removida e `crew-db` parado); `check:spec-implementation --require-plan` passou nas duas bases; `check:test-integrity` passou contra `8e42b51af`; buscas de AV-06 conformes.
- EV-19 — provas fora do repositório (2026-11-30): redirects por service worker na aba inicial e em aba nova não geraram requisição externa com a guarda e geraram nos quatro casos sem ela; três páginas públicas do staging abriram em abas novas sem bloqueio; `ExplorerLogin` com Chromium real e respostas locais: login normal preencheu e concluiu, página de login redirecionada não recebeu nada, saída após o e-mail não recebeu a senha, e destino externo falhou o login.
- EV-20 — correções do recheck (2026-11-30): `format`, `check:code`, `check:types` e `check:architecture` passaram; `test:unit` 12 arquivos, 225 testes; `test:browser` três vezes seguidas, 30/30, sem Chromium remanescente; `check:test-integrity` e `check:spec-implementation --require-plan` passaram contra `8e42b51af`. O controle negativo de EV-18 continua válido para os cenários, que só ganharam asserções.
- EV-21 — revisão 5 (2026-11-30): o comando corrigido de AV-02 executou os seis arquivos contratados, 162 testes passed; `check:spec-implementation --require-plan` passou contra `8e42b51af` e `origin/main`. Nenhum código mudou desde EV-20.
- EV-22 — Spec Reviewer, revisão 6 (2026-11-30): rodada 1 `not clear` (SR6-1 médio; SR6-2 a SR6-4 baixos), achados conferidos no código e resolvidos; rodada 2 `clear`, com SR6-5 baixo.
- EV-23 — AV-03 (2026-11-30): o comando da revisão 6 executou os 7 arquivos contratados, 35 testes passed, com PostgreSQL de Testcontainers.
- EV-24 — AV-06 (2026-11-30): buscas por Hermes, `REQ-` e pela limitação antiga vazias; o nome do workflow aparece só no `name:` e no seletor do gate; o diff de `create-release.yaml` contra `origin/main` muda 5 linhas (nome do passo, nome selecionado e mensagens); o gate consulta o head SHA, filtra o PR e usa o run mais recente; em `crew-e2e-testing.yaml` a ancestralidade é o primeiro passo, `e2e` e `conclusion` a exigem, os três checkouts não persistem credenciais e permissões e concurrency conferem; nenhum comando de gerenciador de pacotes e só os três scripts de caller via `node`; regras de destino nas instruções do executor e guarda e `test:browser` em `crew-app-rules.md` e `tooling.md`.
- EV-25 — AV-07 (2026-11-30): `check:spec-implementation --require-plan` passou contra `8e42b51af` e `origin/main` (101 linhas, 12 tasks, revisão 6). Nenhum código mudou desde EV-20.
- EV-26 — tentativa de conclusão (2026-11-30, `/conclude-spec` sem autorização de publicação ou sync): pré-condições não atendidas. Candidato `bae680ad9` mais alterações sem commit; `origin/main` `db5e69ac4`, 5 commits à frente; `check:spec-implementation --require-plan` contra `origin/main` passed; `check:test-integrity` passed contra `8e42b51af` (17 arquivos de teste) e failed contra `origin/main` em arquivos não alterados pela branch; nos secrets do repositório, `E2E_TESTER_API_KEY` não existe (`CREW_API_URL` existe e os `HERMES_*` continuam); Coolify não consultado. Publicação não solicitada.
- EV-27 — Spec Reviewer, revisão 7 (2026-11-30): `clear` com SR7-1 e SR7-2 baixos, resolvidos; confirmação `clear` com SR7-3 baixo.
- EV-28 — revisão 7 (2026-11-30): `check:spec-implementation --require-plan` passou contra `8e42b51af` e `origin/main` (101 linhas); buscas por Hermes e `REQ-` vazias; `infrastructure.md` registra a remoção pendente sem nomear os secrets; `crew-e2e-testing.yaml` não instala dependências e executa do head só os três scripts de caller via `node`. Nenhum código mudou desde EV-20.
- EV-29 — Spec Reviewer, revisão 8 (2026-12-01): `clear`, com SR8-1 a SR8-3 baixos.
- EV-30 — renomeação do secret (2026-12-01): `node --test scripts/tests/seed-database.test.mjs` 8 passed; `check:code` (53 avisos, saída 0), `check:types` e `check:complexity` do `@stardust/server` passed; fora de `documentation/features/**`, nenhuma referência ao nome antigo.
- EV-31 — revisão 8 (2026-12-01): `check:spec-implementation --require-plan` passou contra `8e42b51af` e `origin/main` (101 linhas); `check:test-integrity` passou contra `8e42b51af` (18 arquivos) e falhou contra `origin/main` com 11 erros; buscas por Hermes e `REQ-` vazias, registro de remoção pendente presente em `infrastructure.md`; nos secrets do repositório existem `E2E_TESTER_API_KEY` e os quatro do E2E anterior, e `HERMES_CODE_REVIEWER_API_KEY` não consta; o environment `staging` não tem secrets. Coolify não consultado.
- EV-32 — tentativa de conclusão (2026-12-01, `/conclude-spec` sem autorização de publicação ou sync): candidato `bae680ad9` mais alterações sem commit, sem mudança de código desde EV-30; `main` remoto em `db5e69ac4`; sem PR para a branch. `pnpm run build:crew` e `pnpm --filter @stardust/server run build` passaram; o `mastra build` emitiu o aviso `Invalid Mastra config` (a forma do `export const mastra` é a mesma do `main`; não verificado se o build do `main` o emite). `check:spec-implementation --require-plan` passou contra `8e42b51af`. Prévia somente leitura (`git merge-tree`) do HEAD commitado com `origin/main`: conflitos em `pnpm-lock.yaml` (4 blocos); as alterações sem commit não entram na prévia. Secrets do repositório incluem `E2E_TESTER_API_KEY` e `USER_EXPLORER_PASSWORD`; o environment `staging` não tem secrets; `DATABASE_URL`, `SEED_ADMIN_PASSWORD` e `S3_*` não constam. Coolify não consultado.
- EV-33 — Implementation Reviewer, revisão 8, rodada 1 (2026-12-01): `FAIL` com F1 (alto) a F7; leitura de código, sem executar sensores. A task principal confirmou F1, F2, F3, F5, F6 e F7 por leitura; F4 depende da entrega de sinais do runner do GitHub, não reproduzida.
- EV-34 — correções de ACH-33 a ACH-39 (2026-12-01). Antes das correções, os testes novos falharam em 4 casos do Crew (ACH-33, ACH-35) e 2 dos scripts (ACH-36, ACH-37). Depois: `format`, `check:code`, `check:types` (uma falha de tipo corrigida) e `check:architecture` passaram; AV-02 6 arquivos, 166 testes; AV-04 76 testes; `test:browser` três vezes, 30/30, sem processo Chromium remanescente; `build:crew` passou. Controles negativos: sem a verificação de 20 MB, sem o limite de inicialização e com a guarda desligada nos dois cenários de service worker, os testes falharam; arquivos restaurados. Prova local de sinal: SIGINT enviado só ao `bash` não chegou ao `node` sem `exec` e chegou com `exec`; a entrega pelo runner do GitHub não foi reproduzida. AV-06: buscas vazias; os três checkouts sem credenciais, nenhum gerenciador de pacotes e só os três scripts via `node`; o restante da inspeção não mudou. `check:spec-implementation` passou contra `8e42b51af` e `origin/main`; `check:test-integrity` passou contra `8e42b51af` (18 arquivos de teste). Retidas: AV-03 (suítes de controllers não usam o workflow nem o login) e AV-05 imagem e launches (Dockerfile, dependências e argumentos de launch inalterados).
- EV-35 — recheck do Implementation Reviewer (2026-12-01): `PASS`, leitura de código sem executar sensores. Depois, correções de ACH-40 a ACH-43: `format`, `check:code`, `check:types` e `check:architecture` passaram; AV-02 três vezes, 6 arquivos, 167 testes; sem o limite do trace o teste novo falhou, arquivo restaurado; `build:crew` passou; `check:spec-implementation --require-plan` passou contra `8e42b51af` e `origin/main`; `check:test-integrity` passou contra `8e42b51af` (18 arquivos de teste). AV-10 não repetido: a mudança fica no workflow, fora do projeto `browser`.
- EV-36 — captura de tela enviada pelo usuário (2026-12-01): em "Custom Docker options" de uma aplicação do Coolify consta `--security-opt seccomp=/etc/docker/seccomp-chromium.json`. O recorte não mostra o nome da aplicação nem se houve deploy depois da mudança; a existência e o conteúdo do arquivo no host não foram verificados.
- EV-37 — captura de tela enviada pelo usuário (2026-12-01): variáveis de produção da aplicação `stardust-crew-app` (projeto StarDust Crew), em execução. Constam, somente em runtime, `E2E_TESTER_API_KEY` e `USER_EXPLORER_PASSWORD`; na lista ordenada por nome, `CREW_E2E_EXPLORER_PASSWORD` não consta. Todos os nomes exigidos no boot por `env.ts` estão presentes (`CREW_HOST` tem padrão). Valores não exibidos nem verificados.
- EV-38 — confirmação do usuário (2026-12-01): a opção de seccomp de EV-36 está na aplicação `stardust-crew-app`. A existência e o conteúdo do arquivo no host e a aplicação por um deploy continuam não verificados.
- EV-39 — captura de tela do terminal do usuário (2026-12-01): `scp` de `apps/crew/seccomp-chromium.json` (12997 bytes no repositório, SHA-256 `cc3e61ca…c7849`, commit `2c411bf44`) para `/etc/docker/seccomp-chromium.json` no host `2.25.181.108`, concluído em 100% (13 KB); é o caminho da opção de EV-36. O hash no host não foi calculado e nenhum deploy comprovou o uso do perfil.
- EV-40 — revisão 9 aprovada pelo usuário e aplicada (2026-12-01): Crew `format`, `check:code`, `check:types` e `check:architecture` passaram; AV-02 6 arquivos, 167 testes; AV-03 7 arquivos, 35 testes (Testcontainers); `test:browser` 30/30, sem processo Chromium remanescente; `build:crew` passou; AV-06: buscas vazias, inclusive pelo nome antigo da senha, e o nome do workflow só no `name:` e no gate (workflows não mudaram desde EV-34); `check:spec-implementation --require-plan` passou contra `8e42b51af` e `origin/main`; `check:test-integrity` passou contra `8e42b51af` (18 arquivos de teste); secrets `E2E_TESTER_API_KEY` e `USER_EXPLORER_PASSWORD` no repositório. Retidas: AV-04 (scripts inalterados) e AV-05 imagem e launches (Dockerfile, dependências e argumentos de launch inalterados).
- EV-41 — Implementation Reviewer, revisão 9, recheck (2026-12-01): `PASS`, leitura de código sem executar sensores; retenção de AV-04 e da imagem de AV-05 considerada justificada. ACH-44 corrigido no `plan.md`.
- EV-42 — sync com o `main` (2026-12-01): `origin/main` `db5e69ac4` integrado por merge em `204c45714`. Único conflito: `pnpm-lock.yaml`, resolvido com `pnpm install` (união das dependências dos dois lados; `--frozen-lockfile` passa; versões do Crew inalteradas, salvo o sufixo de peer do `rxjs`). Sete outros arquivos mudaram dos dois lados e foram integrados automaticamente, com as mesmas linhas alteradas pela branch antes e depois do merge. O merge não alterou `apps/crew`, `Dockerfile.crew`, o workflow nem os scripts do E2E, por isso o `PASS` de EV-41 é retido. Novo `fetch` antes de `ready`: `main` ainda em `db5e69ac4`.
- EV-43 — verificações no candidato integrado (2026-12-01): `check:test-integrity --base origin/main` passed (18 arquivos de teste); `check:spec-implementation --base origin/main --require-plan` passed; Crew `check:code`, `check:types`, `check:architecture` e `build:crew` passed; Server `check:code`, `check:types`, `check:complexity` (contra `db5e69ac4`) e `build` passed; teste do seed 8 testes; AV-02 167 testes; AV-03 35 testes; AV-04 76 testes; AV-06: buscas vazias e diff de `create-release.yaml` 5+/5-; AV-10 30/30.
- EV-44 — AV-05 no candidato integrado (2026-12-01): `docker build --file Dockerfile.crew` passed; usuário `node`; perfil seccomp SHA-256 `cc3e61ca…c7849`. Na imagem, sem rede e com o perfil: `playwright-core` e o `cli.js` do MCP resolvidos de `/app`, probe da guarda respondido, `about:blank` aberto, endereço externo com `ERR_BLOCKED_BY_CLIENT` e processos Chromium do MCP e do login sem `--no-sandbox`. Contêiner com credenciais fictícias e `crew-db` local: `/health` 200. Contêiner e imagem removidos; `crew-db` parado.
- EV-45 — `pnpm run check:changed` no candidato integrado contra `db5e69ac4` (2026-12-01): lint, complexidade, tipos de Server e Crew, arquitetura, integridade e testes de scripts (84) passed; Crew unit 12 arquivos, 230 testes; integração 5 arquivos, 24 testes. Saída 2 porque os testes do `apps/server` foram skipped: o único código alterado ali é `seed-config.ts`, coberto por `scripts/tests/seed-database.test.mjs`, executado entre os testes de scripts. Evals do Crew não executados (serviços pagos).
- EV-46 — correção do feedback do PR (2026-12-01): `origin/main` `c5bdc8a03` integrado sem conflito em `9fedcd68a` (seis arquivos: scripts e testes da revisão de PR, `tooling.md` e `conclude-spec-prompt.md`; nada em `apps/crew`). Antes da correção, os dois testes novos de abort falharam por tempo esgotado. Em `e248a26a3`: `format`, `check:code`, `check:types` (a primeira execução falhou com TS2550 nos testes novos, corrigidos) e `check:architecture` passaram; AV-02 6 arquivos, 169 testes; AV-03 7 arquivos, 35 testes; AV-10 três vezes, 30/30; `build:crew` passou; `node --test` de AV-04 e dos dois testes de revisão: 81 de 82 no Node 22.17, em que `run-crew-pr-review.test.mjs` não carrega TypeScript; esse arquivo passou com `--experimental-strip-types` (32 testes; o CI usa Node 24); `check:test-integrity --base origin/main` (18 arquivos) e `check:spec-implementation --require-plan` (101 linhas) passaram. AV-03 e AV-10 rodaram antes da correção de tipo, que mudou só o teste unit da sessão.
- EV-47 — prova temporária com Chromium e `@playwright/mcp` reais, removida depois (2026-12-01): abort em vários instantes da inicialização; 25 execuções canceladas devolveram o motivo do sinal em até 454 ms e, quatro segundos depois, não restava processo do MCP nem do Chromium; três execuções que iniciaram antes do abort serviram de controle positivo (13 processos detectados).
- EV-48 — Implementation Reviewer sobre o delta da correção (2026-12-01): `PASS`, sem achado; leitura do código e das fontes instaladas de `@mastra/mcp` 2.8.0, sem executar sensores.

## Conclusion

- State: `completed`
- Publication: branch `chore/crew-e2e-tester`, PR https://github.com/JohnPetros/stardust/pull/682; correção do feedback em `e248a26a3`, registro em `b7cf62b24`. As conversas de review do PR foram respondidas e resolvidas; o resultado do CI fica no PR.
- Delivery disposition por requisito de PRD: not applicable — entrega exclusivamente técnica, sem PRD.
- Não autorizados nem executados: merge no `main` e deploy.
- Next action: MV-04 após o merge (acompanhamento não bloqueante); limitações em R-09 e na descrição do PR.
