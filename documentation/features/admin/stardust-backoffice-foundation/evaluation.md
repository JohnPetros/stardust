---
title: Login, ambientes e planos do StarDust Backoffice — evaluation
spec: ./spec.md
plan: ./plan.md
spec_revision: 7
status: ready
base_commit: 96745f1ee
evaluated_commit: d68d392fe
last_updated_at: 2026-12-25
---

# Evaluation — Login, ambientes e planos do StarDust Backoffice

## Evaluated scope

- Spec: `./spec.md` (revisão 7)
- Plan: `./plan.md`
- Base commit: `96745f1ee` (`origin/main`)
- Candidate: commits do branch `feat/stardust-backoffice-foundation` até `d68d392fe`
- Issue: https://github.com/JohnPetros/stardust/issues/740 (RP-01, RP-02, RP-05; JN-01, JN-03)

## Assignments

Builder, paths e `RF`/`CA` de cada task estão em `plan.md`.

| Tasks | Proibido | Rule Pack | Saídas |
| --- | --- | --- | --- |
| T1 | `apps/*` fora de `apps/backoffice-cli` | `code-conventions-rules.md` | `pnpm install`; manifesto resolvido |
| T2–T5 | `apps/`, `packages/validation`, `scripts/` | `core-package-rules.md`, `code-conventions-rules.md`, `use-cases-testing-rules.md`, `domain-objects-testing-rules.md` | testes afetados, `test:mutation`, `check:code`, `check:types`, `check:complexity` |
| T6–T9 | `apps/backoffice-cli`, `apps/web`, `apps/backoffice`, `packages/core`, `scripts/` | `server-application-rules.md`, `database-rules.md`, `rest-layer-rules.md`, `provision-layer-rules.md`, `validation-layer-rules.md`, `handlers-testing-rules.md`, `server-routes-testing-rules.md` | testes de controller, `check:code`, `check:types`, `check:complexity`, `check:architecture`; rotas na verificação integrada |
| T10–T12 | `apps/server`, `apps/web`, `apps/backoffice`, `packages/`, `scripts/` | `code-conventions-rules.md`, `rest-layer-rules.md`, `handlers-testing-rules.md` | testes do app, `check:code`, `check:types`; não há Rule própria para a camada de linha de comando |
| T13–T14 | Código de produção dos apps e pacotes | `code-conventions-rules.md`, `documentation/tooling.md`, `documentation/sdd.md` | `node --test` dos scripts alterados; leitura dos documentos |

Design Contract: não há UI na entrega.

## Criteria evidence

| Criterion | Verification | Real evidence | Remaining work |
| --------- | ------------ | ------------- | -------------- |
| CA-01 | Passed | EV-06, EV-07, EV-08, EV-09, EV-12 | none |
| CA-02 | Passed | EV-06, EV-08, EV-09 | none |
| CA-03 | Passed | EV-09 | none |
| CA-04 | Passed | EV-08 | none |
| CA-05 | Passed | EV-09, EV-12, EV-13 | none |
| CA-06 | Passed | EV-09, EV-12 | none |
| CA-07 | Passed | EV-06, EV-08, EV-09 | none |
| CA-08 | Passed | EV-07, EV-08, EV-09, EV-12 | none |
| CA-09 | Passed | EV-08 | none |
| CA-10 | Passed | EV-06, EV-08 | none |
| CA-11 | Passed | EV-08 | none |
| CA-12 | Passed | EV-08 | none |
| CA-13 | Passed | EV-08, EV-11 | none |
| CA-14 | Passed | EV-09 | none |
| CA-15 | Passed | EV-06, EV-08, EV-09, EV-12 | none |
| CA-16 | Passed | EV-07, EV-08, EV-09, EV-12 | none |
| CA-17 | Passed | EV-06, EV-08, EV-09, EV-15, EV-16 | none |
| CA-18 | Passed | EV-07, EV-09, EV-12 | none |
| CA-19 | Passed | EV-09, EV-13 | none |
| CA-20 | Passed | EV-09 | none |
| CA-21 | Passed | EV-06, EV-08 | none |
| CA-22 | Passed | EV-06, EV-08 | none |
| CA-23 | Passed | EV-06, EV-08 | none |
| CA-24 | Passed | EV-06, EV-08, EV-15, EV-16 | none |
| CA-25 | Passed | EV-09 | none |
| CA-26 | Passed | EV-09, EV-15, EV-16 | none |
| CA-27 | Passed | EV-06, EV-08, EV-09, EV-12 | none |
| CA-28 | Passed | EV-06, EV-08, EV-09 | none |
| CA-29 | Passed | EV-07, EV-09 | none |
| CA-30 | Passed | EV-09, EV-15, EV-16 | none |
| CA-31 | Passed | EV-09 | none |
| CA-32 | Passed | EV-09 | none |
| CA-33 | Passed | EV-08, EV-15, EV-16 | none |
| CA-34 | Passed | EV-10, EV-12 | none |
| CA-35 | Passed | EV-08 | none |
| CA-36 | Passed | EV-14 | none |
| CA-37 | Passed | EV-08, EV-15, EV-16 | none |

## Reviews

### Spec Reviewer

- Verdict: `clear`
- Revision: `4`; a revisão 5 também recebeu `clear`, sem bloqueios
- Scope: compatibilidade com `architecture.md` e Rules antes da implementação
- Findings: none

### Implementation Reviewer

- Primeira rodada (árvore sobre `96745f1ee`): `FAIL`, com um achado bloqueante (ACH-01) e cinco não bloqueantes (ACH-02 a ACH-06). Autorização das rotas, transação de aplicação, segredos em console, planos, cópias e saídas: conformes
- Segunda rodada, só das correções: `PASS`. ACH-01, 02, 05 e 06 resolvidos; ACH-03 resolvido para senha e código de sessão; ACH-04 resolvido em parte, com o restante aceito pela Spec. Nenhum defeito novo. Notas baixas, não bloqueantes: o texto do CA-26 e o diagrama dizem que uma recusa descarta a cópia, e a recusa "já foi aplicado" a mantém (interpretação registrada abaixo); o filtro de telemetria não tem teste que o proteja, porque a camada Provision não tem testes dedicados
- Revisão 5, só o cliente HTTP em `axios`: `PASS`. Uma nota baixa (o proxy desligado e o prazo do pedido inteiro não tinham teste) resolvida com dois testes (EV-17)

### Visual Reviewer

- Verdict: not applicable (no design-backed UI)

## Manual and visual inventory

| MV/VV | CA | Surface/route | State | Viewport | Doop frame | Candidate | Artifact | Observed result | Reviewer disposition |
| ----- | ---- | ------------- | ----- | -------- | ------------ | --------- | -------- | --------------- | -------------------- |
| MV-01 | CA-05, CA-18, CA-27, CA-34 | terminal, pacote instalado, Server local com regras de staging | instalar, trocar o nome e restaurar | — | — | árvore não commitada sobre `96745f1ee` | EV-12 | nome e link mudaram e voltaram exatamente; senha nunca exibida | passed |
| MV-02 | CA-05, CA-19 | terminal, Server local com regras de produção | aplicar com senha | — | — | árvore não commitada sobre `96745f1ee` | EV-13 | resumo antes da senha; cancelamento sem alteração; aplicação e restauração concluídas | passed |
| MV-03 | CA-36 | Studio local | login e primeira tela | desktop | — | árvore não commitada sobre `96745f1ee` | EV-14 | login e tela de planetas com respostas 2xx | passed |

## Sensors and preflight

| Command | State | Evidence |
| ------- | ----- | -------- |
| `pnpm run check:spec-implementation <spec> --base 96745f1ee --require-plan` | Passed | 228 paths (Create 164, Modify 60, Generate 4); 14 tasks e 228 linhas `completed` |
| AV-01, AV-02 (testes e mutação) | Passed | EV-06 |
| AV-03 | Passed | EV-07 |
| AV-04 | Passed | EV-08 |
| AV-05, AV-08 | Passed | EV-09 |
| AV-06 | Passed | EV-10 |
| AV-07 | Passed | EV-11 |
| Qualidade web, Visual | Not applicable | nenhuma rota de página nem UI muda |
| Ferramenta depois da troca para `axios` | Passed | EV-17 |
| AV-08 na revisão 6 (testes unitários) | Passed | EV-18 |
| AV-09 (commands com Server e banco reais) | Passed | EV-19 |

## Warnings and findings

| ID | Severidade | Problema | Disposição |
| --- | --- | --- | --- |
| ACH-01 | alta, bloqueante | A aplicação aceitava um nome novo que a preparação recusa (2 caracteres, mais de 100 ou com espaços nas pontas), vindo de um plano alterado à mão | Corrigido: a regra entrou em `StarLabel.fromName`, por onde só passa nome novo; a restauração continua devolvendo rótulos antigos. EV-15 |
| ACH-02 | média | Um plano aplicado cuja resposta se perdeu ficava `unknown` para sempre depois de repetir o pedido | Corrigido: a recusa "já foi aplicado" marca plano e cópia. EV-15 |
| ACH-03 | média | As rotas novas recebem senha e código de sessão, e a telemetria não tinha um filtro para eles | Filtro incluído no provider e conferido por sondagem. EV-16 |
| ACH-04 | baixa | Saída com `--json`: erro de uso sem o ambiente; resumo em texto na saída de erros antes do erro em JSON | Ambiente incluído no erro de uso. O resumo fica: a Spec manda avisos e perguntas para a saída de erros |
| ACH-05 | baixa | Um caminho com letras codificadas em `%` chegava à rota com o limite geral, não o sensível | Corrigido: o limitador usa o caminho decodificado, o mesmo do roteador. EV-15 |
| ACH-06 | baixa | Duas aplicações simultâneas do mesmo plano podiam apagar a cópia de quem venceu | Corrigido junto com ACH-02: uma recusa "já foi aplicado" nunca remove a cópia. EV-15 |

- Lacunas na Spec, sem mudança de comportamento contratado: a tabela de schemas não repete os limites do nome na aplicação (a regra é do domínio); `SentryTelemetryProvider.ts` não está no mapa de caminhos.
- Interpretação (CA-26): quando o Server responde que o plano já foi aplicado, a cópia é mantida e marcada como salva, porque é a única volta daquela alteração.
- Uma conta listada como administradora sem linha em `users` recebe 500 no login (chave estrangeira de `backoffice_sessions`). Aconteceu aqui depois de os testes de rota limparem o banco local.
- Lacunas fora do escopo, sem correção nesta entrega: a forma `test:hono <arquivos>` também está em `documentation/tooling.md`; `db:generate -- --name` repassa um `--` literal ao drizzle-kit; neste computador `db:test` não termina (a imagem fixada do MinIO responde 401 e um privilégio padrão deixado pela migration 0002 sobrevive ao reset), e a preparação usou os mesmos passos sem MinIO, com um `ALTER DEFAULT PRIVILEGES` só no banco local; o Server local não encerrou com SIGTERM (`main.ts` não muda na entrega).
- Não executados: Node 22 e o workflow `backoffice-cli-ci.yaml`, que só roda no PR.

## Checkpoints

- EV-01 (T1): `pnpm install` concluído (apenas avisos de peer); teste de sondagem no app novo (1 suíte, 1 teste) e `check:types` do app passaram; a sondagem foi removida.
- EV-02 (T13): `node --test` de `scripts/tests/` para `install-backoffice-cli`, `check-changed`, `check-complexity`, `check-test-integrity` e `run-hermes-pr-review`: 105 testes, 105 passaram. `check:architecture` passou (4273 módulos) e reprovou um arquivo de sondagem que importava outro app, `@supabase/supabase-js`, `drizzle-orm` e `postgres`; a sondagem foi removida. Os passos de build e execução do pacote no workflow ainda dependem de T12.

## Preventive analysis of findings

| Finding | Cause | Preventive action/document | State |
| ------- | ----- | -------------------------- | ----- |
| ACH-01 | O contrato do schema de aplicação não repetia as regras da preparação | Regra de nome novo no domínio, comum às duas etapas; sem mudança em Rules | resolvido |
| ACH-03 | A verificação de segredos só olhava o console | Sondagem da telemetria (EV-16); sem mudança em Rules | resolvido |
- EV-03 (T6): diff inspecionado; em `packages/validation`, `check:code` (1 aviso em `challengeFormSchema.ts`, anterior à entrega), `check:types`, `check:complexity` e `build` terminaram com exit 0 (relatado pelo Builder).
- EV-04 (T2–T5): use cases, estruturas, entidades e contratos inspecionados; relatado pelo Builder: AV-01 (4 suítes, 26 testes) e AV-02 (9 suítes, 43 testes) passaram, `test:mutation` nos 9 use cases com 106 mutantes mortos e nenhum sobrevivente, `check:code` sem avisos nos arquivos da entrega, `check:types`, `build`, `check:architecture` e `check:complexity` passaram (1 aviso não bloqueante de Halstead em `PreviewStarRenameUseCase.execute`). Serão repetidos na verificação integrada.
- EV-05 (T10–T12): código dos comandos e dos grupos inspecionado. Depois de uma correção do Orquestrador, `test:coverage` do app: 12 suítes, 145 testes; statements 95,9%, branches 91,05%, functions 95,31%, lines 96,35%; `check:code`, `check:types`, `build` e `check:architecture` passaram. Relatado pelo Builder: `check:complexity` PASS (6 avisos não bloqueantes), `check:test-integrity` PASSED, pacote instalado em prefixo temporário executou `--version`, `--help` e uma jornada contra um Server falso local; Node 22 e o workflow não foram executados.
- EV-06 (AV-01, AV-02; Orquestrador, 2026-12-25): AV-01 4 suítes, 26 testes; AV-02 9 suítes, 43 testes; `test:mutation` nos 9 use cases novos: 106 mutantes mortos, 0 sobreviventes, 100% em cada arquivo.
- EV-07 (AV-03): 6 suítes, 7 testes. A primeira execução falhou na validação do ambiente por falta das variáveis de teste; repetida com as do CI.
- EV-08 (AV-04): 9 suítes, 62 testes, contra o Supabase local migrado. Três execuções anteriores falharam por preparação, não pelo código: a forma do comando na Spec (`test:hono <arquivos>`) faz o `--selectProjects` do Jest engolir os arquivos e rodar a suíte inteira (132 suítes, 127 falhas com `fetch failed`); com `--` antes dos arquivos, as 9 suítes falharam com `ECONNREFUSED` na porta padrão do Mailpit até `MAILPIT_API_URL` apontar para a porta local.
- EV-09 (AV-05, AV-08): 9 suítes, 76 testes; 3 suítes, 69 testes.
- EV-10 (AV-06): `node --test` dos 5 arquivos, 105 testes; o pacote contém só `package.json` e `build/main.js`; `--version` imprimiu 0.1.0 fora do repositório.
- EV-11 (AV-07): `check:code`, `check:types` (quatro workspaces e três consumidores; o do Backoffice precisa das variáveis `VITE_*`), `check:complexity` (PASS; avisos não bloqueantes: 6 na ferramenta, 1 no Core, 1 no Server), `check:architecture` (4394 módulos), `check:test-integrity --base origin/main` e builds passaram. `check:changed --integration` com os 9 arquivos de rota: linhas e branches alterados no Core 99,53% e 100%, no Server 99,49% e 94,78%; Core 38 suítes/178 testes, Server 44/167, ferramenta 12/145. A etapa de mutação terminou em `REVIEW`: os 13 use cases da entrega têm 100%; os abaixo de 100% não foram alterados, nem os seus testes. Cobertura da ferramenta acima do baseline (lines 96,35%, statements 95,90%, functions 95,31%, branches 91,05%). O Server iniciou sem `STARDUST_ENVIRONMENT` e com `staging` e saiu com `invalid_enum_value` com `qa`; o `/health` respondeu 503 só por `s3: DOWN`.
- EV-12 (MV-01): pacote instalado em prefixo e `HOME` temporários; contra o Server local com `staging`: sem terminal o login foi recusado antes de qualquer pedido; login em pseudoterminal, listagem, preparação (Web ainda com o nome original), aplicação sem senha, lição pelo link novo (200, nome novo; link antigo 404), restauração e lição pelo link original (200), saída e nova listagem com exit 4. Pastas `0700` e arquivo de sessões `0600`. A conta do seed não tem planeta aberto: foi inserida uma linha em `users_opened_planets` no banco local para abrir a lição.
- EV-13 (MV-02): Server local sem a variável: preparação com "Senha para aplicar: sim"; resumo antes da senha; Ctrl+C terminou com exit 1, plano pendente e estrela inalterada; aplicação e restauração com senha concluídas.
- EV-14 (MV-03): Studio e Server locais, conta administradora do seed: `POST /auth/sign-in/god` 201, `GET /auth/account` e `GET /space/planets` 200; a tela mostrou o planeta "Aurora". A primeira tentativa expirou durante a primeira compilação do Vite.
- EV-15 (correções de ACH-01, 02, 04, 05 e 06): `check:changed --integration` com os 9 arquivos de rota terminou com exit 0: Core 38 suítes/187 testes, Server 44/171, ferramenta 12/150; cobertura das linhas alteradas de Core e Server, lint, complexidade, tipos, arquitetura, integridade dos testes e scripts `PASS`; mutação em `REVIEW` com os use cases da entrega em 100%. `test:coverage` e `check:coverage` da ferramenta: lines 96,41%, statements 95,84%, functions 95,38%, branches 91,30%, acima do baseline. Builds de Server e ferramenta passaram. Ferramenta reinstalada e, contra o Server local com regras de produção, login, preparação, aplicação, restauração e saída repetidos com sucesso. O Web e o Studio não mudaram: EV-12 (leitura da lição) e EV-14 continuam válidas.
- EV-16 (ACH-03): o provider real, com um coletor local no lugar do Sentry, entregou o evento sem os marcadores de senha, código de sessão e `Authorization`. A camada Provision não tem testes dedicados.
- EV-17 (revisão 5): na ferramenta, 152 testes em 12 suites passaram, com os tipos, a complexidade, a arquitetura e a cobertura acima do mínimo. Os testes novos falham quando o proxy deixa de ser desligado ou o prazo passa a ser só de silêncio. O pacote instalado fez login, troca de nome, aplicação com senha, restauração e logout no Server local, com um `HTTP_PROXY` inválido definido (MV repetido).
- EV-18 (revisão 6): os testes do programa completo foram removidos a pedido do usuário. Na ferramenta, 127 testes em 13 suites passaram, com cobertura de linhas 98,76% (mínimo 95,35%), ramos 93,57% (90,05%), tipos, lint, complexidade, scripts (330, nenhuma falha) e integridade de testes aprovados. Os testes do proxy e do prazo falham quando a proteção é retirada. EV-18 substitui EV-09 e EV-17 no que dependia do programa completo. Deixou de haver teste automático da jornada completa de preparar, aplicar e restaurar pela linha de comando e da varredura de segredos em todos os arquivos; os critérios seguem cobertos pelos testes dos commands, do service, dos arquivos e do terminal, e pelas verificações manuais já registradas.
- EV-19 (revisão 7): 16 testes de integração em 9 arquivos passaram em 127 s com o Server real (duas instâncias, regras de staging e de produção) e o banco local migrado e semeado; nenhuma estrela ficou renomeada. A jornada de preparar, aplicar e restaurar voltou a ter teste automático, o que substitui a ressalva de EV-18. O serviço de arquivos (MinIO) não foi iniciado, porque o download da imagem local foi recusado, e os commands não o usam.

## Decisions

- Lockfile: ao adicionar o workspace, o pnpm resolve de novo os peers de `@types/node` em outras entradas. Reinstalar `main` sem o app não altera nada, e fixar outras versões de `@types/node` não evita a mudança. Aceita a saída do próprio pnpm com `^20.11.17`.
- Senha nos schemas do Backoffice: segue a Spec (`passwordSchema`, mínimo de 6 caracteres). Uma senha mais curta responde 400, não 401 nem 403; uma senha real nunca é mais curta, e o login atual faz o mesmo. Os testes de rota usam senha errada com 6 caracteres ou mais.
- Ferramenta: `plans apply` e `copies restore` comparam o ambiente do registro antes de exigir a sessão, para o CA-20 valer quando não há sessão no ambiente padrão.
- Ferramenta, interpretações aceitas: numa recusa definitiva, a cópia deixada por uma tentativa anterior sem confirmação é mantida (CA-26 fala da cópia da tentativa atual); `logout` com 403 mantém a sessão local; o pedido inesperado de senha é reconhecido pela mensagem de `AdminPasswordDeniedError`; as mensagens de uso do `commander` foram trocadas por mensagens próprias, que não repetem o valor digitado.
- `.dependency-cruiser.cjs`: `node_modules` saiu de `exclude` e continua em `doNotFollow`, porque com a exclusão as regras não enxergavam pacotes externos e a proibição de acesso direto ao banco não teria efeito.

## Lessons learned

- Uma etapa que revalida precisa aplicar as mesmas regras da primeira validação (ACH-01). Sem mudança em Rules: Q23 e DT-05 já dizem isso.
- Rota que recebe segredo precisa ter a telemetria conferida, não só o console (ACH-03).

## Documentation alignment

- Spec: aligned
- Rules/Architecture/Overview: aligned (T14: architecture, modules, infrastructure, tooling, sdd, github-flow, Rules e README)

## Handoff

- Spec revision and branch/candidate: `7`, `feat/stardust-backoffice-foundation`, `d68d392fe`
- Criteria verified / unverified: CA-01 a CA-37 verificados
- Interrupted or uncommitted paths and their ownership: ver `plan.md`
- Latest reusable results and stale evidence: EV-15 e EV-16 substituem EV-06 a EV-09 e EV-11 nos arquivos alterados pelas correções; EV-17 substitui os resultados anteriores da ferramenta
- Processes/ports started by the task and cleanup: Server, Web, Studio e containers `stardust-*` iniciados pela tarefa encerrados
- Specific blockers: none
- Next action: publicar o PR e acompanhar o CI

## Delivery

| RP/JN | RF | CA | Evidence | Delivery disposition |
| --- | --- | --- | --- | --- |
| RP-01 | RF-01 a RF-05 | CA-01 a CA-15, CA-37 | EV-06 a EV-16 | partially_implemented: a simulação de SQL é de uma entrega futura |
| RP-02 | RF-06 a RF-13 | CA-16 a CA-35 | EV-06 a EV-16 | partially_implemented: só a troca de nome de estrela usa planos e cópias |
| RP-05 | RF-06, RF-07 | CA-15 a CA-17, CA-23 a CA-25, CA-27 | EV-08, EV-12 | partially_implemented: leitura da trilha e troca de nome |
| JN-01 | RF-01 a RF-05 | CA-01 a CA-06 | EV-08, EV-12, EV-13 | implemented |
| JN-03 | RF-11 | CA-27, CA-28 | EV-08, EV-12, EV-15 | implemented para as cópias de troca de nome, as únicas que existem |

- Publication: autorizada pelo usuário; PR a partir de `feat/stardust-backoffice-foundation` para `main`.
- Documentation alignment: PRD, Architecture, Modules, Infrastructure, Tooling, SDD, GitHub Flow, Rules e README atualizados na entrega.
- Proposta não aplicada: em `documentation/tooling.md`, escrever a forma com arquivos como `test:hono -- <arquivos>` (EV-08). Depende de aprovação.
- Limitations: Node 22 e o workflow novo não foram executados; staging precisa de `STARDUST_ENVIRONMENT=staging` no Coolify depois do merge; a conferência em produção é posterior à publicação.

## Conclusion

- State: `ready` (publicação em andamento)
- Next action: concluir depois do CI do PR
