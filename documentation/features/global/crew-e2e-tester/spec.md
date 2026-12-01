---
title: Agente e2e-tester no Crew em substituição ao E2E de release do Hermes
status: in_progress
revision: 9
source:
  - type: issue
    ref: https://github.com/JohnPetros/stardust/issues/670
  - type: direct-request
    ref: Decisões de grilling Q1–Q13 (com Q11a e a revisão da variável de credencial) e revisão de design em quatro seções, confirmadas nesta task em 2026-11-22
scope:
  - apps/crew
  - Dockerfile.crew
  - pnpm-lock.yaml
  - .github/workflows/crew-e2e-testing.yaml
  - .github/workflows/create-release.yaml
  - .github/workflows/crew-app-ci.yaml
  - .github/workflows/hermes-e2e-testing.yaml
  - scripts
  - documentation/infrastructure.md
  - documentation/architecture.md
  - documentation/tooling.md
  - documentation/github-flow.md
  - documentation/sdd.md
  - documentation/prompts/create-release-pr-prompt.md
  - documentation/prompts/open-pr-prompt.md
  - documentation/rules/crew-app-rules.md
last_updated_at: 2026-12-01
---

# Context and scope

## Resultado delimitado

A [Issue #670](https://github.com/JohnPetros/stardust/issues/670) (`chore`, sem PRD nem milestone) substitui o E2E de release executado pelo Hermes por um agente `e2e-tester` hospedado no Crew (`apps/crew`). Depois desta entrega:

- todo PR de release para `production` é bloqueado em `create-release.yaml` até que o workflow `Crew release E2E testing` tenha sucesso para o mesmo PR e o mesmo head SHA;
- o workflow testa, no staging, somente os `RP-*` afetados de cada milestone da release, com um run do `e2e-tester` por milestone;
- cada run devolve veredito por caso de teste e por requisito (`passou`, `não_aplicável`, `falhou`, `bloqueado`), evidências, categoria de causa e sugestão curta de correção para falhas;
- o workflow publica um comentário consolidado em pt-BR no PR e artifacts do Actions por 14 dias;
- o Hermes deixa de existir no repositório (workflow, gate, documentação e secrets).

Modo: completo. Há risco material de segurança (credenciais de staging e traces de navegador), persistência (tabela nova), integração (GitHub ↔ Crew ↔ staging), concorrência (matriz, stop, limites do `App`) e mudança de imagem de runtime.

Não há UI de produto alterada: não há Design Contract nem verificação visual.

## Fora do escopo

- Restringir por origem sub-recursos, iframes, `fetch` e WebSocket do navegador de teste: a guarda de origem (DT-15) vale para documentos de nível superior.
- Abrir issues automaticamente a partir de falhas.
- Reutilizar planos de teste como suíte de regressão.
- Gravação de vídeo.
- Eval ao vivo contra o staging, run real pela API local contra o staging e acompanhamento da primeira release real como verificações desta entrega (Q18); o código da eval ao vivo permanece no repositório.
- Testes do Backoffice e da conta Admin: requisitos exclusivos do Backoffice recebem `não_aplicável`.
- Qualquer execução contra produção, instalação de dependências do head ou execução de código de aplicação do PR (os scripts de caller do head rodam só após a prova de ancestralidade, DV-02).
- Mudanças no comportamento do `pr-reviewer` além do necessário para o `App` e o middleware compartilhados.
- Remoção do secret `HERMES_CODE_REVIEWER_API_KEY`, do antigo revisor de PR: o `main` não o usa; só a cópia desatualizada de `hermes-code-review.yaml` na branch `production` o cita.
- Incluir `apps/crew` ou `scripts/` no sensor `check:complexity` (lacuna registrada em AV-09).

## Divergências registradas da Issue

| ID | Texto da Issue | Decisão desta Spec | Motivo |
| --- | --- | --- | --- |
| DV-01 | executar uma release real com o novo workflow antes de remover o Hermes | um único PR cria o workflow novo, troca o gate e remove o Hermes, sem prova viva pré-merge e sem verificação contratada da primeira release real (Q18, R-09) | um PR de release roda o workflow a partir do head (`main`), então o workflow novo só pode rodar numa release real depois do merge (Q1); o usuário decidiu retirar do Contrato o que depende do staging, cujo Server está desabilitado (Q18) |
| DV-02 | "instruções do SHA base `production`" | `AGENTS.md` vem do SHA base via `git show`; os scripts de chamada rodam do checkout do head da release, sem instalar dependências, e só depois de um passo que exige que o head pertença ao `main` (comparação `main...head_sha` com status `identical` ou `behind`) | na primeira release após o merge o base ainda não contém os scripts novos; a definição do workflow já vem do head; `create-release-pr-prompt.md` exige que a branch de release seja um snapshot de `origin/main` sem commits extras, e o passo de ancestralidade torna isso verificável antes de executar código do head. É uma exceção registrada a "Never execute PR code" (`crew-app-rules.md`) |
| DV-03 | credenciais de staging do Explorer | Crew recebe só `USER_EXPLORER_PASSWORD`, com o mesmo nome e valor do secret do GitHub lido pelo CD de staging do Server, opcional no boot; o e-mail é constante copiada de `seed-accounts.json` | o e-mail da conta Explorer do staging é fixture pública; um único nome para a mesma conta e o mesmo valor (Q21), como exceção registrada em `crew-app-rules.md` à regra de nomes próprios do Crew: não há colisão no `.env.local` raiz, porque o seed de staging lê só variáveis de ambiente e o seed local não usa esse nome; opcional no boot para não exigir o segredo de staging no desenvolvimento do `pr-reviewer` |

## Classificação

- Origem: `issue` (chore) e `direct-request` (decisões de grilling e design desta task).
- Domínio: `global`. Caminho: `documentation/features/global/crew-e2e-tester/`.
- Branch: `chore/crew-e2e-tester`, a partir de `origin/main` (`8e42b51af`).

## Decisões de grilling registradas

| Q | Decisão |
| --- | --- |
| Q1 | Um PR faz tudo: agente, workflow novo, gate, remoção do Hermes e de seus docs/secrets (DV-01). |
| Q2 | Evidências binárias em `crew.agent_run_artifacts` (retenção de 7 dias) servidas por `GET /e2e-tester/v1/runs/:runId/artifacts/:artifactId`; o caller as publica no Actions por 14 dias. |
| Q3 | Login determinístico com `playwright-core` antes de cada caso `explorer`; storage state em arquivo temporário passado ao Playwright MCP (`--isolated --storage-state`) e apagado ao fim; casos marcados `explorer` ou `anonymous`; Admin fora do escopo. |
| Q4 | Prova viva pré-merge pela suíte de evals ao vivo do `e2e-tester` (substituída por Q18). |
| Q5 | O PRD do milestone é lido no head SHA, passado como dado não confiável com limite de tamanho; o plano cita somente `RP-*` afetados que existem nesse PRD. |
| Q6 | Casos sequenciais, um processo Playwright MCP e um navegador isolado por caso; limites: 15 casos por milestone, 5 min e 30 passos de ferramenta por caso, 5 min de planejamento, 75 min por run; job com 90 min; timeout por agente no `App` (o revisor mantém 20 min). |
| Q7 | O caller deriva os RPs afetados por milestone: expande `## Requisitos afetados` de cada PR de origem, intersecta com os IDs do PRD no head e falha o `prepare` se um PR do milestone ficar sem RP; o plano cobre exatamente esse conjunto. |
| Q8 | Crew (não o modelo) inicia e para o tracing; trace só para casos `falhou`, sanitizado e com descarte em caso de suspeita; allowlist de ferramentas sem `browser_evaluate`, run-code, storage, upload e tracing. |
| Q9 | Evals ao vivo com 4 casos (milestone real da Página de Espaço, `RP-99` plantado, requisito só do Backoffice, requisito ambíguo) e seus scorers; o código permanece e deixa de ser verificação contratada (Q18). |
| Q10 | `POST /e2e-tester/v1/runs/:runId/stop`, `App.stopRun`, chamado pelo trap de saída do caller. |
| Q11/Q11a | Chromium dentro da imagem do Crew: estágio `runner` em `node:24-bookworm-slim`, Chromium da revisão do `playwright-core` fixado, usuário `node`, sandbox ligado. Serviço Chromium separado no Coolify foi descartado. |
| Q12 | Planner: Sonnet 5.5. Executor: Sonnet 5.5 e fallback Opus 5.5. Structurer: Haiku 5.5 e fallback Sonnet 5.5. |
| Q13 | Spec escrita na branch `chore/crew-e2e-tester`, checkout limpo a partir de `origin/main`. |
| Q14 | (2026-11-29) Corrigir ACH-07: a navegação de nível superior do navegador do executor passa a ser restrita à origem do staging por qualquer caminho. |
| Q15 | (2026-11-30) Resultado que envolve destino externo: o executor confere o endereço do link na página sem abri-lo; se só puder ser comprovado fora do staging, o caso é `bloqueado` com causa `problema_de_teste_ou_ambiente`. |
| Q16 | (2026-11-30) O login determinístico confere a origem da página antes de preencher cada campo. |
| Q17 | (2026-11-30) Um endereço de link ou bloqueado que contradiz o destino esperado pelo caso (por exemplo produção, `localhost` ou `http` simples onde se espera o staging) é `falhou` com causa `defeito_da_aplicacao`. |
| Q18 | (2026-11-30) Retirar do Contrato o que depende do staging: AV-08, MV-01, MV-03, CA-24 e CA-25 saem, sem reutilizar os IDs; CA-17 e CA-21 passam a ser provados só por verificação automatizada e estática. Todo o código permanece, inclusive a eval ao vivo, o workflow e o gate da release. |
| Q19 | (2026-11-30) O que MV-02 só pode comprovar depois do merge (deploy do Crew e remoção dos secrets do Hermes) passa a MV-04, acompanhamento que não bloqueia `conclude-spec`. |
| Q20 | (2026-12-01) O secret do environment `staging` com a senha do Explorer passa a se chamar `USER_EXPLORER_PASSWORD` (antes `SEED_EXPLORER_PASSWORD`). A renomeação no seed, no seu teste e no CD de staging do Server é manutenção direta, em commit próprio no mesmo branch e fora do mapa desta Spec. |
| Q21 | (2026-12-01) A variável do Crew com a senha do Explorer passa a se chamar `USER_EXPLORER_PASSWORD` (antes `CREW_E2E_EXPLORER_PASSWORD`), o mesmo nome do secret usado pelo seed de staging, como exceção em `crew-app-rules.md`. O nome antigo não é mais lido. O secret do GitHub de mesmo nome é o lido pelo CD de staging; o Contrato não fixa se ele é do repositório ou do environment `staging`, como Q20 o descrevia. |
| Credencial | `USER_EXPLORER_PASSWORD` no runtime do Crew (Q21), opcional no boot; e-mail como constante (DV-03). |

# Implementation Contract

## Requisitos funcionais

| RF | Requisito |
| --- | --- |
| RF-01 | O Crew expõe a API autenticada do agente `e2e-tester`: criar run (`POST /e2e-tester/v1/runs`, `Idempotency-Key` obrigatório), consultar run, parar run e baixar artifact. Usa o ciclo de vida do `App` (idempotência, concorrência por agente, heartbeat, recuperação, retenção e o shutdown atual, descrito em "Runtime Flow") e uma API key própria (`E2E_TESTER_API_KEY`), que não autoriza as rotas do `pr-reviewer` e vice-versa. |
| RF-02 | A fase de planejamento produz até 15 casos de teste a partir do PRD (dado não confiável), do conjunto de RPs afetados e das instruções confiáveis (`AGENTS.md` do base). Cada RP afetado é coberto por ao menos um caso ou declarado `não_aplicável` com motivo; o plano não cita RP fora do conjunto. Plano inválido falha o run com `invalid_plan`. |
| RF-03 | A fase de execução roda os casos em sequência, cada um com um processo Playwright MCP novo e navegador isolado, limites de 5 min e 30 passos, somente as ferramentas da allowlist e navegação de nível superior restrita à origem do staging em todas as abas e por qualquer caminho. Casos `explorer` recebem sessão autenticada por login determinístico; a senha nunca é exposta ao modelo. |
| RF-04 | O resultado contém veredito por caso e por requisito, evidências textuais, e para `falhou`/`bloqueado` a categoria de causa (`defeito_da_aplicacao`, `problema_de_teste_ou_ambiente`, `requisito_ambiguo`) e uma sugestão curta de correção. Um resultado que envolve destino externo é conferido pelo endereço do link, sem abri-lo; se só puder ser comprovado fora do staging, o caso é `bloqueado`/`problema_de_teste_ou_ambiente`; um endereço que contradiz o destino esperado é `falhou`/`defeito_da_aplicacao`. Requisito e milestone são agregados deterministicamente a partir dos casos. A saída final não contém credenciais nem valores de sessão. |
| RF-05 | Screenshots de todos os casos, como capturados, e traces de casos `falhou`, sanitizados pelo Crew, são persistidos somente em `crew.agent_run_artifacts`, com limites de tamanho, retenção de 7 dias e acesso somente por `App.getRunArtifact` com a key do agente. JSON bruto de tool results, `.network`, storage state e credenciais nunca são persistidos; o texto de evidências na saída passa pela mesma varredura de segredos dos traces. |
| RF-06 | Um run pode ser parado: o run em andamento termina como `failed` com código `cancelled`, o navegador e o processo MCP são encerrados e os arquivos temporários são removidos. Timeout e cancelamento são distinguidos. |
| RF-07 | O workflow `Crew release E2E testing` valida a release como o Hermes (título, branch, comparação completa, PRs mergeados, classificação `## PRD`, `## PRDs afetados`/`## PRs sem PRD`, até 10 PRDs, URL de milestone), deriva os RPs afetados por milestone (Q7), verifica a saúde do staging e do Crew, e chama o `e2e-tester` por milestone com `AGENTS.md` do base e o PRD do head, sem instalar dependências do head nem executar código de aplicação do PR; todo job que executa um script do head só roda depois da prova de ancestralidade `main...head_sha` (DV-02). |
| RF-08 | O workflow publica artifacts do Actions por 14 dias (manifest, `result.json` por milestone, screenshots e traces baixados) e cria ou atualiza um único comentário consolidado em pt-BR com o marcador `<!-- crew-release-e2e-conclusion -->`. Todo milestone do manifest aparece no comentário, inclusive com `bloqueado` quando o run falha ou não conclui. O job de conclusão falha se algum milestone não for `passou` ou `não_aplicável`. |
| RF-09 | `create-release.yaml` exige um run concluído com sucesso de `Crew release E2E testing` para o mesmo PR e head SHA antes de criar a tag. |
| RF-10 | O Hermes é removido: `hermes-e2e-testing.yaml`, o gate antigo e as referências em docs vivas e prompts. Os secrets `HERMES_API_URL`, `HERMES_E2E_TESTER_API_KEY`, `HERMES_GITHUB_APP_ID` e `HERMES_GITHUB_APP_PRIVATE_KEY` são removidos do GitHub depois do merge (MV-04); até lá, a documentação viva registra a remoção como pendente, descrevendo os secrets sem os nomear (CA-22). Documentos históricos em `documentation/features/**` e `documentation/reports/**` não mudam. |
| RF-11 | A imagem do Crew executa o Chromium da revisão do `playwright-core` fixado, como usuário `node`, com sandbox ligado, e a aplicação continua iniciando e respondendo `/health`. |
| RF-12 | A documentação viva descreve o agente, o workflow, as variáveis, a exceção de persistência de evidências do Crew e a nomenclatura `RP-*` (no lugar de `REQ-*`). |
| RF-13 | `check:test-integrity` aceita como locais de teste do Crew os diretórios `tests/` exigidos por `crew-app-rules.md` (middlewares, controllers, utils e workflows da raiz; controllers, browser, evals e `tests/` dos agentes) e continua rejeitando testes do Crew fora deles. |

## Critérios de aceitação

| CA | RF | Dado | Quando | Então | Evidência esperada |
| --- | --- | --- | --- | --- | --- |
| CA-01 | RF-01 | Crew com o banco migrado | chamar as quatro rotas sem `Authorization`, com a key do `pr-reviewer` ou com key errada | todas respondem `401 { error: { code: 'unauthorized' } }`; a key do `e2e-tester` não autoriza `/pr-reviewer/v1/*` | AV-03 |
| CA-02 | RF-01 | key válida | `POST /e2e-tester/v1/runs` sem `Idempotency-Key`, com corpo inválido, válido, repetido igual e repetido diferente | `400 missing_idempotency_key`; `400 invalid_input` com os campos; `202 { run_id, status }`; replay devolve o mesmo `run_id`; corpo diferente com a mesma key devolve `409 idempotency_conflict` | AV-03 |
| CA-03 | RF-01 | run existente de outro agente ou id inexistente | `GET /e2e-tester/v1/runs/:runId` | `404 run_not_found`; run próprio devolve `status`, `output` quando `completed` e `error { code, message }` quando `failed` | AV-03 |
| CA-04 | RF-01 | `App` com políticas por agente | executar run do `e2e-tester` e do `pr-reviewer` que excedem o tempo | o do `e2e-tester` falha com `timeout` em 75 min e mensagem "O teste E2E excedeu o tempo limite de 75 minutos."; o do revisor mantém 20 min e a mensagem atual | AV-02 |
| CA-05 | RF-02 | plano estruturado | o plano tem 16 casos, cita RP fora do conjunto, deixa RP afetado sem caso e sem `não_aplicável`, ou é válido | os três primeiros falham o run com `invalid_plan`; o válido segue para a execução | AV-02 |
| CA-06 | RF-03 | sessão de navegador de um caso | listar as ferramentas expostas ao executor | só as 17 ferramentas da allowlist aparecem, sem o parâmetro `filename`; `browser_evaluate`, `browser_run_code_unsafe`, `browser_file_upload`, `browser_network_request`, ferramentas de storage, de rede, de configuração e de DevTools não aparecem; `browser_navigate` ou `browser_tabs` com `url` fora da origem do staging (inclusive `data:` e `file:`) devolve erro de ferramenta sem navegar | AV-02, AV-10 |
| CA-07 | RF-03 | caso `explorer` | o login determinístico falha | o caso termina `bloqueado` com causa `problema_de_teste_ou_ambiente`; o run continua com o próximo caso | AV-02 |
| CA-08 | RF-03 | caso em execução | o caso excede 5 min, atinge 30 passos, ou o tempo restante do run não comporta iniciá-lo | o caso excedido termina `bloqueado`; no último passo o executor recebe `toolChoice: 'none'`; casos sem tempo terminam `bloqueado` e uma limitação é registrada | AV-02 |
| CA-09 | RF-03 | primeira sessão de navegador ou ambiente sem senha | (a) o processo MCP ou o Chromium não inicia, ou a guarda de origem não responde à sonda; (b) `USER_EXPLORER_PASSWORD` está ausente | (a) falha o run com `browser_unavailable`, sem produzir casos `bloqueado` em série; (b) falha o run com `explorer_credentials_missing` antes do planejamento | AV-02, AV-10 |
| CA-10 | RF-04 | resultados de casos | agregar requisitos e milestone | qualquer `falhou` → `falhou`; senão qualquer `bloqueado` → `bloqueado`; todos `não_aplicável` → `não_aplicável`; senão `passou`; `passou` e `falhou` têm ao menos uma evidência; `falhou` e `bloqueado` têm causa e sugestão | AV-02 |
| CA-11 | RF-04, RF-05 | saída final com a senha, um valor de cookie ou token do storage state, o e-mail da conta, um JWT (`eyJ[\w-]+\.[\w-]+\.[\w-]+`) ou uma linha `Authorization:`/`Cookie:`/`Set-Cookie:` | concluir o run | cada ocorrência (no caso dos cabeçalhos, o valor após `:`) é substituída por `[redacted]` e uma limitação é registrada; a saída validada por `e2eTestOutputSchema` não contém o valor | AV-02 |
| CA-12 | RF-05 | caso `falhou` com trace | sanitizar o trace | o zip não tem `.network`, não tem headers, cookies, storage nem opções de autenticação do contexto, contém só o `.trace` e os recursos referenciados por ele; se a varredura encontrar um segredo, um JWT ou `Authorization:`/`Cookie:`/`Set-Cookie:`, ou se a sanitização falhar, o trace é descartado, uma limitação é registrada e os screenshots são mantidos | AV-02 |
| CA-13 | RF-05 | artifacts gravados | um screenshot excede 2 MB, um trace excede 20 MB ou o run excede 100 MB | o artifact não é gravado e uma limitação é registrada; casos `passou` não gravam trace | AV-02 |
| CA-14 | RF-05 | artifact persistido | `GET /e2e-tester/v1/runs/:runId/artifacts/:artifactId` com run próprio, id de outro run e id inexistente | `200` com o binário, `Content-Type`, `Content-Length` e `Cache-Control: no-store`; os outros dois `404 artifact_not_found` | AV-03 |
| CA-15 | RF-05 | artifacts com mais de 7 dias e runs com mais de 30 dias | executar `App.purgeOldRuns` | artifacts com mais de 7 dias são removidos; artifacts de runs removidos caem por cascade; runs recentes e seus artifacts recentes permanecem | AV-02, AV-03 |
| CA-16 | RF-06 | run em andamento, finalizado, inexistente e iniciado em outro processo | `POST /e2e-tester/v1/runs/:runId/stop` | em andamento: `202 { status: 'stopping' }` e depois `failed/cancelled`; finalizado: `200` sem mudança; inexistente: `404 run_not_found`; outro processo: `200` com o estado atual | AV-02, AV-03 |
| CA-17 | RF-06 | sessão aberta | o run do workflow é cancelado, o sinal da sessão é abortado ou a sessão é encerrada | no cancelamento e no abort, `BrowserSession.close()` roda, o cliente MCP é desconectado e os diretórios temporários e o storage state são removidos; após `close()` com navegador real, nenhum processo Chromium sobra; no `App`, stop e timeout produzem `cancelled` ou `timeout` por `resolveFailureCode` | AV-02, AV-10 |
| CA-18 | RF-07 | eventos de PR de release de teste | executar `prepare-crew-e2e-manifest.mjs` | reproduz as validações do Hermes; expande "`RP-01` a `RP-03`", "`RP-04` e `RP-05`" e listas com vírgula; intersecta com os cabeçalhos `RP-*` do PRD no head; falha se um PR ficar sem RP, se houver mais de 10 PRDs ou se a URL do milestone for inválida | AV-04 |
| CA-19 | RF-07 | manifest válido | executar `run-crew-e2e-tester.mjs` contra um Crew falso | envia `AGENTS.md` e PRD dentro dos limites, usa a chave de idempotência contratada, faz polling a cada 10 s até 80 min, chama stop no trap de saída, valida schema, cobertura exata, `head_sha` e milestone, baixa os artifacts e escreve `result.json`; qualquer falha produz `result.json` `bloqueado` com motivo | AV-04 |
| CA-20 | RF-08 | resultados por milestone | executar `publish-crew-e2e-conclusion.mjs` | cria o comentário pt-BR com o marcador estável ou atualiza o existente; resume cada milestone com no máximo 500 caracteres sanitizados; milestone ausente aparece como `bloqueado`; sai com erro se algum milestone não for `passou`/`não_aplicável` | AV-04 |
| CA-21 | RF-09 | PR de release | revisar o passo de verificação de `create-release.yaml` | o passo seleciona o run cujo nome é exatamente o `name:` de `crew-e2e-testing.yaml`, do PR e head SHA; em relação ao gate anterior mudam só o nome do passo, o nome do workflow selecionado e as mensagens, e run ausente, em andamento ou sem sucesso continua falhando o job | AV-06 |
| CA-22 | RF-10, RF-12 | candidato integrado | `git grep -n -i hermes` | nada fora de `documentation/features/**`, `documentation/reports/**` e `CHANGELOG.md`; docs vivas descrevem o agente, o workflow, as variáveis, a exceção de evidências e `RP-*` | AV-06 |
| CA-23 | RF-11 | imagem construída | executar o smoke de imagem | o usuário é `node`; `playwright-core` e `@playwright/mcp/cli.js` resolvem a partir de `/app`; o Chromium fixado abre uma página headless com sandbox; a aplicação responde `/health` | AV-05 |
| CA-26 | RF-13 | repositório de teste do checker | adicionar testes em `apps/crew/src/middlewares/tests/`, `apps/crew/src/mastra/workflows/tests/`, `apps/crew/src/mastra/agents/<agente>/{controllers,browser,evals/fakers,evals/helpers}/tests/` e `apps/crew/src/mastra/agents/<agente>/tests/`, e um teste em `apps/crew/src/mastra/agents/<agente>/schemas/tests/` | os primeiros passam; o último aparece em `forbiddenTestPaths`; `check:test-integrity` contra `origin/main` passa no candidato integrado | AV-04, AV-09 |
| CA-27 | RF-03 | sessão de navegador de um caso, na aba inicial ou em outra | (a) `browser_navigate` ou `browser_tabs` recebe uma `url` externa; (b) um link, `target=_blank`, `window.open`, script, formulário ou redirect HTTP de um ou mais saltos, inclusive em aba nova ou contexto isolado aberto com URL da origem, leva uma aba a outra origem | (a) o wrapper devolve erro de ferramenta sem navegar (CA-06); (b) nenhuma requisição de documento de nível superior chega à outra origem e a navegação é abortada (na aba inicial aparece `ERR_BLOCKED_BY_CLIENT`). Navegação, redirect e popup dentro da origem chegam ao destino; iframes e sub-recursos não mudam; o trace sanitizado continua sendo gerado, sem valor de cookie | AV-02, AV-10 |
| CA-28 | RF-03 | caso `explorer` | a página de login não está na origem do staging antes de um preenchimento, ou o destino após o envio está em outra origem | nenhum campo é preenchido fora do staging, o login falha com `explorer_login_failed` sem gravar storage state utilizável e o caso termina `bloqueado` | AV-02 |

# Technical Contract

## Decisões técnicas

| ID | Decisão | Alternativas descartadas | Motivo e trade-off |
| --- | --- | --- | --- |
| DT-01 | Agente no layout nativo do Mastra, como o `pr-reviewer`: pai `e2e-tester` com subagentes `planner` e `executor`; structurer criado sob demanda como em `PrReviewWorkflow.structureAnswer` | um agente único com ferramentas e saída estruturada | segue `crew-app-rules.md`; separa modelos e instruções por fase (Q12) e mantém "nunca interpretar texto livre como sucesso" |
| DT-02 | Workflow `e2e-test` com passos `plan`, `execute-cases` e `aggregate`, `shouldPersistSnapshot: () => false`, sem memória de agente | passos por caso no grafo do workflow | o número de casos é dinâmico; sem snapshot e sem memória, tool results não chegam ao schema `mastra` |
| DT-03 | `BrowserSession` usa `MCPClient` de `@mastra/mcp` com servidor stdio `process.execPath` + `@playwright/mcp/cli.js`, `registerProcessHooks: false`, `inheritDefaultEnv: false` e env mínimo | `npx @playwright/mcp`; servidor HTTP compartilhado | sem rede nem cache do npx em runtime; processo por caso garante isolamento e encerramento |
| DT-04 | `playwright-core` fixado exatamente na versão de que `@playwright/mcp` depende; `executablePath` vem de `chromium.executablePath()` com `PLAYWRIGHT_BROWSERS_PATH` | Chromium do sistema (Debian) | uma única revisão de Chromium para login e MCP; versões diferentes baixariam dois navegadores |
| DT-05 | `fflate` gera o `trace.zip` sanitizado | um artifact por arquivo do trace | um único artifact que `playwright show-trace` abre; dependência pequena sem dependências transitivas |
| DT-06 | `bundler.externals` do Mastra inclui `playwright-core` e `@playwright/mcp` | deixar o bundler empacotar | os dois resolvem arquivos e binários pelo caminho do pacote e o MCP é iniciado como processo filho; precisam existir em `.mastra/output/node_modules` |
| DT-07 | Wrapper de ferramentas no `BrowserSession`: filtra pela allowlist, remove o parâmetro `filename` e rejeita qualquer `url` fora da origem permitida (`allowedOrigin`, o staging) em `browser_navigate` e `browser_tabs` | confiar só nas instruções; `--allowed-origins` | `--allowed-origins` não é fronteira de segurança (documentação do Playwright MCP); o wrapper recusa cedo, com erro legível, inclusive `data:` e `file:`, que a interceptação de rede não vê; sem `filename`, os arquivos ficam no `--output-dir` do caso |
| DT-08 | O `App` recebe políticas por agente (`agentPolicies`) com timeout e mensagens de falha, e `RunWorkflow` recebe `runId` | timeout global maior | o revisor mantém 20 min e suas mensagens; o workflow grava artifacts no run correto |
| DT-09 | Três scripts de caller com testes `node --test` | um script com subcomandos | testes determinísticos da derivação de RPs (Q7) e do comentário, isolados da chamada ao Crew |
| DT-10 | Comentário publicado com `github.token` (`pull-requests: write`) | GitHub App do Hermes | remove os secrets `HERMES_GITHUB_APP_*`; o PR de release é do próprio repositório |
| DT-11 | Versões fixadas: `@mastra/mcp` `2.8.0` (peer `@mastra/core >=1.79`), `@playwright/mcp` `0.0.84` (2026-10-31), `playwright-core` `1.65.0-alpha-2026-10-30` (a dependência exata de `@playwright/mcp@0.0.84`), `fflate` `0.8.3` | `@mastra/mcp` 2.9+ exige `@mastra/core >=1.83`; `@playwright/mcp` 0.0.85+ tem menos de duas semanas | compatível com `@mastra/core` `1.81.0` instalado; o `@playwright/mcp` só publica dependências alpha do Playwright |
| DT-12 | Requisitos exclusivos do Backoffice e da conta Admin são `não_aplicável` | testar Backoffice com Admin | escopo de Q3; o Backoffice não está no staging da Web App testado |
| DT-13 | Ordem de agregação: `falhou` > `bloqueado` > `passou`; `não_aplicável` só quando todos os casos são `não_aplicável` | média ou maioria | conservadora: uma falha nunca é mascarada |
| DT-14 | O Chromium roda com sandbox ligado sob um perfil seccomp customizado, `apps/crew/seccomp-chromium.json` (o perfil padrão do Docker com `clone`, `unshare` e criação de user namespaces permitidos, derivado do perfil publicado pelo Playwright), aplicado ao container do Crew no Coolify por `--security-opt seccomp=<caminho no host>`; o MCP recebe `--sandbox` e o login `chromiumSandbox: true` | `--no-sandbox` com risco aceito; `seccomp=unconfined` | decisão do usuário em 2026-11-22 ao reabrir a Q11a (R-01): AV-05 provou que o sandbox não inicia sob o perfil padrão; um perfil dedicado mantém o isolamento do navegador dirigido por LLM; exige configurar o Coolify (MV-02) |
| DT-15 | Guarda de origem dentro do processo MCP, carregada por `--init-page` a partir de um arquivo gerado em `caseDirectory`: `context.route` bloqueia toda navegação de nível superior para outra origem, em qualquer aba; a primeira aba, interceptada antes de navegar, usa também uma sessão CDP `Fetch` (recursos `Document`) para bloquear os saltos de redirect; nas demais abas cada navegação é resolvida um salto por vez com `route.fetch({ maxRedirects: 0 })`, um redirect permitido vira uma nova navegação (meta refresh), cada cadeia tem no máximo 20 saltos e uma falha ao resolver um salto aborta a navegação como falha de rede, nunca como bloqueio | `--allowed-origins` (não cobre redirects e restringiria os sub-recursos da aplicação); só o wrapper; CDP em todas as abas (travamento e vazamento intermitente observados em abas novas); `--host-resolver-rules` (bloquearia a API do staging) | decisão do usuário em 2026-11-29 de corrigir a limitação ACH-07, reproduzida em 14 caminhos (EV-12). Custos aceitos: a interceptação desativa o cache HTTP do navegador; fora da primeira aba um redirect permitido perde o `Referer` e um 307/308 de formulário vira GET; sub-recursos, iframes, `fetch` e WebSocket seguem sem restrição de origem |
| DT-16 | O login determinístico confere a origem da página imediatamente antes de preencher cada campo e exige a origem do staging, fora de `/auth`, no destino | guarda de rede no navegador de login; não conferir | Q16: o login é código determinístico, então a conferência basta; ele não usa a guarda de DT-15. O preenchimento usa o campo do documento conferido; resta, como risco aceito, uma navegação confirmada durante a própria inserção do texto |

## Riscos e condições de parada

| ID | Risco | Condição de parada |
| --- | --- | --- |
| R-01 | O sandbox do Chromium pode não iniciar como usuário não root sob o perfil seccomp padrão do Docker | se AV-05 falhar por sandbox, o Builder para e o main task reabre Q11a com o usuário (perfil seccomp no Coolify ou `--no-sandbox` com aceite registrado); não desligar o sandbox por conta própria |
| R-02 | `mastra build` pode não instalar os externals em `.mastra/output/node_modules` | se AV-05 não resolver os pacotes a partir de `/app`, registrar a divergência e emendar a Spec antes de mudar o `Dockerfile.crew` de outra forma |
| R-03 | Memória: até 3 runs do `e2e-tester` por container, cada um com um Chromium | o consumo não é medido por esta Spec (Q18); mudança de limite exige emenda |
| R-04 | PRs que citam vários PRDs misturam IDs `RP-*` de PRDs distintos em `## Requisitos afetados` | a interseção com o PRD do milestone mantém IDs que existem nele; inclusão a mais é aceita (testa mais), registrada como limitação conhecida |
| R-05 | O e-mail constante da conta Explorer pode divergir do seed | o login falha e o caso vira `bloqueado`/`problema_de_teste_ou_ambiente`; a constante referencia o arquivo de origem em comentário |
| R-06 | Quando o CD implantar o merge, o Crew de produção falha no boot sem `E2E_TESTER_API_KEY`; sem `USER_EXPLORER_PASSWORD` ele sobe e todo run do `e2e-tester` falha com `explorer_credentials_missing` | MV-02 deve ser concluído antes do merge |
| R-07 | O perfil seccomp customizado precisa existir no host do Coolify e ser aplicado ao container do Crew; sem ele, o run falha com `browser_unavailable` | MV-02 inclui a configuração; AV-05 só passa com o perfil; mudar para `--no-sandbox` exige nova decisão do usuário |
| R-08 | A guarda depende de comportamentos do `@playwright/mcp` e do Chromium fixados (`--init-page` concluído antes da primeira navegação e interceptação por CDP) | sem resposta à sonda, o primeiro caso falha o run com `browser_unavailable`; toda troca de `@playwright/mcp` ou `playwright-core` executa `test:browser` (AV-10), obrigação registrada em `crew-app-rules.md`; com falha, a versão não é adotada |
| R-09 | Sem prova ao vivo (Q18): nenhum caso autenticado foi comprovado no staging; julgamento do modelo, login real, custo, duração, memória, o workflow numa release real e a composição de produção em `mastra/index.ts` além da compilação e do boot (ponte `runWorkflow` do abort a `run.cancel()`, `RUN_ID_KEY`, registro do workflow, rotas e políticas) não são verificados, e o Hermes sai no mesmo PR | a primeira release após o merge é o primeiro uso real; milestone `falhou` ou `bloqueado` faz o gate recusar a release; correção por emenda ou Spec nova; a qualidade do agente não é declarada comprovada |

## Conceitos novos

### Política por agente (`AgentPolicy`, `App`)

- Propósito: permitir timeout e mensagens de falha diferentes por agente sem mudar o revisor.
- Dono: `apps/crew/src/app.ts`.
- Entrada: `agentPolicies?: Record<string, AgentPolicy>` em `AppDependencies`; `AgentPolicy = { timeoutMs: number; failureMessages?: Record<string, string> }`.
- Comportamento: `executeRun` usa `agentPolicies[run.agent]?.timeoutMs ?? runTimeoutMs`.
- Códigos de falha: `RUN_FAILURES` (agnóstico de agente) ganha só `cancelled` ("A execução foi cancelada."). Códigos próprios de um agente (`invalid_plan`, `browser_unavailable` e `explorer_credentials_missing` no `e2e-tester`) existem apenas nas `failureMessages` da sua política. `resolveFailureCode(agent, error, signal)` aceita um código de `details.code` quando ele está em `RUN_FAILURES` ou nas `failureMessages` do agente (exceto `interrupted`); senão `workflow_failed`. A mensagem gravada é `failureMessages[code] ?? RUN_FAILURES[code]`. Os códigos e mensagens atuais do revisor não mudam.
- Abort: com o sinal abortado, lê `details.code` de `signal.reason`; `cancelled` → `cancelled`, qualquer outro → `timeout`.
- Retenção de artifacts: constante `ARTIFACT_RETENTION_MS` (7 dias) em `app.ts`, ao lado de `RETENTION_MS`; o `App` não importa nada de `src/mastra/agents/`.

### Parada de run (`App.stopRun`)

- Assinatura: `stopRun(agent: string, runId: string): Promise<AgentRun>`.
- Fonte de verdade: `crew.agent_runs` e o mapa em memória `inFlightRuns`, que passa a guardar o `AbortController` do run.
- Run inexistente ou de outro agente: `AppError` `run_not_found`.
- Run finalizado (`completed`/`failed`): devolve sem mudar.
- Run em andamento neste processo: `markStopping([runId])`, depois `controller.abort(new AppError(..., { code: 'cancelled' }))`; devolve o run com `status: 'stopping'`. O desfecho final é `failed/cancelled`, gravado por `recordFailure`.
- Run não encontrado em `inFlightRuns` (outro processo ou reinício): devolve o estado atual; a recuperação de runs obsoletos o encerra como `interrupted`.
- Idempotente: chamadas repetidas não geram erro.

### Artifact de run (`AgentRunArtifact`)

- Propósito: evidência binária (screenshot ou trace sanitizado) de um run.
- Dono: `apps/crew/src/database/` (modelo e repositório); gravado pelo workflow `e2e-test`; servido pelo controller via `App.getRunArtifact`.
- Ciclo de vida: criado durante `execute-cases`; removido por `App.purgeOldRuns` após 7 dias ou por cascade do run.
- Autorização: só é lido por `App.getRunArtifact(agent, runId, artifactId)`, que primeiro exige `getRun(agent, runId)`.
- Referência na saída: `cases[].artifacts[] = { id, kind, content_type, bytes }`; o binário nunca entra no JSON do run.

### Sessão de navegador (`BrowserSession`)

- Propósito: isolar um caso num processo Playwright MCP com navegador próprio.
- Dono: `apps/crew/src/mastra/agents/e2e-tester/browser/browser-session.ts`.
- Métodos:
  - `static start(options: { caseDirectory: string; storageStatePath?: string; signal: AbortSignal }, dependencies?: BrowserSessionDependencies): Promise<BrowserSession>`, com `allowedOrigin` entre as dependências (padrão `STAGING_WEB_URL`), que governa o wrapper e a guarda; a composição de produção nunca o sobrescreve, só os testes;
  - `tools(): ToolsInput` — ferramentas da allowlist, com o wrapper de DT-07;
  - `startTracing(): Promise<void>` e `stopTracing(): Promise<string>` (devolve o diretório do trace), chamadas só pelo workflow;
  - `collectScreenshots(): Promise<string[]>` — caminhos de imagens em `--output-dir`;
  - `close(): Promise<void>` — `disconnect()` do `MCPClient`, encerra o processo filho e remove `caseDirectory`; idempotente.
- Argumentos do servidor: `--headless`, `--isolated`, `--sandbox` (DT-14), `--executable-path <chromium>`, `--output-dir <caseDirectory>/output`, `--caps devtools`, `--image-responses allow`, `--init-page <caseDirectory>/origin-guard.cjs` e `--storage-state <arquivo>` quando o caso é `explorer`.
- Inicialização: grava a fonte da guarda de origem, inicia o servidor, navega para `ORIGIN_GUARD_PROBE_URL`, exige `ORIGIN_GUARD_READY_TITLE` na resposta e volta para `about:blank`, antes de qualquer trace.
- Env do processo: somente `PATH`, `HOME=<caseDirectory>` e `PLAYWRIGHT_BROWSERS_PATH` quando definido.
- Falha ao iniciar (inclusive sonda sem resposta): `AppError` com código `browser_unavailable`.

### Guarda de origem (`origin-guard`)

- Propósito: impedir que qualquer aba carregue um documento de nível superior de fora da origem permitida.
- Dono: `apps/crew/src/mastra/agents/e2e-tester/browser/origin-guard.ts`.
- Declarações: `ORIGIN_GUARD_PROBE_URL = 'http://origin-guard.invalid/ready'`, `ORIGIN_GUARD_READY_TITLE = 'origin-guard-ready'` e `buildOriginGuardSource(allowedOrigin: string): string`.
- A fonte é CommonJS autocontida, com `default({ page })`, mantida como texto porque o bundler pode reescrever o corpo de funções; a origem entra serializada com `JSON.stringify`.
- Comportamento (DT-15): a sonda é atendida pelas duas camadas; iframes e requisições que não são navegação seguem sem mudança; falha ao instalar a guarda propaga como erro da ferramenta; falha ao resolver um salto aborta a navegação como falha de rede; a cadeia de redirects de uma aba que não é a primeira é abortada depois de 20 saltos.

### Login determinístico (`ExplorerLogin`)

- Propósito: obter a sessão da conta Explorer sem expor a senha ao modelo.
- Dono: `apps/crew/src/mastra/agents/e2e-tester/browser/explorer-login.ts`.
- Método: `login(options: { directory: string; signal: AbortSignal }): Promise<{ storageStatePath: string; secretValues: string[] }>`.
- Comportamento: abre o Chromium fixado com `playwright-core` e `chromiumSandbox: true` (DT-14), acessa `${STAGING_WEB_URL}/auth/sign-in`, preenche `EXPLORER_EMAIL` e `env.USER_EXPLORER_PASSWORD` conferindo a origem antes de cada preenchimento (DT-16), aguarda até 30 s por uma URL da origem do staging fora de `/auth`, grava o storage state em `<directory>/storage-state.json` com permissão `0600` e fecha o navegador.
- `secretValues`: valores de cookies e entradas de storage com 16 caracteres ou mais, usados pela sanitização e pela redação.
- Falha: `AppError` `explorer_login_failed`, que o workflow converte em caso `bloqueado`/`problema_de_teste_ou_ambiente`.

### Sanitizador de trace (`TraceSanitizer`)

- Propósito: produzir um trace publicável sem dados de sessão.
- Dono: `apps/crew/src/mastra/agents/e2e-tester/browser/trace-sanitizer.ts`.
- Método: `sanitize(input: { traceDirectory: string; secretValues: string[] }): Promise<{ status: 'sanitized'; zip: Buffer } | { status: 'rejected'; reason: string }>`.
- Passos: descarta `.network`; no `.trace`, remove dos eventos de contexto `extraHTTPHeaders`, `httpCredentials`, `storageState`, `cookies` e cabeçalhos; mantém só recursos referenciados pelo `.trace` (snapshots e screencast); varre o resultado por `secretValues`, a senha, o e-mail, JWT (`eyJ[\w-]+\.[\w-]+\.[\w-]+`) e `Authorization:`/`Cookie:`/`Set-Cookie:`; compacta com `fflate`.
- Qualquer correspondência ou erro: `rejected` (nunca lança).

### Plano e resultado de caso

- `TestPlan` (`schemas/test-plan-schema.ts`): `cases[0..15] = { id: /^CT-\d{2}$/, title ≤200, requirements: RP[] ≥1, auth: 'explorer'|'anonymous', objective ≤1000, steps[≤15] ≤300, expected ≤1000 }` e `not_applicable[] = { requirement, reason ≤500 }`.
- `CaseResult` (`schemas/case-result-schema.ts`): `{ status, summary ≤1000, observed ≤4000, evidence[≤20] ≤500, failure?: { cause, fix_suggestion ≤500 } }`; `failure` obrigatório para `falhou` e `bloqueado`, proibido para os demais.

## Expected file tree

```text
apps/crew/
├── package.json                                                         [M]
├── .env.example                                                         [M]
├── seccomp-chromium.json                                                [N]
├── vitest.config.mts                                                    [M]
├── vitest.evals.config.mts                                              [M]
└── src/
    ├── app.ts                                                           [M]
    ├── app.test.ts                                                      [M]
    ├── env.ts                                                           [M]
    ├── middlewares/
    │   ├── agent-api-key-middleware.ts                                  [M]
    │   ├── error-middleware.ts                                          [M]
    │   └── tests/error-middleware.test.ts                               [M]
    ├── database/
    │   ├── schema.ts                                                    [M]
    │   ├── models/agent-run-artifacts-model.ts                          [N]
    │   ├── repositories/agent-run-artifacts-repository.ts               [N]
    │   └── migrations/
    │       ├── 0001_agent_run_artifacts.sql                             [G]
    │       └── meta/
    │           ├── 0001_snapshot.json                                   [G]
    │           └── _journal.json                                        [G]
    └── mastra/
        ├── index.ts                                                     [M]
        ├── run-id-key.ts                                                [N]
        ├── agents/pr-reviewer/controllers/tests/
        │   ├── pr-reviewer-rest-fixture.ts                              [M]
        │   └── pr-reviewer-create-run-controller.test.ts                [M]
        ├── workflows/
        │   ├── e2e-test-workflow.ts                                     [N]
        │   ├── pr-review-workflow.ts                                    (unchanged)
        │   └── tests/e2e-test-workflow.test.ts                          [N]
        └── agents/e2e-tester/
            ├── config.ts                                                [N]
            ├── instructions.md                                          [N]
            ├── subagents/
            │   ├── planner/config.ts                                    [N]
            │   ├── planner/instructions.md                              [N]
            │   ├── executor/config.ts                                   [N]
            │   └── executor/instructions.md                             [N]
            ├── constants/
            │   ├── e2e-tester-agent.ts                                  [N]
            │   ├── e2e-tester-models.ts                                 [N]
            │   ├── e2e-tester-limits.ts                                 [N]
            │   ├── e2e-tester-failures.ts                               [N]
            │   ├── staging-target.ts                                    [N]
            │   ├── browser-tools-allowlist.ts                           [N]
            │   ├── structuring-instructions.ts                          [N]
            │   ├── model-prices.ts                                      [N]
            │   └── eval-budgets.ts                                      [N]
            ├── browser/
            │   ├── browser-session.ts                                   [N]
            │   ├── explorer-login.ts                                    [N]
            │   ├── trace-sanitizer.ts                                   [N]
            │   ├── origin-guard.ts                                      [N]
            │   └── tests/
            │       ├── browser-session.test.ts                          [N]
            │       ├── trace-sanitizer.test.ts                          [N]
            │       ├── origin-guard.test.ts                             [N]
            │       └── origin-guard.browser.test.ts                     [N]
            ├── controllers/
            │   ├── e2e-tester-create-run-controller.ts                  [N]
            │   ├── e2e-tester-get-run-controller.ts                     [N]
            │   ├── e2e-tester-stop-run-controller.ts                    [N]
            │   ├── e2e-tester-get-artifact-controller.ts                [N]
            │   └── tests/
            │       ├── e2e-tester-rest-fixture.ts                       [N]
            │       ├── e2e-tester-create-run-controller.test.ts         [N]
            │       ├── e2e-tester-get-run-controller.test.ts            [N]
            │       ├── e2e-tester-stop-run-controller.test.ts           [N]
            │       └── e2e-tester-get-artifact-controller.test.ts       [N]
            ├── schemas/
            │   ├── e2e-test-input-schema.ts                             [N]
            │   ├── e2e-test-output-schema.ts                            [N]
            │   ├── test-plan-schema.ts                                  [N]
            │   ├── case-result-schema.ts                                [N]
            │   └── eval-case-schema.ts                                  [N]
            ├── types/
            │   ├── e2e-test-input.ts                                    [N]
            │   ├── e2e-test-output.ts                                   [N]
            │   ├── test-case.ts                                         [N]
            │   ├── case-result.ts                                       [N]
            │   └── eval-case.ts                                         [N]
            ├── evals/
            │   ├── datasets/
            │   │   ├── galaxy-page-milestone-case.json                  [N]
            │   │   ├── planted-missing-button-case.json                 [N]
            │   │   ├── backoffice-only-requirement-case.json            [N]
            │   │   └── ambiguous-requirement-case.json                  [N]
            │   ├── helpers/e2e-eval-helper.ts                           [N]
            │   └── scorers/
            │       ├── valid-output-scorer.ts                           [N]
            │       ├── coverage-scorer.ts                               [N]
            │       ├── evidence-scorer.ts                               [N]
            │       ├── planted-verdicts-scorer.ts                       [N]
            │       ├── credentials-leak-scorer.ts                       [N]
            │       ├── cost-scorer.ts                                   [N]
            │       └── duration-scorer.ts                               [N]
            └── tests/
                ├── e2e-tester-fixture.ts                                [N]
                └── e2e-tester.test.ts                                   [N]
Dockerfile.crew                                                          [M]
pnpm-lock.yaml                                                           [G]
.github/workflows/
├── crew-e2e-testing.yaml                                                [N]
├── create-release.yaml                                                  [M]
├── crew-app-ci.yaml                                                     [M]
└── hermes-e2e-testing.yaml                                              [D]
scripts/
├── check-test-integrity.mjs                                             [M]
├── prepare-crew-e2e-manifest.mjs                                        [N]
├── run-crew-e2e-tester.mjs                                              [N]
├── publish-crew-e2e-conclusion.mjs                                      [N]
└── tests/
    ├── check-test-integrity.test.mjs                                    [M]
    ├── prepare-crew-e2e-manifest.test.mjs                               [N]
    ├── run-crew-e2e-tester.test.mjs                                     [N]
    └── publish-crew-e2e-conclusion.test.mjs                             [N]
documentation/
├── architecture.md                                                      [M]
├── infrastructure.md                                                    [M]
├── tooling.md                                                           [M]
├── github-flow.md                                                       [M]
├── sdd.md                                                               [M]
├── prompts/create-release-pr-prompt.md                                  [M]
├── prompts/open-pr-prompt.md                                            [M]
└── rules/crew-app-rules.md                                              [M]
```

## Mapa canônico de paths afetados

### apps/crew — manifest, ambiente e testes

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/crew/package.json` | Modify | dependências | adiciona `@mastra/mcp` `2.8.0`, `@playwright/mcp` `0.0.84`, `playwright-core` `1.65.0-alpha-2026-10-30` e `fflate` `0.8.3`, todas exatas (DT-11); adiciona o script `test:browser` (`vitest run --project browser`); demais scripts inalterados | AV-01, AV-05, AV-10 |
| `apps/crew/.env.example` | Modify | `E2E_TESTER_API_KEY`, `USER_EXPLORER_PASSWORD` | documenta as duas chaves sem valores reais | AV-06 |
| `apps/crew/seccomp-chromium.json` | Create | perfil seccomp | DT-14: perfil padrão do Docker com `clone`, `unshare` e user namespaces permitidos, derivado do perfil publicado pelo Playwright; aplicado no Coolify; JSON válido | AV-05, MV-02 |
| `apps/crew/vitest.config.mts` | Modify | `test.env` | adiciona valores falsos para `E2E_TESTER_API_KEY` (≥32 caracteres) e `USER_EXPLORER_PASSWORD` (≥12 caracteres); novo projeto `browser` com `src/mastra/agents/*/browser/tests/**/*.browser.test.ts`, sequencial e com timeout de 180 s, excluído do projeto `unit` | AV-02, AV-03, AV-10 |
| `apps/crew/vitest.evals.config.mts` | Modify | `test.env` | adiciona `E2E_TESTER_API_KEY` falso; `USER_EXPLORER_PASSWORD` e `ANTHROPIC_API_KEY` vêm do `.env.local` | AV-01 |
| `apps/crew/src/env.ts` | Modify | `envSchema` | `E2E_TESTER_API_KEY: z.string().min(32)` obrigatória (o boot falha fechado sem ela) e `USER_EXPLORER_PASSWORD: z.string().min(12).optional()`; sem a senha, o `pr-reviewer` funciona e todo run do `e2e-tester` falha com `explorer_credentials_missing` | AV-01 |

### apps/crew — App e middlewares

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/crew/src/app.ts` | Modify | `AgentPolicy`, `agentPolicies?`, `agentRunArtifactsRepository` (obrigatório), `ARTIFACT_RETENTION_MS`, `RunWorkflow(workflowId, inputData, { abortSignal, runId })`, `stopRun(agent, runId): Promise<AgentRun>`, `getRunArtifact(agent, runId, artifactId): Promise<AgentRunArtifact>`, `purgeOldRuns()` | conceitos "Política por agente" e "Parada de run"; `inFlightRuns` guarda o `AbortController`; `purgeOldRuns` também chama `removeCreatedBefore(now − ARTIFACT_RETENTION_MS)` e continua devolvendo o número de runs removidos; `getRunArtifact` lança `artifact_not_found` | AV-02 |
| `apps/crew/src/app.test.ts` | Modify | testes | timeout e mensagens por agente; revisor inalterado; `stopRun` nos quatro estados; `cancelled` × `timeout`; `runId` repassado; purge de artifacts; `getRunArtifact` com run de outro agente | AV-02 |
| `apps/crew/src/mastra/agents/pr-reviewer/controllers/tests/pr-reviewer-rest-fixture.ts` | Modify | `new App({...})` | passa um `AgentRunArtifactsRepository` (dependência obrigatória nova); rotas do revisor inalteradas | AV-03 |
| `apps/crew/src/mastra/agents/pr-reviewer/controllers/tests/pr-reviewer-create-run-controller.test.ts` | Modify | teste | `POST /pr-reviewer/v1/runs` com a key do `e2e-tester` responde `401` (CA-01) | AV-03 |
| `apps/crew/src/middlewares/agent-api-key-middleware.ts` | Modify | `type ApiKeyAgent = 'pr-reviewer' \| 'e2e-tester'` | `'e2e-tester'` → `env.E2E_TESTER_API_KEY`; comparação por hash constante inalterada | AV-03 |
| `apps/crew/src/middlewares/error-middleware.ts` | Modify | `STATUS_BY_CODE` | `artifact_not_found: 404` | AV-03 |
| `apps/crew/src/middlewares/tests/error-middleware.test.ts` | Modify | teste | `artifact_not_found` responde `404` | AV-02 |

### apps/crew — database

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/crew/src/database/models/agent-run-artifacts-model.ts` | Create | `agentRunArtifactKindEnum`, `AgentRunArtifactsModel`, `AgentRunArtifact` | tabela `crew.agent_run_artifacts` descrita em "Persistência" | AV-03 |
| `apps/crew/src/database/schema.ts` | Modify | exports | exporta o modelo novo para Drizzle e drizzle-kit | AV-03 |
| `apps/crew/src/database/repositories/agent-run-artifacts-repository.ts` | Create | `AgentRunArtifactsRepository`: `add({ runId, kind, contentType, data }): Promise<{ id: string; bytes: number }>`, `findByRunAndId(runId, id): Promise<AgentRunArtifact \| null>`, `removeCreatedBefore(date): Promise<number>`; `DrizzleAgentRunArtifactsRepository` | `add` calcula `bytes` e `sha256`; nenhum método lista binários de vários runs | AV-03 |
| `apps/crew/src/database/migrations/0001_agent_run_artifacts.sql` | Generate | migration | fonte: modelo novo; comando: `pnpm --filter @stardust/crew run db:migration:generate --name agent_run_artifacts`; não editar à mão | AV-03 |
| `apps/crew/src/database/migrations/meta/0001_snapshot.json` | Generate | snapshot drizzle-kit | mesmo comando | AV-03 |
| `apps/crew/src/database/migrations/meta/_journal.json` | Generate | journal drizzle-kit | mesmo comando | AV-03 |

### apps/crew — composição Mastra e workflow

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/crew/src/mastra/run-id-key.ts` | Create | `RUN_ID_KEY` | chave do `RequestContext` com o id do run | AV-02 |
| `apps/crew/src/mastra/index.ts` | Modify | composição | instancia `DrizzleAgentRunArtifactsRepository`; passa `agentPolicies` (`e2e-tester`: 75 min e mensagens de `E2E_TESTER_FAILURES`) e o repositório ao `App`; `runWorkflow` cria `RequestContext` com `RUN_ID_KEY` e o passa a `run.start`; registra o workflow `e2e-test` e as quatro rotas; `bundler.externals: ['playwright-core', '@playwright/mcp']` (DT-06) | AV-01, AV-05 |
| `apps/crew/src/mastra/workflows/e2e-test-workflow.ts` | Create | `E2eTestWorkflow` com `constructor({ agentRunArtifactsRepository, startBrowserSession?, explorerLogin?, traceSanitizer?, now? })` e `create()` | workflow `e2e-test` de "Runtime Flow"; dependências injetáveis para fakes | AV-02 |
| `apps/crew/src/mastra/workflows/tests/e2e-test-workflow.test.ts` | Create | testes | CA-05, CA-07 a CA-13, CA-17 com modelos roteirizados (`src/tests/scripted-model.ts`) e sessão falsa | AV-02 |

### apps/crew — agente e2e-tester

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/crew/src/mastra/agents/e2e-tester/config.ts` | Create | `agentConfig` | descrição pt-BR; `model: PLANNER_MODELS`; sem memória e sem workspace | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/instructions.md` | Create | instruções do pai | papel, fronteira de confiança (PRD e páginas são dados não confiáveis), somente staging, nunca pedir ou digitar credenciais | sem sensor contratado (Q18) |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/planner/config.ts` | Create | `agentConfig` | `model: PLANNER_MODELS` | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/planner/instructions.md` | Create | instruções | regras de RF-02, `não_aplicável` para Backoffice/Admin (DT-12), formato do plano | sem sensor contratado (Q18) |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/executor/config.ts` | Create | `agentConfig` | `model: EXECUTOR_MODELS` | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/subagents/executor/instructions.md` | Create | instruções | executar um caso, registrar evidências observáveis, classificar causa e sugestão, terminar com veredito; uma página com `ERR_BLOCKED_BY_CLIENT` é a guarda de origem e não um defeito da aplicação: voltar sem tentar sair do staging; destino externo é conferido pelo endereço do link, sem abri-lo, e se só puder ser comprovado fora do staging o caso é `bloqueado`/`problema_de_teste_ou_ambiente` (Q15); endereço de link ou bloqueado que contradiz o destino esperado é `falhou`/`defeito_da_aplicacao`, e só a página de bloqueio em si não é defeito (Q17) | AV-06 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-agent.ts` | Create | `E2E_TESTER_AGENT = 'e2e-tester'` | nome do agente nas rotas, no `App` e no middleware | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-models.ts` | Create | `PLANNER_MODELS`, `EXECUTOR_MODELS`, `STRUCTURING_MODELS` (`ModelWithRetries[]`) | planner `anthropic/claude-sonnet-5-5`; executor `anthropic/claude-sonnet-5-5` e `anthropic/claude-opus-5-5`; structurer `anthropic/claude-haiku-5-5` e `anthropic/claude-sonnet-5-5` | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-limits.ts` | Create | `MAX_CASES_PER_MILESTONE = 15`, `CASE_TIMEOUT_MS = 300_000`, `CASE_MAX_STEPS = 30`, `PLANNING_TIMEOUT_MS = 300_000`, `RUN_TIMEOUT_MS = 4_500_000`, `MAX_SCREENSHOT_BYTES = 2_097_152`, `MAX_TRACE_BYTES = 20_971_520`, `MAX_RUN_ARTIFACT_BYTES = 104_857_600`, `MAX_PRD_CHARS = 200_000`, `MAX_TRUSTED_INSTRUCTIONS_CHARS = 100_000` | limites de Q6 e Section 3 | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/e2e-tester-failures.ts` | Create | `E2E_TESTER_FAILURES` | mensagens pt-BR para `timeout` ("O teste E2E excedeu o tempo limite de 75 minutos."), `cancelled`, `invalid_plan`, `browser_unavailable`, `explorer_credentials_missing`, `invalid_output`, `workflow_failed`, `interrupted` | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/staging-target.ts` | Create | `STAGING_WEB_URL = 'https://web-staging.stardust-app.com.br'`, `EXPLORER_EMAIL` | e-mail copiado da primeira conta de `apps/server/src/database/seeders/data/seed-accounts.json`, com comentário apontando o arquivo; sem import entre apps | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/browser-tools-allowlist.ts` | Create | `BROWSER_TOOLS_ALLOWLIST` | `browser_navigate`, `browser_navigate_back`, `browser_click`, `browser_type`, `browser_fill_form`, `browser_select_option`, `browser_press_key`, `browser_hover`, `browser_drag`, `browser_wait_for`, `browser_handle_dialog`, `browser_snapshot`, `browser_find`, `browser_take_screenshot`, `browser_console_messages`, `browser_network_requests`, `browser_tabs` | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/structuring-instructions.ts` | Create | `PLAN_STRUCTURING_INSTRUCTIONS`, `CASE_STRUCTURING_INSTRUCTIONS` | transformar a resposta em `TestPlan`/`CaseResult` sem inventar dados | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/model-prices.ts` | Create | `MODEL_PRICES` | US$ por milhão de tokens para Haiku 5.5, Sonnet 5.5 e Opus 5.5, com as URLs das páginas oficiais de preço em comentário, como no `pr-reviewer` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/constants/eval-budgets.ts` | Create | `EVAL_BUDGETS` | milestone real: até US$ 5,00 e 45 min; cada caso plantado: até US$ 1,50 e 15 min | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/browser-session.ts` | Create | `BrowserSession` | conceito "Sessão de navegador" e DT-03, DT-04, DT-07, DT-14, DT-15 | AV-02, AV-10 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/explorer-login.ts` | Create | `ExplorerLogin` | conceito "Login determinístico", DT-14 e DT-16 | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/trace-sanitizer.ts` | Create | `TraceSanitizer` | conceito "Sanitizador de trace" | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/browser-session.test.ts` | Create | testes | argumentos e env do servidor; allowlist; remoção de `filename`; bloqueio de `url` fora da origem em `browser_navigate` e `browser_tabs`; arquivo da guarda e sonda; `close` idempotente e chamado no abort; `browser_unavailable`; login com sandbox e sem preenchimento fora do staging | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/trace-sanitizer.test.ts` | Create | testes | CA-12 com fixtures de trace geradas no teste | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/origin-guard.ts` | Create | `buildOriginGuardSource`, `ORIGIN_GUARD_PROBE_URL`, `ORIGIN_GUARD_READY_TITLE` | conceito "Guarda de origem" e DT-15 | AV-02, AV-10 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/origin-guard.test.ts` | Create | testes | carrega a fonte gerada e a dirige com contexto, rota e sessão CDP falsos: outra origem abortada; primeira aba por fallback com CDP; um salto nas demais; redirect externo abortado; redirect permitido como meta refresh escapado; limite de 20 saltos por cadeia; falha de salto como falha de rede; iframe e não-navegação intocados; sonda; falhas de instalação e de salto | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/browser/tests/origin-guard.browser.test.ts` | Create | testes com navegador real | `BrowserSession`, `@playwright/mcp` e Chromium reais contra dois servidores HTTP locais, sem rede externa nem credenciais: cenários e condições de AV-10 | AV-10 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-create-run-controller.ts` | Create | `E2eTesterCreateRunController.route()` | `POST /e2e-tester/v1/runs`; `Idempotency-Key`; `e2eTestInputSchema`; `subject = { key: '<repository>#<release_pull_number>:milestone:<n>', revision: head_sha }`; `202 { run_id, status }` | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-get-run-controller.ts` | Create | `E2eTesterGetRunController.route()` | mesmo formato de resposta do `pr-reviewer` | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-stop-run-controller.ts` | Create | `E2eTesterStopRunController.route()` | `POST /e2e-tester/v1/runs/:runId/stop`; UUID inválido → `run_not_found`; `202` quando passa a `stopping`, `200` caso contrário; corpo `{ run_id, status }` | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/e2e-tester-get-artifact-controller.ts` | Create | `E2eTesterGetArtifactController.route()` | `GET /e2e-tester/v1/runs/:runId/artifacts/:artifactId`; binário com `Content-Type`, `Content-Length`, `Content-Disposition: attachment` e `Cache-Control: no-store` | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-rest-fixture.ts` | Create | fixture | sobe as rotas reais com PostgreSQL de Testcontainers, como `pr-reviewer-rest-fixture.ts` | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-create-run-controller.test.ts` | Create | testes | CA-01, CA-02 | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-get-run-controller.test.ts` | Create | testes | CA-01, CA-03 | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-stop-run-controller.test.ts` | Create | testes | CA-01, CA-16 | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/e2e-tester-get-artifact-controller.test.ts` | Create | testes | CA-01, CA-14, CA-15 (cascade) | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/e2e-test-input-schema.ts` | Create | `e2eTestInputSchema` | contrato de entrada em "Contratos HTTP" | AV-03 |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/e2e-test-output-schema.ts` | Create | `e2eTestOutputSchema` | contrato de saída e regras de consistência em "Contratos HTTP" | AV-02, AV-04 |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/test-plan-schema.ts` | Create | `testPlanSchema` | `TestPlan` | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/case-result-schema.ts` | Create | `caseResultSchema` | `CaseResult` | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/schemas/eval-case-schema.ts` | Create | `evalCaseSchema` | `{ id, input: E2eTestInput sem trusted_instructions, expected: { requirements: Record<RP, status[]>, causes?: Record<RP, cause[]> }, budget: 'milestone' \| 'planted' }` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/types/e2e-test-input.ts` | Create | `E2eTestInput` | `z.infer` do schema | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/types/e2e-test-output.ts` | Create | `E2eTestOutput` | `z.infer` do schema | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/types/test-case.ts` | Create | `TestCase`, `TestPlan` | `z.infer` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/types/case-result.ts` | Create | `CaseResult` | `z.infer` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/types/eval-case.ts` | Create | `EvalCase` | `z.infer` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/galaxy-page-milestone-case.json` | Create | dataset | milestone 11 (Página de Espaço), PRD `documentation/prds/space/galaxy-page-prd.md`, RPs de `## Requisitos afetados` do PR #669 intersectados com o PRD; espera cobertura exata | sem sensor contratado (Q18) |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/planted-missing-button-case.json` | Create | dataset | PRD sintético com `RP-99` exigindo um botão inexistente na Web App; espera `falhou`/`defeito_da_aplicacao` | sem sensor contratado (Q18) |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/backoffice-only-requirement-case.json` | Create | dataset | requisito exclusivo do Backoffice; espera `não_aplicável` | sem sensor contratado (Q18) |
| `apps/crew/src/mastra/agents/e2e-tester/evals/datasets/ambiguous-requirement-case.json` | Create | dataset | requisito sem critério observável; espera `bloqueado` ou `falhou`/`requisito_ambiguo` | sem sensor contratado (Q18) |
| `apps/crew/src/mastra/agents/e2e-tester/evals/helpers/e2e-eval-helper.ts` | Create | `E2eEvalHelper` | carrega datasets, lê o PRD do disco e `AGENTS.md`, valida pré-requisitos (`USER_EXPLORER_PASSWORD`, `ANTHROPIC_API_KEY`, staging saudável) e acumula uso | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/valid-output-scorer.ts` | Create | scorer | saída passa em `e2eTestOutputSchema` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/coverage-scorer.ts` | Create | scorer | `requirements[].id` igual ao conjunto afetado | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/evidence-scorer.ts` | Create | scorer | todo `passou`/`falhou` tem evidência | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/planted-verdicts-scorer.ts` | Create | scorer | vereditos e causas esperados dos datasets | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/credentials-leak-scorer.ts` | Create | scorer | senha, e-mail e valores de sessão ausentes da saída e dos artifacts | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/cost-scorer.ts` | Create | scorer | custo por `MODEL_PRICES` ≤ `EVAL_BUDGETS` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/evals/scorers/duration-scorer.ts` | Create | scorer | duração ≤ `EVAL_BUDGETS` | AV-01 |
| `apps/crew/src/mastra/agents/e2e-tester/tests/e2e-tester-fixture.ts` | Create | `E2eTesterFixture` | monta o agente pai e os subagentes a partir dos `config.ts`, como `pr-reviewer-fixture.ts`; aceita modelos roteirizados | AV-02 |
| `apps/crew/src/mastra/agents/e2e-tester/tests/e2e-tester.test.ts` | Create | eval ao vivo | roda os 4 datasets com o workflow real, navegador real e Anthropic real; repositório de artifacts em memória; timeout por teste de 50 min | AV-01 |

### Imagem, lockfile e CI/CD

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `Dockerfile.crew` | Modify | estágios `build` e `runner` | os dois estágios em `node:24-bookworm-slim` (mesma libc para `.mastra/output/node_modules`); no `runner`, `ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright` e instalação do Chromium com `node ./node_modules/playwright-core/cli.js install --with-deps chromium` a partir de `.mastra/output` copiado, antes de `USER node`; demais passos, `ENV`, `EXPOSE`, `HEALTHCHECK` e `CMD` inalterados | AV-05 |
| `pnpm-lock.yaml` | Generate | lockfile | fonte: `apps/crew/package.json`; comando: `pnpm install`; não editar à mão | AV-01 |
| `.github/workflows/crew-e2e-testing.yaml` | Create | workflow `Crew release E2E testing` | jobs `prepare`, `e2e` e `conclusion` de "Runtime Flow"; `on: pull_request` para `production` com os mesmos `types` do Hermes; `permissions: contents: read, issues: read, pull-requests: write` (`issues: read` para ler milestones, como o Hermes); concurrency `stardust-web-staging` com `cancel-in-progress: false` (compartilhada com os CDs de staging da Web e do Server); secrets `CREW_API_URL` e `E2E_TESTER_API_KEY` | AV-06 |
| `.github/workflows/create-release.yaml` | Modify | passo "Verify Crew release E2E workflow" | seleciona `.name == "Crew release E2E testing"`; mensagens atualizadas; demais passos inalterados | AV-06 |
| `.github/workflows/crew-app-ci.yaml` | Modify | `paths` e passos | inclui os três scripts e seus testes em `paths`; adiciona `node --test scripts/tests/prepare-crew-e2e-manifest.test.mjs scripts/tests/run-crew-e2e-tester.test.mjs scripts/tests/publish-crew-e2e-conclusion.test.mjs`; inclui `crew-e2e-testing.yaml` em `paths` | AV-04 |
| `.github/workflows/hermes-e2e-testing.yaml` | Remove | workflow Hermes | removido | AV-06 |

### scripts

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `scripts/prepare-crew-e2e-manifest.mjs` | Create | exports `parseAffectedRequirements(sectionBody): string[]`, `extractPrdRequirementIds(prdMarkdown): string[]`, `resolvePrdPath(milestoneDescription, repository): string`, `buildManifest(input): Manifest`; CLI | validações do Hermes e derivação Q7; escreve `manifest.json` e `milestones` em `GITHUB_OUTPUT` | AV-04 |
| `scripts/run-crew-e2e-tester.mjs` | Create | exports `buildRunInput(...)`, `buildIdempotencyKey(...)`, `validateResult(output, manifestEntry)`, `buildBlockedResult(manifestEntry, reason)`, `runCrewE2eTester(...)`; CLI | chamada ao Crew de "Runtime Flow"; nunca registra corpo de resposta, headers ou segredos | AV-04 |
| `scripts/publish-crew-e2e-conclusion.mjs` | Create | exports `buildConclusionComment(manifest, results): string`, `findConclusionComment(comments)`, `evaluateConclusion(manifest, results)`; CLI | comentário pt-BR e veredito do job de "Runtime Flow" | AV-04 |
| `scripts/check-test-integrity.mjs` | Modify | `ALLOWED_TEST_PATH_PATTERNS` | adiciona `^apps/crew/src/(?:middlewares\|controllers\|utils\|mastra/workflows)/tests/`, `^apps/crew/src/mastra/agents/[^/]+/(?:controllers\|browser\|evals/(?:fakers\|helpers))/tests/` e `^apps/crew/src/mastra/agents/[^/]+/tests/`; `TESTABLE_SOURCE_PATTERNS` inalterado (fontes kebab-case do Crew continuam fora do pareamento) | AV-04, AV-09 |
| `scripts/tests/check-test-integrity.test.mjs` | Modify | teste | CA-26, no estilo dos testes existentes do arquivo | AV-04 |
| `scripts/tests/prepare-crew-e2e-manifest.test.mjs` | Create | testes | CA-18 | AV-04 |
| `scripts/tests/run-crew-e2e-tester.test.mjs` | Create | testes | CA-19 | AV-04 |
| `scripts/tests/publish-crew-e2e-conclusion.test.mjs` | Create | testes | CA-20 | AV-04 |

### Documentação

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `documentation/infrastructure.md` | Modify | tabela de workflows, seção de E2E, variáveis de runtime do Crew, imagem do Crew, secrets | `Crew release E2E testing` no lugar do Hermes; `REQ-*` → `RP-*`; variáveis de runtime do Crew incluem as novas; a imagem do Crew passa a "multi-stage em Node 24 Debian bookworm-slim com Chromium do Playwright em `PLAYWRIGHT_BROWSERS_PATH`"; secrets `E2E_TESTER_API_KEY` (GitHub e Coolify) e `USER_EXPLORER_PASSWORD` (Coolify, mesmo nome e valor do secret do GitHub lido pelo CD de staging do Server); retira das tabelas `HERMES_API_URL`, `HERMES_E2E_TESTER_API_KEY`, `HERMES_GITHUB_APP_ID` e `HERMES_GITHUB_APP_PRIVATE_KEY` e registra a sua remoção do GitHub como pendente para depois do merge (MV-04); registra `@mastra/mcp`, `@playwright/mcp`, `playwright-core` e `fflate` como dependências novas do Crew; descreve o perfil seccomp, como aplicá-lo (DT-14) e que sem ele o run falha com `browser_unavailable` | AV-06 |
| `documentation/architecture.md` | Modify | descrição do Crew, linha do Hermes, fluxos de dados | Crew hospeda `pr-reviewer` (cinco revisores) e `e2e-tester`; remove "O Hermes continua responsável pelo E2E de release"; adiciona o fluxo do E2E de release (GitHub Actions → Crew → Web App staging, artifacts no PostgreSQL do Crew, retorno ao Actions) e a fronteira de saída do Crew para a Web App staging por HTTP/navegador | AV-06 |
| `documentation/tooling.md` | Modify | seção Crew, referências de E2E e `check:test-integrity` | comandos do `e2e-tester`, instalação local do Chromium, eval ao vivo, testes dos três scripts, variáveis novas; locais de teste permitidos incluem os do Crew; o comando `test:browser` (Chromium real, local, fora da CI) e quando executá-lo; a limitação conhecida de navegação é substituída pela guarda de origem e seu alcance (documentos de nível superior do navegador do executor; sub-recursos, iframes, `fetch` e WebSocket livres) e pela conferência de origem do login | AV-06 |
| `documentation/sdd.md` | Modify | sensor `check:test-integrity` | a lista de locais de teste permitidos inclui os diretórios `tests/` do Crew de RF-13 | AV-06 |
| `documentation/github-flow.md` | Modify | etapa de release | gate pelo `Crew release E2E testing` | AV-06 |
| `documentation/prompts/create-release-pr-prompt.md` | Modify | etapa de validação E2E | workflow e comentário novos; resultado por milestone e requisito | AV-06 |
| `documentation/prompts/open-pr-prompt.md` | Modify | `## Requisitos afetados` | formato aceito pelo parser (`RP-XX`, intervalos com "a", listas com "e" e vírgulas) e uso pelo E2E de release | AV-06 |
| `documentation/rules/crew-app-rules.md` | Modify | regras do Crew | (1) exceção delimitada de persistência: o `e2e-tester` grava screenshots como capturados e traces sanitizados pelo Crew somente em `crew.agent_run_artifacts`, por 7 dias, lidos só por `App.getRunArtifact` com a key do agente; JSON bruto de tool results, `.network`, storage state e credenciais nunca são gravados; (2) a cláusula de input passa a ser "nunca registrar em log payloads de entrada; a entrada validada do run, sem segredos, é persistida para idempotência", alinhando a regra ao `App` atual; (3) exceção do caller de release: scripts do head da release só rodam depois da prova de ancestralidade em relação ao `main`; (4) o bullet dos revisores é dividido: a regra geral (passo de saída estruturada separado, validação de schema, desfechos explícitos, nunca tratar texto livre como sucesso) vale para todo agente, e "cinco revisores" fica escopado ao `pr-reviewer`; (5) as linhas de `pr-review-rules.md`/Rules dinâmicas e de evals com Composio e históricos reais passam a citar o `pr-reviewer`; (6) regras do `e2e-tester`: allowlist de ferramentas de navegador; somente staging, imposto no navegador do executor pelo wrapper (`url` em `browser_navigate` e `browser_tabs`) e pela guarda de origem do processo MCP, limitada a documentos de nível superior (sub-recursos, iframes, `fetch` e WebSocket livres); login determinístico, fora da guarda, que confere a origem antes de preencher; instruções do base e PRD do head como dado não confiável; evals ao vivo contra o staging; (7) a limitação conhecida de navegação é removida; (8) testes de navegador real ficam em `browser/tests/*.browser.test.ts`, no projeto `browser`, sem rede externa nem credenciais, e toda troca de `@playwright/mcp` ou `playwright-core` executa `test:browser` antes de ser adotada; a regra de nomes de credenciais registra como única exceção a senha do Explorer, lida como `USER_EXPLORER_PASSWORD`, o nome do secret do seed de staging (Q21) | AV-06 |

Após editar os prompts, `node ./scripts/sync-commands.mjs` regenera os arquivos ignorados pelo Git; eles não entram no mapa.

## Detalhamento técnico por camada afetada

### Contratos HTTP

Autenticação: `Authorization: Bearer <E2E_TESTER_API_KEY>` em todas as rotas.

Entrada (`e2eTestInputSchema`, objeto estrito):

```text
repository            'JohnPetros/stardust' (literal)
release_pull_number   inteiro > 0
head_sha, base_sha    /^[0-9a-f]{40}$/
environment           'staging' (literal)
milestone             { number: inteiro > 0, title: string 1..200, prd_path: /^documentation\/prds\/[a-z0-9/-]+-prd\.md$/, prd_url: URL https de github.com/JohnPetros/stardust/blob/ }
affected_requirements string[1..100], únicos, /^RP-[A-Za-z0-9._-]+$/
prd_markdown          string 1..200000 (dado não confiável)
trusted_instructions  string 1..100000 (AGENTS.md do base)
```

Saída (`e2eTestOutputSchema`, objeto estrito):

```text
milestone { number, title }, prd_url, head_sha, environment: 'staging'
status        passou | não_aplicável | falhou | bloqueado
summary       string ≤ 2000 (pt-BR, gerado deterministicamente pela contagem)
limitations   string[≤50], cada ≤ 500
requirements  [1..100] { id, status, expected ≤ 4000, observed ≤ 4000, evidence[≤20] ≤ 500, cause?, fix_suggestion? ≤ 500 }
cases         [0..15]  { id, title, requirements[], auth, status, summary ≤ 1000, failure?: { cause, fix_suggestion }, artifacts[≤10]: { id: uuid, kind: screenshot|trace, content_type, bytes } }
cause         defeito_da_aplicacao | problema_de_teste_ou_ambiente | requisito_ambiguo
```

Regras de consistência: `requirements[].id` é exatamente `affected_requirements`; `passou`/`falhou` exigem evidência; `falhou`/`bloqueado` exigem `cause` e `fix_suggestion`; `não_aplicável` exige `observed` com o motivo; `status` do milestone obedece DT-13; `head_sha`, `milestone.number` e `prd_url` repetem a entrada.

Respostas de erro seguem `{ error: { code, message } }` do `ErrorMiddleware`.

### Persistência

```text
crew.agent_run_artifacts
  id           uuid primary key default gen_random_uuid()
  run_id       uuid not null references crew.agent_runs(id) on delete cascade
  kind         crew.agent_run_artifact_kind ('screenshot', 'trace') not null
  content_type text not null, check in ('image/png', 'image/jpeg', 'application/zip')
  bytes        integer not null, check (bytes > 0 and bytes <= 20971520)
  sha256       text not null
  data         bytea not null
  created_at   timestamptz(3) not null default now()
  índices: (run_id), (created_at)
```

- Sem backfill (tabela nova). Sem RLS ou grants: banco próprio do Crew, mesmo papel dono de `agent_runs`.
- Startup aplica a migration antes de servir, como hoje (`crew-app-rules.md`).
- `crew.agent_runs.input` continua guardando a entrada (PRD e `AGENTS.md`, que não são segredos); nenhuma credencial entra na entrada.
- O schema `mastra` não recebe snapshots do workflow `e2e-test` (DT-02).

### Workflow GitHub

- `prepare`: primeiro passo, em shell inline e antes de qualquer checkout ou script do head: `gh api repos/<repo>/compare/main...<head_sha> --jq .status` deve ser `identical` ou `behind`, senão o job falha com mensagem que o head não pertence ao `main`; o passo publica o output de job `ancestry=verified` somente no sucesso; depois, checkout do head sem `persist-credentials` e sem instalação; `node scripts/prepare-crew-e2e-manifest.mjs`; loop de saúde do staging (60 × 10 s em `https://web-staging.stardust-app.com.br/`) e do Crew (`GET ${CREW_API_URL}/health`); upload de `manifest.json` (14 dias).
- `e2e`: matriz por milestone (`max-parallel: 2`, `fail-fast: false`, `timeout-minutes: 90`); `git show <base>:AGENTS.md` e `git show <head>:<prd_path>`; `node scripts/run-crew-e2e-tester.mjs`; upload de `e2e-results/<milestone>/` (14 dias) com `if: always()`.
- `conclusion`: `if: always() && needs.prepare.outputs.ancestry == 'verified'`; baixa os resultados; `node scripts/publish-crew-e2e-conclusion.mjs` com `GH_TOKEN: github.token`. Sem ancestralidade verificada, o job não roda, nenhum script do head é executado, o workflow termina com falha (`prepare` falhou) e o gate de `create-release.yaml` rejeita a release.
- Regra do workflow: todo job que faz checkout do head ou executa `scripts/*.mjs` depende de `needs.prepare.outputs.ancestry == 'verified'`; `e2e` já depende da matriz do `prepare`.
- Chave de idempotência: `${repository}:release:${pr}:${head_sha}:milestone:${n}:attempt:${run_attempt}`.

## Runtime Flow

```mermaid
sequenceDiagram
  participant GH as GitHub Actions
  participant C as Crew (App + e2e-test)
  participant DB as Crew PostgreSQL
  participant B as Playwright MCP + Chromium
  participant S as Web App staging
  GH->>GH: prepare (manifest, RPs afetados, saúde)
  GH->>C: POST /e2e-tester/v1/runs (Idempotency-Key)
  C->>DB: agent_runs started → running
  C->>C: plan (planner + structurer)
  loop cada caso
    C->>S: ExplorerLogin (só casos explorer)
    C->>B: start session + tracing
    B->>S: ferramentas da allowlist
    C->>B: stop tracing, screenshots
    C->>DB: agent_run_artifacts
    C->>B: close
  end
  C->>DB: agent_runs completed (output)
  GH->>C: GET run (polling) e artifacts
  GH->>GH: result.json, artifacts, comentário, veredito
```

1. **Criação**. O controller valida a key, o `Idempotency-Key` e a entrada, e chama `App.createRun({ agent: 'e2e-tester', workflowId: 'e2e-test', ... })`. O `App` aplica idempotência por hash, o limite de 3 runs por agente, e inicia o run com o timeout de 75 min da política.
2. **Pré-condição**. Sem `env.USER_EXPLORER_PASSWORD`, o workflow falha antes de qualquer chamada de modelo com `explorer_credentials_missing`.
3. **`plan`** (até 5 min, sem ferramentas). O planner recebe o sistema com as instruções do pai e `trusted_instructions`, e a mensagem com o PRD delimitado como dado não confiável e o conjunto afetado. O structurer converte a resposta em `TestPlan` com `errorStrategy: 'strict'`. A validação de RF-02 falha o run com `invalid_plan`.
4. **`execute-cases`**. Para cada caso, em ordem:
   - calcula o tempo restante do run; se for menor que `CASE_TIMEOUT_MS`, marca o caso e os seguintes `bloqueado` com limitação e encerra o laço;
   - cria `caseDirectory` em `os.tmpdir()` com permissão `0700`;
   - se `auth === 'explorer'`, chama `ExplorerLogin.login`; falha → caso `bloqueado`/`problema_de_teste_ou_ambiente`;
   - `BrowserSession.start`; falha no primeiro caso → `browser_unavailable`; falha nos seguintes → caso `bloqueado`;
   - `startTracing`; executor com `toolsets: { browser: session.tools() }`, `maxSteps: 30`, `toolChoice: 'none'` no último passo e sinal do caso (5 min, derivado do sinal do run);
   - `stopTracing`; structurer → `CaseResult`;
   - grava os screenshots e, se `falhou`, o trace sanitizado, respeitando os limites;
   - em `finally`: `session.close()`, remoção de `caseDirectory` (inclui o storage state).
   - Abort do run (stop ou timeout) interrompe o caso atual e o laço; o `finally` sempre executa.
5. **`aggregate`**. Compõe `requirements` a partir dos casos e de `not_applicable` (DT-13), gera `summary`, aplica a redação de segredos (CA-11) e devolve a saída. O `App.recordOutcome` valida com `e2eTestOutputSchema`; saída inválida → `invalid_output`.
6. **Consulta e evidências**. O caller faz polling, valida a saída contra o manifest e baixa cada artifact referenciado com `GET .../artifacts/:id`, que passa por `App.getRunArtifact` (run do mesmo agente).
7. **Stop**. O trap `EXIT` do caller chama `/stop` quando o run não terminou. O `App` aborta com `cancelled`; o run termina `failed/cancelled`.
8. **Reinício do Crew**. A recuperação existente marca runs sem heartbeat como `failed/interrupted`; `/tmp` do container não sobrevive ao reinício.
9. **Retenção**. O cron diário `purge-old-runs` chama `App.purgeOldRuns`, que remove artifacts com mais de 7 dias e runs finalizados há mais de 30 dias.
10. **Gate**. `create-release.yaml` lista os runs de Actions do head SHA e exige o mais recente `Crew release E2E testing` do PR com `status: completed` e `conclusion: success`.

Garantias de confiança: o modelo nunca recebe a senha, o storage state, cookies ou ferramentas de storage; o PRD e o conteúdo das páginas são dados; no navegador do executor, documentos de nível superior vindos da rede são só da origem do staging (DT-15; `about:blank` e a sonda são documentos sintéticos); o navegador de login fica fora da guarda e confere a origem antes de preencher (DT-16); o Crew executa somente o código implantado; o workflow executa scripts do head da release somente depois de provar que o head pertence ao `main` (DV-02), e nenhum job instala dependências do head nem executa código de aplicação do PR.

Shutdown: `App.shutdown` espera até 300 s e não aborta runs em andamento (comportamento atual, inalterado). Um run do `e2e-tester` cortado por deploy depende do encerramento do container, que mata o processo MCP e o Chromium e descarta `/tmp`; a recuperação de runs obsoletos marca o run `failed/interrupted` e o caller registra `bloqueado`.

# Verification Contract

## Shared setup

- Instalação: `pnpm install` na raiz após a mudança de `apps/crew/package.json` (gera `pnpm-lock.yaml`).
- Chromium local para testes reais e eval: `pnpm --filter @stardust/crew exec playwright-core install chromium`.
- Docker em execução para Testcontainers (AV-03) e para a imagem (AV-05).
- Banco local do Crew para AV-05: `docker compose --env-file .env.local --profile crew up -d --wait crew-db`.
- Credenciais: nenhuma verificação automatizada usa credencial real; os testes usam os valores falsos de `vitest.config.mts`. Nenhum valor real entra em testes, datasets, logs, `evaluation.md` ou commits.
- Staging: nenhuma verificação contratada o acessa; não reexecutar `db:seed:staging` sem pedido.
- A eval ao vivo continua disponível (`tooling.md`), faz chamadas pagas à Anthropic, fica fora do Contrato e nunca roda no CI.
- Limpeza: parar o container do Crew e o `crew-db` ao fim; confirmar que não restam processos Chromium.

## Automated

### AV-01 — Lint, tipos e arquitetura do Crew

**Criteria:** CA-23 (dependências), CA-22 (estrutura)
**Target / boundary:** workspace `@stardust/crew`
**Command:** `pnpm --filter @stardust/crew run check:code`; `pnpm --filter @stardust/crew run check:types`; `pnpm --filter @stardust/crew run check:architecture`
**Approval condition:** os três passam; o dependency-cruiser confirma Drizzle só em `src/database/` e nenhum import de apps de produto (inclusive de `seed-accounts.json`).

### AV-02 — App, workflow, sessão de navegador e sanitizador

**Criteria:** CA-04 a CA-13, CA-15 a CA-17, CA-27, CA-28
**Target / boundary:** `apps/crew/src/app.test.ts`, `apps/crew/src/middlewares/tests/error-middleware.test.ts`, `apps/crew/src/mastra/workflows/tests/e2e-test-workflow.test.ts`, `apps/crew/src/mastra/agents/e2e-tester/browser/tests/browser-session.test.ts`, `apps/crew/src/mastra/agents/e2e-tester/browser/tests/trace-sanitizer.test.ts`, `apps/crew/src/mastra/agents/e2e-tester/browser/tests/origin-guard.test.ts`
**Command:** `pnpm --filter @stardust/crew exec vitest run --project unit src/app.test.ts src/middlewares/tests/error-middleware.test.ts src/mastra/workflows/tests/e2e-test-workflow.test.ts src/mastra/agents/e2e-tester/browser/tests/browser-session.test.ts src/mastra/agents/e2e-tester/browser/tests/trace-sanitizer.test.ts src/mastra/agents/e2e-tester/browser/tests/origin-guard.test.ts`
**Approval condition:** as seis suítes executam e passam com modelos roteirizados e MCP falso. Cobrem: timeout e mensagens por agente com o revisor inalterado; `stopRun` nos quatro estados; `cancelled` × `timeout`; `runId` repassado; purge de artifacts (7 dias) com runs preservados; plano com 15 e 16 casos, RP fora do conjunto e RP descoberto; login falho; caso excedido, último passo sem ferramentas e casos sem tempo restante; `browser_unavailable` só no primeiro caso; agregação nas quatro combinações; redação de senha, e-mail e valor de cookie; trace só para `falhou`; limites de 2 MB, 20 MB e 100 MB nos valores-limite; allowlist exata de 17 ferramentas, remoção de `filename`, bloqueio de `url` fora do staging em `browser_navigate` e `browser_tabs`; sonda sem resposta; as decisões da guarda de origem; login sem preenchimento fora do staging e destino externo rejeitado; `close` idempotente e executado no abort; sanitizador com `.network`, headers, cookies, storage, JWT, `Set-Cookie`, entrada corrompida e zip válido.

### AV-03 — Rotas reais do Crew com PostgreSQL

**Criteria:** CA-01 a CA-03, CA-14 a CA-16
**Target / boundary:** `apps/crew/src/mastra/agents/e2e-tester/controllers/tests/` e, como consumidor do middleware e do `App` (fixture alterada e teste de key cruzada), `apps/crew/src/mastra/agents/pr-reviewer/controllers/tests/`
**Command:** `pnpm --filter @stardust/crew exec vitest run --project integration src/mastra/agents/e2e-tester/controllers/tests src/mastra/agents/pr-reviewer/controllers/tests`
**Approval condition:** as sete suítes executam (quatro do `e2e-tester` e três do `pr-reviewer`) com Testcontainers e migrations reais, inclusive `0001_agent_run_artifacts`; `401` com chave ausente, errada ou do outro agente; `400` sem `Idempotency-Key` e com entrada inválida; `202`, replay e `409`; `GET` com saída e erro; stop `202`, `200` e `404`; artifact com binário e cabeçalhos; `404 artifact_not_found` para outro run e id inexistente; cascade ao remover o run.

### AV-04 — Scripts de caller e gate

**Criteria:** CA-18 a CA-20, CA-26
**Target / boundary:** `scripts/tests/prepare-crew-e2e-manifest.test.mjs`, `scripts/tests/run-crew-e2e-tester.test.mjs`, `scripts/tests/publish-crew-e2e-conclusion.test.mjs`
**Command:** `node --test scripts/tests/prepare-crew-e2e-manifest.test.mjs scripts/tests/run-crew-e2e-tester.test.mjs scripts/tests/publish-crew-e2e-conclusion.test.mjs scripts/tests/check-test-integrity.test.mjs`
**Approval condition:** os quatro arquivos executam e passam com GitHub e Crew falsos. Manifest: título e branch inválidos, comparação incompleta, PR sem classificação, mistura de milestone com "Não aplicável", divergência com `## PRDs afetados` e `## PRs sem PRD`, 11 PRDs, URL de milestone inválida, intervalos "a", listas "e" e vírgulas, interseção com cabeçalhos `RP-*` do PRD, PR sem RP restante. Caller: limites de tamanho, chave de idempotência, polling até o prazo, stop no trap, schema inválido, cobertura não exata, `head_sha` divergente, download de artifacts, `bloqueado` em cada falha, nenhum segredo nos logs. Conclusão: tabela pt-BR, marcador estável, atualização do comentário existente, resumo ≤ 500 caracteres sanitizado, milestone ausente e veredito do job. Checker: os locais do Crew de CA-26 são aceitos e o local fora da lista é rejeitado, sem regressão nos casos existentes. O workflow YAML não tem linter no repositório (lacuna); a sua inspeção estática está em AV-06 e a sua execução real não é verificada por esta Spec (Q18, R-09).

### AV-05 — Imagem do Crew com Chromium

**Criteria:** CA-23
**Target / boundary:** `Dockerfile.crew`, build do Crew
**Command:** `pnpm run build:crew`; `docker build --file Dockerfile.crew --tag stardust-crew:spec .`; no container, com `--security-opt seccomp=apps/crew/seccomp-chromium.json` e sem outras opções extras de segurança: verificar `id -un`, resolver `playwright-core` e `@playwright/mcp/cli.js` a partir de `/app`, abrir e fechar uma página headless com o Chromium fixado e sandbox ligado, e iniciar a aplicação com env falso apontando para o `crew-db` local até `/health` responder `200`
**Approval condition:** usuário `node`; os dois pacotes resolvem; o Chromium inicia com sandbox, pelos caminhos reais de lançamento (MCP com `--sandbox` e login com `chromiumSandbox: true`), sob o perfil seccomp de DT-14; o MCP com `--init-page` responde à sonda da guarda de origem; `/health` responde. Falha de sandbox mesmo com o perfil aciona R-01; pacotes ausentes acionam R-02.

### AV-06 — Remoção do Hermes e documentação viva

**Criteria:** CA-21, CA-22
**Target / boundary:** repositório
**Command:** `git grep -n -i hermes -- . ':!documentation/features' ':!documentation/reports' ':!CHANGELOG.md'`; `git grep -n 'REQ-' -- documentation/infrastructure.md`; `git grep -n 'Crew release E2E testing' -- .github/workflows`; `git diff --merge-base origin/main -- .github/workflows/create-release.yaml`; `git grep -n 'CREW_E2E_EXPLORER_PASSWORD' -- . ':!documentation/features'`
**Approval condition:** as duas primeiras buscas não retornam ocorrências; a terceira encontra o `name:` de `crew-e2e-testing.yaml` e o seletor `.name == "Crew release E2E testing"` de `create-release.yaml`, e nenhum outro nome de workflow no gate; o diff de `create-release.yaml` altera somente o nome do passo, o nome do workflow selecionado e as mensagens, mantendo as recusas de run ausente, em andamento ou sem sucesso; por inspeção, esse gate consulta os runs do head SHA, filtra pelo número do PR e usa o mais recente; por inspeção, em `crew-e2e-testing.yaml`, a prova de ancestralidade é o primeiro passo do `prepare` e precede todo checkout e script do head, `e2e` e `conclusion` exigem `needs.prepare.outputs.ancestry == 'verified'`, todo checkout usa `persist-credentials: false`, as permissões são `contents: read`, `issues: read` e `pull-requests: write` e a concurrency é `stardust-web-staging` com `cancel-in-progress: false`; também por inspeção, nenhum job instala dependências nem executa código do head além dos três scripts de caller; enquanto MV-04 não ocorrer, `infrastructure.md` registra como pendente a remoção dos secrets do E2E anterior; o diff dos documentos do mapa descreve agente, workflow, variáveis, exceção de evidências e `RP-*`; documentos históricos inalterados; `git grep -n -E 'only .browser_navigate. is origin-gated|só .browser_navigate. é restrito' -- documentation/rules documentation/tooling.md` não retorna ocorrências; `crew-app-rules.md` e `tooling.md` descrevem a guarda de origem, seu alcance e `test:browser`; as instruções do executor trazem as regras de bloqueio, de destino externo e de destino contraditório; a busca pelo nome antigo da senha do Explorer não retorna ocorrências.

### AV-07 — Mapa canônico da Spec

**Criteria:** todos
**Target / boundary:** esta Spec contra o diff
**Command:** `pnpm run check:spec-implementation documentation/features/global/crew-e2e-tester/spec.md --base origin/main`
**Approval condition:** o checker passa sem path ausente, duplicado ou com classificação inconsistente.

### AV-09 — Sensores de baseline aplicáveis

**Scope:** `@stardust/crew`, `scripts/` e workflows.
**Criteria:** CA-26
**Checks:** AV-01 a AV-07 e AV-10; `pnpm run build:crew` (dentro de AV-05); `pnpm run check:test-integrity --base origin/main` no candidato integrado. `check:complexity` não é aplicável: `scripts/check-complexity.mjs` cobre só `apps/server`, `apps/web` e `apps/backoffice` (lacuna registrada, fora do escopo). `test:coverage`/`check:coverage` não cobrem o Crew nem os scripts.
**Approval condition:** todos os sensores aplicáveis passam; `check:test-integrity` termina `passed` com `forbiddenTestPaths` vazio; a lacuna de complexidade consta na Evaluation.

### AV-10 — Guarda de origem com navegador real

**Criteria:** CA-06, CA-09, CA-17, CA-27
**Target / boundary:** `apps/crew/src/mastra/agents/e2e-tester/browser/tests/origin-guard.browser.test.ts`: `BrowserSession` real, `@playwright/mcp` e Chromium fixados, dois servidores HTTP locais
**Command:** `pnpm --filter @stardust/crew run test:browser`, três vezes seguidas, com o Chromium instalado por `playwright-core install chromium`
**Approval condition:** a suíte executa e passa nas três vezes, percorrendo pelas ferramentas expostas: link, `target=_blank`, `window.open`, `location`, formulário GET, redirect de um e de dois saltos na aba inicial e em aba nova, formulário POST com redirect, `browser_tabs` com URL externa, com redirect e com `isolatedContext`, `data:` e `file:`, três navegações de mesma origem, um iframe externo, um storage state e um trace de caso com aba nova passado pelo `TraceSanitizer`. Nenhum caminho externo gera requisição de documento no segundo servidor; as navegações de mesma origem chegam ao destino; o iframe carrega; o storage state é aplicado; o trace sanitizado não contém o valor do cookie; nenhum processo Chromium sobra.

## Manual

### MV-02 — Configuração operacional antes do merge

**Criteria:** CA-23
**Tool / setup:** painéis do Coolify e do GitHub, pelo usuário.
**Procedure:** instalar `apps/crew/seccomp-chromium.json` no host do Coolify e aplicá-lo ao container do Crew (`--security-opt seccomp=<caminho>` nas opções customizadas); criar `E2E_TESTER_API_KEY` (≥32 caracteres) e `USER_EXPLORER_PASSWORD` (mesmo valor do secret do GitHub de mesmo nome) no runtime do Crew no Coolify, removendo `CREW_E2E_EXPLORER_PASSWORD` se existir; criar o secret `E2E_TESTER_API_KEY` no GitHub.
**Approval condition:** antes do merge, o perfil consta nas opções do container do Crew (R-07), e as duas variáveis de runtime e o secret do GitHub existem e a variável antiga não consta (R-06). Registrar somente nomes, nunca valores.

### MV-04 — Acompanhamento pós-merge da configuração

**Criteria:** CA-23
**Tool / setup:** painéis do Coolify e do GitHub, pelo usuário, depois do merge.
**Procedure:** observar o deploy do Crew; remover os secrets `HERMES_API_URL`, `HERMES_E2E_TESTER_API_KEY`, `HERMES_GITHUB_APP_ID` e `HERMES_GITHUB_APP_PRIVATE_KEY`.
**Approval condition:** o deploy do Crew conclui com `/health` `200`; os quatro secrets listados não existem mais, o que comprova a remoção prevista em RF-10, e `infrastructure.md` deixa de registrá-la como pendente. É uma verificação de acompanhamento (Q19): é registrada na Evaluation quando ocorrer e não bloqueia `conclude-spec`. Registrar somente nomes, nunca valores.

## Visual

Não aplicável: não há UI alterada, Design Contract nem frame Doop.

# Documentation alignment and revision history

## Alinhamento documental

| Documento | Alinhamento |
| --- | --- |
| `documentation/infrastructure.md` | workflow, secrets, variáveis de runtime do Crew, imagem Debian bookworm-slim com Chromium, perfil seccomp, dependências novas, `RP-*` |
| `documentation/architecture.md` | Crew hospeda dois agentes; fluxo do E2E de release; fronteira de saída do Crew para a Web App staging; Hermes removido |
| `documentation/tooling.md` | comandos, Chromium local, eval, `test:browser`, testes dos scripts, locais de teste do Crew em `check:test-integrity`, guarda de origem no lugar da limitação conhecida |
| `documentation/sdd.md` | locais de teste do Crew no sensor `check:test-integrity` |
| `documentation/github-flow.md` | gate da release |
| `documentation/prompts/create-release-pr-prompt.md` | validação E2E e comentário novos |
| `documentation/prompts/open-pr-prompt.md` | formato de `## Requisitos afetados` |
| `documentation/rules/crew-app-rules.md` | exceção delimitada de evidências, cláusula de input, exceção do caller de release, divisão das regras do revisor e regras do `e2e-tester`, com a guarda de origem no lugar da limitação conhecida de navegação, e a exceção do nome da senha do Explorer |
| `documentation/rules/rules.md` | sem mudança: a entrada do Crew já cobre `apps/crew/**`, `Dockerfile.crew` e o CI do Crew; os scripts e workflows do caller não têm Rule própria (lacuna registrada, como para `run-crew-pr-review.mjs`) |

## Histórico de revisões

| Revisão | Data | Mudança |
| --- | --- | --- |
| 1 | 2026-11-22 | Criação a partir da Issue #670, do grilling Q1–Q13 e da revisão de design em quatro seções. |
| 1 | 2026-11-22 | Spec Reviewer, rodada 1 (`not clear`), achados verificados e resolvidos ainda em `draft`: B-1 `check:test-integrity` sem locais do Crew → RF-13/CA-26, checker e docs ensinados (decisão do usuário); H-1 scripts do head → passo de ancestralidade `main...head` e exceção registrada; M-1 exceção de persistência delimitada, cláusula de input alinhada ao `App` e redação da saída com os padrões do sanitizador; M-2 variável renomeada para `CREW_E2E_EXPLORER_PASSWORD`, opcional no boot (decisão do usuário); M-3 retenção de artifacts e códigos de falha próprios fora do núcleo do `App`; M-4 linhas de `infrastructure.md` e `architecture.md` ampliadas; L-1 a L-5 (divisão do bullet das regras, fixture e teste de key cruzada do revisor, estágio `build` em bookworm-slim, `issues: read`, shutdown registrado). |
| 1 | 2026-11-22 | Spec Reviewer, rodada 2 (`not clear`): B-R1 o job `conclusion` passa a depender do output `ancestry=verified` do `prepare` e todo job que executa script do head fica condicionado a ele; L-R1 RF-07 e "Fora do escopo" alinhados à exceção; L-R2 motivo de DV-03 atualizado; L-R3 "Alinhamento documental" alinhado ao mapa. |
| 1 | 2026-11-22 | Spec Reviewer, rodada 3: `clear` para a revisão 1, sem achados abertos. |
| 2 | 2026-11-22 | Implementação: AV-05 pelos caminhos reais mostrou que o sandbox não inicia sob o perfil seccomp padrão (R-01). Decisão do usuário: manter o sandbox com perfil seccomp customizado (DT-14, R-07, path `apps/crew/seccomp-chromium.json`, AV-05 e MV-02 ajustados). Também registrados arquivos internos adicionais sem mudança de Contrato: `constants/structuring-models-key.ts`, `structuring-provider-options.ts`, `executor-provider-options.ts`, `usage-recorder-key.ts` e `types/e2e-eval-ground-truth.ts`. |
| 3 | 2026-11-22 | AV-08 (eval ao vivo) mostrou que o planner devolve `cases: []` com tudo em `not_applicable` para requisitos exclusivos do Backoffice, e `TestPlan.cases[1..15]` rejeitava o plano (`invalid_plan`). Contrato corrigido para `cases[0..15]`: com zero casos o workflow não abre navegador nem login e a cobertura continua exata (todo RP em um caso ou em `não_aplicável`). Também: `evalCaseSchema.expected` ganha `no_environment_blocks` e `min_decided_requirements` e o scorer de vereditos aplica a causa esperada também a `bloqueado` (o caso ambíguo só aceita `bloqueado` com `requisito_ambiguo`), para que uma execução inteira bloqueada por ambiente não passe. |
| 4 | 2026-11-30 | Decisão do usuário (2026-11-29) de corrigir a limitação ACH-07. Reprodução com o MCP real: 14 caminhos saíam da origem do staging, inclusive `browser_tabs` com URL externa. Contrato: RF-03, CA-06, CA-09, novo CA-27, DT-07, novo DT-15, R-08, conceito "Guarda de origem", `allowedOrigin` no `BrowserSession`, paths `browser/origin-guard.ts` e seu teste, instruções do executor, AV-02, AV-05, AV-09 e novo AV-10; sub-recursos, iframes, `fetch` e WebSocket ficam fora do escopo. |
| 4 | 2026-11-30 | Spec Reviewer, rodada 1 da revisão 4 (`not clear`), achados verificados e resolvidos ainda em `draft`: SR4-1 substituição da limitação contratada em `tooling.md`, `crew-app-rules.md` e AV-06; SR4-2 revalidação durável com `test:browser` versionado (AV-10) e registrada na Rule; SR4-3 condições nomeadas em CA-09; SR4-4 `--sandbox`, `chromiumSandbox: true` e DT-14 declarados; SR4-5 `allowedOrigin` governa as duas camadas; SR4-6 garantia restrita ao navegador do executor e, por decisão do usuário (Q16), conferência de origem no login (DT-16, CA-28); SR4-7 recusa do wrapper separada do aborto da guarda; SR4-8 R-07 e `infrastructure.md` falam em falha do run. A ambiguidade sobre destino externo foi decidida pelo usuário (Q15). |
| 4 | 2026-11-30 | Spec Reviewer, rodada 2: `clear` para a revisão 4, sem achados abertos. |
| 5 | 2026-11-30 | Decisão do usuário (Q17) de manter a regra de destino contraditório, achada na revisão da implementação (ACH-15). Também registrados, a partir da mesma revisão: limite de 20 saltos por cadeia e falha de salto como falha de rede (DT-15, conceito e teste), risco residual do preenchimento do login (DT-16) e comando de AV-02 que filtra de fato os arquivos. RF-04, instruções do executor e AV-06 ajustados. |
| 5 | 2026-11-30 | Spec Reviewer: `clear` para a revisão 5, sem achado bloqueante; um achado baixo fora da emenda (comando de AV-03) registrado na Evaluation (ACH-24). |
| 6 | 2026-11-30 | Decisão do usuário (Q18) de retirar o que depende do staging: removidos CA-24, CA-25, AV-08, MV-01 e MV-03; CA-17 passa a AV-02 e AV-10, CA-21 a AV-06; DV-01, Q4, Q9, R-03, novo R-09, "Fora do escopo", Shared setup e a coluna de testes do mapa ajustados. Nenhum path ou código muda. Também corrigido o comando de AV-03, que não filtrava os diretórios (ACH-24). |
| 6 | 2026-11-30 | Spec Reviewer, rodada 1 da revisão 6 (`not clear`), achados verificados e resolvidos ainda em `draft`: SR6-1 a composição em `mastra/index.ts` passa a citar AV-01 e AV-05, entra em R-09 como não verificada e CA-17 fica restrito ao que AV-02 e AV-10 mostram; SR6-2 e SR6-3 inspeções estáticas do workflow e dos filtros do gate em AV-06; SR6-4 CA-21 sai de MV-02. |
| 6 | 2026-11-30 | Spec Reviewer, rodada 2: `clear` para a revisão 6; um achado baixo não bloqueante (SR6-5: a inspeção de AV-06 não cita a proibição de instalar dependências do head), não aplicado. |
| 7 | 2026-11-30 | Decisão do usuário (Q19), a partir da tentativa de conclusão (ACH-26): MV-02 fica restrito ao que ocorre antes do merge; o deploy do Crew e a remoção dos quatro secrets do Hermes passam a MV-04, acompanhamento não bloqueante. AV-06 passa a exigir que nenhum job instale dependências nem execute código do head além dos três scripts de caller (SR6-5). `HERMES_CODE_REVIEWER_API_KEY` consta em "Fora do escopo". Nenhum path ou código muda. |
| 7 | 2026-11-30 | Spec Reviewer: `clear` para a revisão 7, com dois achados baixos, resolvidos: SR7-1 RF-10 nomeia os quatro secrets em vez de `HERMES_*`; SR7-2 a remoção passa a constar como pendente na documentação até MV-04, que a liga a RF-10. |
| 7 | 2026-11-30 | Spec Reviewer, confirmação: `clear`; um achado baixo não bloqueante (SR7-3: o texto não diz que o registro pendente descreve os secrets sem nomeá-los, nem o inclui em AV-06), não aplicado. |
| 8 | 2026-12-01 | Pedido do usuário (Q20): o secret da senha do Explorer passa a `USER_EXPLORER_PASSWORD` em DV-03, no mapa e em MV-02. Corrigida a afirmação sobre `HERMES_CODE_REVIEWER_API_KEY`, ainda citado na branch `production`. RF-10 e AV-06 passam a exigir o registro de remoção pendente sem os nomes (SR7-3). Nenhum path do mapa muda. |
| 8 | 2026-12-01 | Spec Reviewer: `clear` para a revisão 8, com três achados baixos não aplicados ao texto, a registrar na Evaluation: SR8-1 a Spec não exige o secret `USER_EXPLORER_PASSWORD` antes do merge; SR8-2 o commit de manutenção da renomeação deve levar as linhas de documentação do seed e os seus sensores; SR8-3 a Spec `galaxy-trail`, em andamento, ainda declara o nome antigo. |
| 9 | 2026-12-01 | Pedido do usuário (Q21): a variável do Crew `CREW_E2E_EXPLORER_PASSWORD` passa a `USER_EXPLORER_PASSWORD` em DV-03, CA-09, no login, no workflow, no mapa, em MV-02 e em AV-06, que passa a buscar o nome antigo. `crew-app-rules.md` registra a exceção à regra de nomes próprios do Crew. Nenhum path do mapa muda. |
| 9 | 2026-12-01 | Spec Reviewer: `clear` com dois achados baixos, resolvidos em `draft`: o secret do GitHub deixa de ser descrito como do environment `staging` em DV-03, no mapa e em MV-02; R-06 limita a falha de boot a `E2E_TESTER_API_KEY` e MV-02 passa a exigir a remoção da variável antiga. |
| 9 | 2026-12-01 | Spec Reviewer, confirmação: `clear` para a revisão 9, sem achados novos. |
| 9 | 2026-12-01 | Texto escrito aprovado pelo usuário, incluindo a exceção em `crew-app-rules.md`; Spec volta a `in_progress`. |
