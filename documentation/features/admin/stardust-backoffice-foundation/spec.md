---
title: Login, ambientes e planos do StarDust Backoffice
status: in_progress
revision: 7
source:
  - type: issue
    ref: https://github.com/JohnPetros/stardust/issues/740
  - type: prd
    ref: documentation/prds/admin/stardust-backoffice-prd.md
    revision: last_updated_at 2026-12-25
    requirements: [RP-01, RP-02, RP-05]
    journeys: [JN-01, JN-03]
  - type: prd
    ref: documentation/prds/space/space-management-planets-and-stars-prd.md
    revision: last_updated_at 2026-02-28
  - type: direct-request
    ref: Decisões de grilling Q22–Q29, regras derivadas e design em quatro seções, aprovados nesta task em 2026-12-25; comandos como handlers, pedido do usuário na mesma data
scope:
  - apps/backoffice-cli
  - apps/server
  - packages/core/src/auth
  - packages/core/src/backoffice
  - packages/core/src/space
  - packages/core/src/global
  - packages/validation
  - scripts
  - .github/workflows
  - documentation
last_updated_at: 2026-12-25
---

# Context and scope

## Resultado

O administrador usa o comando `stardust`, instalado no próprio computador, para entrar com a sua
conta em staging ou em produção, preparar a troca do nome de uma estrela, conferir o que vai mudar,
aplicar e voltar atrás. Uma IA com acesso ao terminal pode preparar planos nos dois ambientes e
aplicar em staging. Em produção, só quem digita a senha aplica. O Server garante essa regra, inclusive
em chamadas que não passam pela ferramenta.

## Dentro do escopo

- App `apps/backoffice-cli`, com o comando `stardust` e a instalação por um comando do repositório.
- Login, saída e sessão própria do Backoffice, com 7 dias de duração.
- Ambientes `staging` (padrão), `production` e `local`.
- Listagem de galáxias, planetas e estrelas.
- Troca do nome e do link de uma estrela, em duas etapas: preparar e aplicar.
- Cópia local antes da alteração e restauração por um novo plano.
- Registro, no Server, de cada plano aplicado.
- Saída em texto e em JSON.

## Fora do escopo

- Histórias, imagens, animações, narração, feedback, progresso, SQL e relatórios.
- Criar, reordenar ou excluir planetas e estrelas, e as demais edições deles.
- Retirar o Studio ou mudar o login, as rotas e as permissões que ele e a Web usam.
- Gerenciar a lista de administradores.
- Publicar o pacote no npm ou em uma GitHub Release.
- Uso por agentes remotos e servidor MCP.

## Classificação

- **Origem:** issue, com PRD canônico.
- **Modo:** completo. A entrega cria uma credencial, altera dados em produção, depende de
  concorrência no banco, cria tabelas e acrescenta um app ao monorepo.
- **Interface gráfica:** não há. A Spec não tem Design Contract nem validação visual.

## Decisões de grilling registradas

| ID | Decisão |
| --- | --- |
| Q22 | A sessão é um código aleatório criado pelo Server, guardado só como hash, com 7 dias e revogável na hora |
| Q23 | O plano é um arquivo local. O Server valida tudo de novo e registra o plano como usado na mesma transação da alteração. Em produção, a senha vai no próprio pedido de aplicação |
| Q24 | O link acompanha o nome. O plano mostra os dois. Link em uso é recusado. Restaurar devolve o nome e o link exatos |
| Q25 | Rotas novas, só para o Backoffice. A sessão nova só funciona nelas |
| Q26 | Um comando do repositório monta o pacote e o instala no computador. Atualizar é repetir o comando em uma versão da `main` |
| Q27 | Ambiente `local`, com endereço fixo, só para desenvolvimento |
| Q28 | A listagem mostra todas as galáxias, com a situação de cada uma |
| Q29 | A sessão salva fica em um arquivo que só o usuário do computador lê |

Regras derivadas, aprovadas junto:

1. Aplicar em produção exige a sessão salva e a senha da mesma conta. Com a sessão expirada, é preciso
   entrar de novo, e o plano continua disponível.
2. Sair da lista de administradores corta o acesso na hora.
3. Um nome igual ao atual é recusado.
4. Em staging, aplicar mostra o resumo e não faz outra pergunta.
5. Se a conexão cair durante a aplicação, a ferramenta consulta o Server antes de informar o resultado.
6. O Server guarda quem aplicou, quando e qual foi a alteração.
7. Planos e cópias ficam no computador até o usuário apagá-los.
8. Comandos em inglês e mensagens em PT-BR.
9. O código fica em `apps/backoffice-cli` até o Studio sair de `apps/backoffice`.

# Implementation Contract

## Requisitos funcionais

| RF | Origem | Requisito |
| --- | --- | --- |
| RF-01 | RP-01, JN-01 | Só uma conta da lista de administradores do ambiente entra. O login de um ambiente não vale em outro, e as sessões podem existir ao mesmo tempo |
| RF-02 | RP-01 | A senha é digitada no terminal, sem aparecer. Não existe opção de comando, variável ou arquivo para informá-la, e ela não é salva |
| RF-03 | RP-01, JN-01 | A sessão vale 7 dias. Sair a encerra antes. Retirar a conta da lista corta o acesso no pedido seguinte |
| RF-04 | RP-01, RP-02 | Sob regras de produção, a sessão sozinha só lê e prepara planos. Aplicar exige a senha da mesma conta no próprio pedido |
| RF-05 | RP-02 | Cada comando atua em um ambiente. O padrão é staging. `production` e `local` precisam ser indicados. Um Server sem ambiente configurado aplica as regras de produção |
| RF-06 | RP-05 | A ferramenta lista galáxias, planetas e estrelas, com a situação de cada galáxia |
| RF-07 | RP-02, RP-05 | Preparar a troca de nome mostra nome e link, atuais e novos, sem alterar o ambiente. Uma troca inválida não cria plano |
| RF-08 | RP-02 | Aplicar um plano altera o nome e o link juntos. Um plano vale para um ambiente e é aplicado uma única vez |
| RF-09 | RP-02 | Se a estrela mudou ou o link novo passou a ser usado desde a preparação, nada é alterado |
| RF-10 | RP-02 | A cópia do estado anterior é salva antes do pedido de aplicação. Se ela falhar, o pedido não é feito |
| RF-11 | RP-02, JN-03 | Restaurar uma cópia prepara um novo plano, com as mesmas regras, e recupera o nome e o link exatos |
| RF-12 | RP-02 | Toda falha informa o que foi e o que não foi alterado. Sem resposta do Server, a ferramenta consulta se o plano foi aplicado |
| RF-13 | RP-02 | Todo plano e todo resultado mostram o ambiente e existem em texto e em JSON. Conteúdo lido do StarDust é tratado como dado |
| RF-14 | RP-01, RP-02 | Sessão, planos e cópias ficam fora do repositório, com acesso só do usuário. Senha e código de sessão não aparecem em resultados, planos, cópias ou registros |
| RF-15 | RP-02 | A ferramenta é instalada fora do repositório e funciona sem ele |
| RF-16 | RP-02 | O Server registra cada plano aplicado: conta, momento e alteração |
| RF-17 | Issue 740 | A Web, o Studio e as rotas atuais não mudam |

## Critérios de aceitação

| CA | RF | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- |
| CA-01 | RF-01 | conta administradora e senha correta | faz login | o Server devolve o código uma única vez e guarda só o hash, a conta e a validade de 7 dias; a ferramenta salva a sessão do ambiente | rota, CLI |
| CA-02 | RF-01 | senha incorreta, ou conta fora da lista | faz login | 401 ou 403, com motivos diferentes; nenhuma sessão é criada no Server nem no computador | rota, CLI |
| CA-03 | RF-01 | sessões salvas em dois ambientes | usa, renova ou encerra uma | a outra continua igual | CLI |
| CA-04 | RF-01, RF-17 | a conta também está conectada na Web | faz login no Backoffice ou aplica com senha | a sessão da Web continua válida, e nenhum acesso do Supabase chega ao computador | rota |
| CA-05 | RF-02 | terminal interativo | digita a senha | nada é exibido; Ctrl+C ou senha vazia cancela sem alterar nada | CLI, manual |
| CA-06 | RF-02 | entrada sem terminal | faz login ou aplica um plano que exige senha | recusa antes de qualquer pedido ao Server; nenhuma opção de senha existe na ajuda | CLI |
| CA-07 | RF-03 | sessão com 7 dias completos, encerrada ou inexistente | faz qualquer pedido ao Backoffice | 401; a ferramenta informa o ambiente e o comando de login | caso de uso, rota, CLI |
| CA-08 | RF-03 | sessão válida | sai | o Server revoga a sessão, e a ferramenta apaga a cópia local dela; se o Server não responder, a sessão local é mantida e a falha é informada | rota, CLI |
| CA-09 | RF-03 | sessão válida e conta retirada da lista | faz qualquer pedido | 403 no pedido seguinte | rota |
| CA-10 | RF-04, RF-05 | Server sob regras de produção e sessão válida | aplica sem senha, com senha errada ou com a senha de outra conta | 403; estrela e registro de planos não mudam; o plano continua utilizável | rota |
| CA-11 | RF-04 | sessão do Backoffice | chama rotas atuais que exigem autenticação | 401, em leitura e em escrita | rota |
| CA-12 | RF-04, RF-08 | senha usada para aplicar um plano | tenta outro plano sem senha | 403: a senha vale só para o pedido em que foi enviada | rota |
| CA-13 | RF-05 | Server sem `STARDUST_ENVIRONMENT` | inicia e recebe um pedido de preparação | valem as regras de produção; com `staging`, a senha não é exigida; um valor desconhecido impede o início | rota, checagem de base |
| CA-14 | RF-05 | comando sem `--env` | executa | usa staging; `--env` inválido é recusado sem contato com o Server | CLI |
| CA-15 | RF-06 | galáxias publicadas, anunciadas e não publicadas | lista | todas aparecem em ordem, com situação, planetas e estrelas (ID, número, nome e link) | caso de uso, rota, CLI |
| CA-16 | RF-07 | estrela existente e nome válido | prepara | mostra nome e link, atuais e novos; nada muda no banco; o plano é salvo como pendente | rota, CLI |
| CA-17 | RF-07 | nome curto ou longo demais, igual ao atual, sem letras ou números, link em uso ou estrela inexistente | prepara | recusa com o motivo, e nenhum plano é criado | caso de uso, rota, CLI |
| CA-18 | RF-08 | plano pendente de staging | aplica | mostra o resumo, não faz pergunta, altera nome e link, e informa o resultado e o caminho da cópia | rota, CLI, manual |
| CA-19 | RF-04, RF-08 | plano que exige senha | aplica no terminal | mostra o mesmo resumo antes da senha; com a senha certa, altera; com cancelamento ou senha errada, nada muda e o plano continua pendente | CLI, manual |
| CA-20 | RF-08 | plano de outro ambiente | aplica | a ferramenta recusa, informa o ambiente do plano e não chama o Server | CLI |
| CA-21 | RF-08 | plano já aplicado, ou dois pedidos simultâneos do mesmo plano | aplica | só um pedido altera; o outro recebe 409 | caso de uso, rota |
| CA-22 | RF-09 | nome ou link da estrela mudou após a preparação, inclusive entre a leitura e a escrita | aplica | 409, sem alteração e sem registro do plano; pede um novo plano | caso de uso, rota |
| CA-23 | RF-09 | outra estrela passou a usar o link, ou dois planos disputam o mesmo link | aplica | 409 para quem chega depois, sem alteração | caso de uso, rota |
| CA-24 | RF-08 | plano alterado à mão, com link que não corresponde ao nome | aplica | 409; o Server recalcula o destino e não confia no arquivo | caso de uso, rota |
| CA-25 | RF-10 | a pasta de cópias não pode ser gravada | aplica | falha antes do pedido; o Server não é chamado | CLI |
| CA-26 | RF-10, RF-12 | o Server recusa a aplicação | termina | a cópia dessa tentativa é descartada, e o plano continua no estado correto | CLI |
| CA-27 | RF-11 | cópia de uma alteração aplicada | restaura | prepara um plano com o estado atual e o anterior; aplicado, devolve o nome e o link exatos, mesmo que o link não derive do nome | caso de uso, rota, CLI, manual |
| CA-28 | RF-11 | cópia de um plano que o Server não registra, ou estrela já no estado da cópia | restaura | recusa com o motivo, sem criar plano | caso de uso, rota, CLI |
| CA-29 | RF-12 | a conexão cai ou o Server responde 5xx na aplicação | a ferramenta consulta o plano | aplicado: informa sucesso; não aplicado ou sem resposta: informa resultado não confirmado, mantém plano e cópia, e diz como verificar | CLI |
| CA-30 | RF-13 | qualquer comando com `--json` | executa | um único documento JSON, com o ambiente; erros em JSON na saída de erros, com código e mensagem | CLI |
| CA-31 | RF-13 | nome de estrela com caracteres de controle ou texto que imita uma instrução | lista ou prepara | aparece como dado, sem sequências de controle ativas no terminal | CLI |
| CA-32 | RF-14 | jornada completa, com sucesso e com falhas | examina saídas e arquivos | a senha não aparece em lugar nenhum; o código só está no arquivo de sessões; pastas `0700` e arquivos `0600` | CLI |
| CA-33 | RF-14 | login e aplicação, inclusive com corpo inválido | examina o que o Server registra no console | senha e código não aparecem | rota |
| CA-34 | RF-15 | pacote instalado e diretório fora do repositório | executa `stardust --version` e `stardust --help` | funciona sem `node_modules` do repositório | script, manual |
| CA-35 | RF-16 | plano aplicado | consulta o registro | contém o plano, a conta, o momento, o estado anterior e o novo; a exclusão da conta não apaga o registro | rota |
| CA-36 | RF-17 | Studio e Server locais | entra no Studio | o login e a primeira tela funcionam como antes | manual |
| CA-37 | RF-01, RF-04 | pedidos repetidos de login ou de aplicação | passam do limite sensível | 429, sem consumir o limite geral | rota |

# Technical Contract

## Decisões técnicas

| ID | Decisão | Evidência | Alternativas | Razão e impacto |
| --- | --- | --- | --- | --- |
| DT-01 | A sessão usa o cabeçalho `X-Backoffice-Session`, não `Authorization` | `HonoApp.createSupabaseClient` trata todo `Authorization` como token do Supabase; `X-Api-Key` é o precedente | `Authorization: Bearer` | A sessão não alcança as rotas atuais nem altera o cliente do Supabase |
| DT-02 | O código tem 32 bytes aleatórios e é guardado como SHA-256, com o `ApiKeySecretProvider` existente | `NodeCryptoApiKeySecretProvider` | JWT; hash lento | Um valor aleatório de 256 bits não precisa de hash lento. A revogação vale na hora |
| DT-03 | Nova porta `AccountCredentialsProvider`. O adapter confere a senha e encerra só o acesso que abriu (`scope: 'local'`) | `SupabaseAuthService.signOut()` usa o escopo padrão, global; `AuthService` é implementado por três apps | Reusar `signIn` e `signOut` | Conferir a senha não derruba a Web nem o Studio, e as três implementações de `AuthService` não mudam. Se o encerramento falhar, a operação falha antes de qualquer escrita |
| DT-04 | `STARDUST_ENVIRONMENT` aceita `staging` e `production`, com `production` como padrão | Staging roda com `MODE=production`, então `MODE` não distingue os dois | Deduzir pela URL | Uma configuração esquecida pede senha a mais, nunca a menos |
| DT-05 | A preparação não grava no Server. O plano é um arquivo com um UUID criado pela ferramenta | Q23 | Guardar planos no Server | O Server recalcula o destino e confere o estado; o arquivo não é fonte de confiança |
| DT-06 | A aplicação é uma transação: trava, registro do plano com `onConflictDoNothing`, leitura, regras e um `UPDATE` cuja condição repete o nome e o link esperados e exige que nenhuma outra estrela use o link novo, com `returning` | Anti-padrão "condição verificada em leitura separada da escrita", em `database-rules.md` | Ler, conferir e gravar sem repetir a condição | Uma falha desfaz também o registro, e o plano continua utilizável |
| DT-07 | A trava é `pg_advisory_xact_lock`, exclusiva das trocas de nome do Backoffice | `stars.slug` não tem restrição de unicidade | Criar um índice único | Um índice pode falhar com dados existentes e mudaria as rotas atuais. A condição do `UPDATE` recusa um link já gravado por qualquer rota. Risco restante aceito: uma troca do Studio ainda não confirmada no mesmo instante pode repetir um link, como já é possível hoje |
| DT-08 | Restaurar envia o ID do plano de origem. O estado anterior vem do registro do Server, e não da cópia | O link anterior pode não derivar do nome, como nas estrelas com link `-trilha-anterior` | Aceitar qualquer link enviado | O Server nunca aceita um link arbitrário. Se o registro não existir, a restauração é recusada, e o nome ainda pode ser trocado por um plano comum |
| DT-09 | `StarRenamesRepository` é uma porta nova, em `space` | `database-rules.md` mantém as portas existentes; `StarsRepository` tem duas implementações | Acrescentar métodos a `StarsRepository` | As rotas atuais não mudam. A porta lê nome e link sem normalizar, para a comparação ser exata |
| DT-10 | O registro de planos não tem chave estrangeira para usuário ou estrela | RF-16; o registro precisa sobreviver à exclusão | `ON DELETE SET NULL` ou `CASCADE` | Quem aplicou e o que mudou não se perdem. A tabela guarda só o ID da conta |
| DT-11 | A sessão tem chave estrangeira para `users`, com `ON DELETE CASCADE` | `api_keys` | Sem chave | Excluir a conta encerra o acesso. O deploy do Server em staging recarrega as contas de demonstração, então pode exigir novo login ali |
| DT-12 | Sem resposta, ou com 5xx, a ferramenta consulta o plano até três vezes, com 2 segundos entre elas. "Não aplicado" não é definitivo | O pedido original pode chegar depois da consulta | Tratar "não aplicado" como falha definitiva | A cópia é mantida, e repetir a aplicação é seguro, pois o plano só vale uma vez |
| DT-13 | `commander` 14.0.3 | Lê comandos e opções e gera ajuda; é CommonJS e aceita Node 20 ou superior | `commander` 15, só ESM e com Node 22.12; `util.parseArgs` | Funciona com o Jest e com o `node >=22` do repositório. É a única dependência nova |
| DT-14 | O pacote é um único arquivo CommonJS, com todas as dependências embutidas, instalado por `npm install --global` a partir de um `.tgz` | Q26 | `pnpm link` | Um link dependeria do repositório, o que RF-15 proíbe |
| DT-15 | A senha e o e-mail são lidos com `node:readline` em modo sem eco, e as perguntas vão para a saída de erros | Recurso do Node | Biblioteca de perguntas | A saída padrão fica limpa para `--json` |
| DT-16 | `check:test-integrity` passa a exigir teste dos comandos e a aceitar os testes da ferramenta em `apps/backoffice-cli/src/cli/commands/**/tests/` e nas pastas `tests/` de `cli/commander`, `rest/services`, `storage` e `terminal` | `sdd.md`, `tooling.md` e o gate listam os locais permitidos, e nenhum cobre comandos; pedido do usuário na revisão 6 | Testes do programa completo em `src/tests/commander/` | O comando é testado como os demais handlers, e as demais peças ao lado de cada uma. Testes dedicados de clientes continuam proibidos: as regras dos pedidos são testadas pelo service. A jornada completa de preparar, aplicar e restaurar não tem mais um teste automático |
| DT-17 | `PreviewStarRenameUseCase` e `ApplyStarRenameUseCase`, em `backoffice`, dependem de `StarRenamesRepository`, de `space` | `core-package-rules.md` aceita a dependência quando ela faz parte da regra de negócio; precedente: `UpvoteCommentUseCase` com `UsersRepository` | Compor dois casos de uso no router | Alterar a estrela e gastar o plano são uma única regra, na mesma transação. Listar a trilha não usa planos e fica em `space` |
| DT-18 | A lista de administradores é conferida no Server, em `BackofficeMiddleware`, e não no Core | `core-package-rules.md` e `architecture.md`: God Account permanece no Server | Passar a lista aos casos de uso | O Core cuida de código, validade e senha. `VerifyGodAccountController` não é reusado porque responde 401, e aqui a falta de permissão precisa ser distinguida da sessão inválida |
| DT-19 | A ferramenta segue a camada REST: `BackofficeService` recebe um `RestClient` e devolve `RestResponse`; o `axios` fica em `AxiosRestClient` | `rest-layer-rules.md`; pedido do usuário na revisão 5 | `fetch` do Node; chamar o `axios` no service | A ferramenta usa a mesma biblioteca do Server e do Studio. Redirecionamentos e proxy do ambiente ficam desligados, para o código de sessão não seguir a outro endereço. A ferramenta importa do Core e do Validation também em execução, e o pacote final embute esse código |
| DT-20 | O comando é um handler: `Command.handle(terminal)`, com o contexto `Terminal`, em `packages/core/src/global/interfaces/cli` | O Core já define `Controller`/`Http`, `Action`/`Call`, `Job`/`Amqp` e `Tool`/`Mcp` | Classes com `execute(...)` próprias da ferramenta | O comando não conhece `commander` nem as entradas e saídas do Node. Trocar a biblioteca muda só `cli/commander` |
| DT-21 | Os comandos são declarados em grupos (`StarsCommandGroup` e outros três), registrados por `CommanderApp` | Cada camada já tem a sua peça de composição: routers no REST, functions nas filas e toolkits na IA | Declarar tudo em `CommanderApp` | As próximas entregas acrescentam grupos sem aumentar `CommanderApp`. "Command group" é um termo comum em linhas de comando, como na Azure CLI e na Google Cloud CLI |

## Conceitos novos

### Comando (`Command` e `Terminal`, Core global)

- **Propósito:** ser o ponto de entrada da linha de comando, como o controller é o do REST.
- **`Terminal`:** contexto de uma execução. Dá ao comando a entrada já lida e o ambiente, faz perguntas ao usuário e
  mostra avisos e o resultado. `CommanderTerminal` o implementa.
- **`Command`:** recebe os dados do `Terminal`, coordena service e arquivos locais, e mostra o resultado. Não tem
  regra de negócio, que fica no Server e no Core.
- **Falha:** o comando lança `CliError`. `CommanderApp` mostra o erro e define o código de saída.

### Grupo de comandos (`CommandGroup`, ferramenta)

- **Propósito:** declarar os comandos de um assunto, criar as suas dependências e chamar `handle`. Faz na linha de
  comando o papel do router no REST.
- **Exemplo:** `StarsCommandGroup` declara `stars list` e `stars rename`. `SessionCommandGroup` declara `login` e
  `logout`, que não têm uma primeira palavra em comum.
- **Limite:** não tem regra de negócio, não mostra resultados e não trata erros.

### Sessão do Backoffice (`BackofficeSession`, Core auth)

- **Propósito:** provar que uma conta administradora entrou, sem guardar a senha nem um acesso do Supabase.
- **Dono e fonte da verdade:** módulo `auth`; tabela `backoffice_sessions`.
- **Vida:** criada no login; ativa até completar 7 dias ou ser revogada. Não é renovada pelo uso. No
  instante exato de `expiresAt`, já não vale.
- **Autorização:** em cada pedido, o Core confere código e validade, e a borda do Server confere a lista de
  administradores. A sessão não autoriza aplicar sob regras de produção.

### Rótulo e troca de estrela (`StarLabel` e `StarRename`, Core space)

- **`StarLabel`:** nome e link de uma estrela, lidos e comparados sem normalização.
- **`StarRename`:** estrela, rótulo atual e próximo. Nasce de um nome novo, quando o link é calculado, ou
  de um rótulo anterior, quando nome e link voltam exatamente como eram.
- **Exemplo:** `Variáveis` / `variaveis` → `Guardando valores` / `guardando-valores`.

### Plano aplicado (`AppliedPlan`, Core backoffice)

- **Propósito:** impedir o segundo uso de um plano, registrar quem aplicou e permitir a restauração.
- **Dono e fonte da verdade:** módulo `backoffice`; tabela `backoffice_applied_plans`. O registro só
  existe se a alteração foi feita, porque os dois ficam na mesma transação.
- **Relação:** o plano pendente é só um arquivo da ferramenta. O Server o conhece quando é aplicado.

### Plano e cópia locais (`StoredPlan` e `StoredCopy`, ferramenta)

- **Plano:** arquivo com ambiente, operação e estado `pending`, `applied` ou `unknown`. Um plano `unknown`
  pode ser aplicado de novo sem risco de repetir a alteração.
- **Cópia:** estado anterior, com o mesmo ID do plano. É gravada como `unconfirmed` antes do pedido e
  passa a `saved` depois do sucesso. O plano de restauração também gera a sua própria cópia.
- **Falha:** uma recusa definitiva apaga a cópia da tentativa. Um resultado não confirmado a mantém.

## Expected file tree

`[N]` criar, `[M]` modificar e `[G]` gerar. As árvores têm os mesmos paths do mapa canônico.

### packages/core

```text
packages/core/
├── src/
│   ├── auth/
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   │   ├── dtos/
│   │   │   │   │   ├── BackofficeSessionDto.ts                   [N]
│   │   │   │   │   └── index.ts                                  [M]
│   │   │   │   ├── fakers/
│   │   │   │   │   ├── BackofficeSessionsFaker.ts                [N]
│   │   │   │   │   └── index.ts                                  [M]
│   │   │   │   ├── tests/
│   │   │   │   │   └── BackofficeSession.test.ts                 [N]
│   │   │   │   ├── BackofficeSession.ts                          [N]
│   │   │   │   └── index.ts                                      [M]
│   │   │   └── errors/
│   │   │       ├── AdminPasswordDeniedError.ts                   [N]
│   │   │       ├── BackofficeAccessDeniedError.ts                [N]
│   │   │       ├── BackofficeSessionInvalidError.ts              [N]
│   │   │       └── index.ts                                      [M]
│   │   ├── interfaces/
│   │   │   ├── AccountCredentialsProvider.ts                     [N]
│   │   │   ├── BackofficeSessionsRepository.ts                   [N]
│   │   │   └── index.ts                                          [M]
│   │   └── use-cases/
│   │       ├── tests/
│   │       │   ├── AuthenticateBackofficeSessionUseCase.test.ts  [N]
│   │       │   ├── CloseBackofficeSessionUseCase.test.ts         [N]
│   │       │   ├── OpenBackofficeSessionUseCase.test.ts          [N]
│   │       │   ├── VerifyAccountCredentialsUseCase.test.ts       [N]
│   │       │   └── VerifyAdminPasswordUseCase.test.ts            [N]
│   │       ├── AuthenticateBackofficeSessionUseCase.ts           [N]
│   │       ├── CloseBackofficeSessionUseCase.ts                  [N]
│   │       ├── OpenBackofficeSessionUseCase.ts                   [N]
│   │       ├── VerifyAccountCredentialsUseCase.ts                [N]
│   │       ├── VerifyAdminPasswordUseCase.ts                     [N]
│   │       └── index.ts                                          [M]
│   ├── backoffice/
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   │   ├── dtos/
│   │   │   │   │   ├── AppliedPlanDto.ts                         [N]
│   │   │   │   │   ├── StarRenameOperationDto.ts                 [N]
│   │   │   │   │   └── index.ts                                  [N]
│   │   │   │   ├── fakers/
│   │   │   │   │   ├── AppliedPlansFaker.ts                      [N]
│   │   │   │   │   └── index.ts                                  [N]
│   │   │   │   ├── tests/
│   │   │   │   │   └── AppliedPlan.test.ts                       [N]
│   │   │   │   ├── AppliedPlan.ts                                [N]
│   │   │   │   └── index.ts                                      [N]
│   │   │   └── errors/
│   │   │       ├── AppliedPlanNotFoundError.ts                   [N]
│   │   │       ├── PlanAlreadyAppliedError.ts                    [N]
│   │   │       ├── PlanMismatchError.ts                          [N]
│   │   │       └── index.ts                                      [N]
│   │   ├── interfaces/
│   │   │   ├── AppliedPlansRepository.ts                         [N]
│   │   │   ├── BackofficeService.ts                              [N]
│   │   │   └── index.ts                                          [N]
│   │   └── use-cases/
│   │       ├── tests/
│   │       │   ├── ApplyStarRenameUseCase.test.ts                [N]
│   │       │   ├── GetAppliedPlanUseCase.test.ts                 [N]
│   │       │   └── PreviewStarRenameUseCase.test.ts              [N]
│   │       ├── ApplyStarRenameUseCase.ts                         [N]
│   │       ├── GetAppliedPlanUseCase.ts                          [N]
│   │       ├── PreviewStarRenameUseCase.ts                       [N]
│   │       └── index.ts                                          [N]
│   ├── global/
│   │   ├── constants/
│   │   │   └── http-headers.ts                                   [M]
│   │   └── interfaces/
│   │       ├── cli/
│   │       │   ├── Command.ts                                    [N]
│   │       │   ├── Terminal.ts                                   [N]
│   │       │   └── index.ts                                      [N]
│   │       └── index.ts                                          [M]
│   ├── space/
│   │   ├── domain/
│   │   │   ├── entities/dtos/
│   │   │   │   ├── GalaxyTreeDto.ts                              [N]
│   │   │   │   └── index.ts                                      [M]
│   │   │   ├── errors/
│   │   │   │   ├── StarChangedError.ts                           [N]
│   │   │   │   ├── StarLinkInUseError.ts                         [N]
│   │   │   │   ├── StarNameUnchangedError.ts                     [N]
│   │   │   │   └── index.ts                                      [M]
│   │   │   └── structures/
│   │   │       ├── dtos/
│   │   │       │   ├── StarLabelDto.ts                           [N]
│   │   │       │   ├── StarRenameDto.ts                          [N]
│   │   │       │   └── index.ts                                  [N]
│   │   │       ├── tests/
│   │   │       │   ├── StarLabel.test.ts                         [N]
│   │   │       │   └── StarRename.test.ts                        [N]
│   │   │       ├── StarLabel.ts                                  [N]
│   │   │       ├── StarRename.ts                                 [N]
│   │   │       └── index.ts                                      [M]
│   │   ├── interfaces/
│   │   │   ├── StarRenamesRepository.ts                          [N]
│   │   │   └── index.ts                                          [M]
│   │   └── use-cases/
│   │       ├── tests/
│   │       │   └── ListGalaxyTreeUseCase.test.ts                 [N]
│   │       ├── ListGalaxyTreeUseCase.ts                          [N]
│   │       └── index.ts                                          [M]
│   └── main.ts                                                   [M]
└── package.json                                                  [M]
```

### packages/validation

```text
packages/validation/
├── src/
│   ├── modules/backoffice/schemas/
│   │   ├── applyPlanSchema.ts              [N]
│   │   ├── index.ts                        [N]
│   │   ├── openBackofficeSessionSchema.ts  [N]
│   │   └── previewStarRenameSchema.ts      [N]
│   └── main.ts                             [M]
└── package.json                            [M]
```

### apps/server

```text
apps/server/
├── rest-client/backoffice/
│   └── backoffice.rest                                     [N]
├── src/
│   ├── app/hono/
│   │   ├── middlewares/
│   │   │   ├── BackofficeMiddleware.ts                     [N]
│   │   │   ├── RateLimitMiddleware.ts                      [M]
│   │   │   └── index.ts                                    [M]
│   │   ├── routers/
│   │   │   ├── backoffice/
│   │   │   │   ├── BackofficeRouter.ts                     [N]
│   │   │   │   └── index.ts                                [N]
│   │   │   └── index.ts                                    [M]
│   │   └── HonoApp.ts                                      [M]
│   ├── constants/
│   │   └── env.ts                                          [M]
│   ├── database/drizzle/
│   │   ├── mappers/
│   │   │   ├── auth/
│   │   │   │   ├── DrizzleBackofficeSessionMapper.ts       [N]
│   │   │   │   └── index.ts                                [M]
│   │   │   ├── backoffice/
│   │   │   │   ├── DrizzleAppliedPlanMapper.ts             [N]
│   │   │   │   └── index.ts                                [N]
│   │   │   ├── space/
│   │   │   │   ├── DrizzleStarLabelMapper.ts               [N]
│   │   │   │   └── index.ts                                [M]
│   │   │   └── index.ts                                    [M]
│   │   ├── migrations/
│   │   │   ├── meta/
│   │   │   │   ├── 0014_snapshot.json                      [G]
│   │   │   │   └── _journal.json                           [G]
│   │   │   └── 0014_create_backoffice_tables.sql           [G]
│   │   ├── models/
│   │   │   ├── auth/
│   │   │   │   ├── backoffice-session-model.ts             [N]
│   │   │   │   └── index.ts                                [M]
│   │   │   ├── backoffice/
│   │   │   │   ├── applied-plan-model.ts                   [N]
│   │   │   │   └── index.ts                                [N]
│   │   │   └── index.ts                                    [M]
│   │   ├── repositories/
│   │   │   ├── auth/
│   │   │   │   ├── DrizzleBackofficeSessionsRepository.ts  [N]
│   │   │   │   └── index.ts                                [M]
│   │   │   ├── backoffice/
│   │   │   │   ├── DrizzleAppliedPlansRepository.ts        [N]
│   │   │   │   └── index.ts                                [N]
│   │   │   ├── space/
│   │   │   │   ├── DrizzleStarRenamesRepository.ts         [N]
│   │   │   │   └── index.ts                                [M]
│   │   │   └── index.ts                                    [M]
│   │   └── types/entities/
│   │       ├── auth/
│   │       │   ├── DrizzleBackofficeSession.ts             [N]
│   │       │   └── index.ts                                [M]
│   │       ├── backoffice/
│   │       │   ├── DrizzleAppliedPlan.ts                   [N]
│   │       │   └── index.ts                                [N]
│   │       └── index.ts                                    [M]
│   ├── provision/auth/
│   │   ├── SupabaseAccountCredentialsProvider.ts           [N]
│   │   └── index.ts                                        [M]
│   ├── rest/controllers/backoffice/
│   │   ├── tests/
│   │   │   ├── ApplyStarRenameController.test.ts           [N]
│   │   │   ├── CloseBackofficeSessionController.test.ts    [N]
│   │   │   ├── FetchAppliedPlanController.test.ts          [N]
│   │   │   ├── ListGalaxyTreeController.test.ts            [N]
│   │   │   ├── OpenBackofficeSessionController.test.ts     [N]
│   │   │   └── PreviewStarRenameController.test.ts         [N]
│   │   ├── ApplyStarRenameController.ts                    [N]
│   │   ├── CloseBackofficeSessionController.ts             [N]
│   │   ├── FetchAppliedPlanController.ts                   [N]
│   │   ├── ListGalaxyTreeController.ts                     [N]
│   │   ├── OpenBackofficeSessionController.ts              [N]
│   │   ├── PreviewStarRenameController.ts                  [N]
│   │   └── index.ts                                        [N]
│   └── tests/
│       ├── fixtures/
│       │   └── BackofficeFixture.ts                        [N]
│       └── hono/routes/
│           ├── backoffice/
│           │   ├── ApplyPlanRoute.test.ts                  [N]
│           │   ├── CloseBackofficeSessionRoute.test.ts     [N]
│           │   ├── FetchAppliedPlanRoute.test.ts           [N]
│           │   ├── ListGalaxyTreeRoute.test.ts             [N]
│           │   ├── OpenBackofficeSessionRoute.test.ts      [N]
│           │   └── PreviewStarRenameRoute.test.ts          [N]
│           ├── global/
│           │   └── RateLimiterRoute.test.ts                [M]
│           └── space/stars/
│               ├── EditStarNameRoute.test.ts               [M]
│               └── FetchStarByIdRoute.test.ts              [M]
└── .env.example                                            [M]
```

### apps/backoffice-cli

```text
apps/backoffice-cli/
├── src/
│   ├── cli/
│   │   ├── commander/
│   │   │   ├── command-groups/
│   │   │   │   ├── CopiesCommandGroup.ts           [N]
│   │   │   │   ├── PlansCommandGroup.ts            [N]
│   │   │   │   ├── SessionCommandGroup.ts          [N]
│   │   │   │   ├── StarsCommandGroup.ts            [N]
│   │   │   │   └── index.ts                        [N]
│   │   │   ├── CommandGroup.ts                     [N]
│   │   │   ├── CommanderApp.ts                     [N]
│   │   │   ├── CommanderTerminal.ts                [N]
│   │   │   └── index.ts                            [N]
│   │   └── commands/
│   │       ├── auth/
│   │       │   ├── tests/
│   │       │   │   ├── LoginCommand.test.ts        [N]
│   │       │   │   └── LogoutCommand.test.ts       [N]
│   │       │   ├── LoginCommand.ts                 [N]
│   │       │   ├── LogoutCommand.ts                [N]
│   │       │   └── index.ts                        [N]
│   │       ├── backoffice/
│   │       │   ├── tests/
│   │       │   │   ├── ApplyPlanCommand.test.ts    [N]
│   │       │   │   ├── ListCopiesCommand.test.ts   [N]
│   │       │   │   ├── ListPlansCommand.test.ts    [N]
│   │       │   │   ├── RestoreCopyCommand.test.ts  [N]
│   │       │   │   └── ShowPlanCommand.test.ts     [N]
│   │       │   ├── ApplyPlanCommand.ts             [N]
│   │       │   ├── ListCopiesCommand.ts            [N]
│   │       │   ├── ListPlansCommand.ts             [N]
│   │       │   ├── RestoreCopyCommand.ts           [N]
│   │       │   ├── ShowPlanCommand.ts              [N]
│   │       │   └── index.ts                        [N]
│   │       └── space/
│   │           ├── tests/
│   │           │   ├── ListStarsCommand.test.ts    [N]
│   │           │   └── RenameStarCommand.test.ts   [N]
│   │           ├── ListStarsCommand.ts             [N]
│   │           ├── RenameStarCommand.ts            [N]
│   │           └── index.ts                        [N]
│   ├── constants/
│   │   ├── environments.ts                         [N]
│   │   ├── exit-codes.ts                           [N]
│   │   └── index.ts                                [N]
│   ├── errors/
│   │   ├── CliError.ts                             [N]
│   │   └── index.ts                                [N]
│   ├── rest/
│   │   ├── axios/
│   │   │   ├── AxiosRestClient.ts                  [N]
│   │   │   └── index.ts                            [N]
│   │   └── services/
│   │       ├── BackofficeService.ts                [N]
│   │       └── index.ts                            [N]
│   ├── storage/
│   │   ├── CopiesStorage.ts                        [N]
│   │   ├── PlansStorage.ts                         [N]
│   │   ├── PrivateFile.ts                          [N]
│   │   ├── SessionsStorage.ts                      [N]
│   │   ├── index.ts                                [N]
│   │   └── schemas.ts                              [N]
│   ├── terminal/
│   │   ├── NodePrompt.ts                           [N]
│   │   ├── Output.ts                               [N]
│   │   └── index.ts                                [N]
│   ├── types/
│   │   └── index.ts                                [N]
│   └── main.ts                                     [N]
├── README.md                                       [N]
├── jest.config.ts                                  [N]
├── package.json                                    [N]
├── tsconfig.json                                   [N]
└── tsup.config.ts                                  [N]
```

### Raiz do repositório

```text
.
├── .github/workflows/
│   └── backoffice-cli-ci.yaml               [N]
├── documentation/
│   ├── prds/admin/
│   │   └── stardust-backoffice-prd.md       [M]
│   ├── rules/
│   │   ├── database-rules.md                [M]
│   │   ├── handlers-testing-rules.md        [M]
│   │   └── rules.md                         [M]
│   ├── architecture.md                      [M]
│   ├── github-flow.md                       [M]
│   ├── infrastructure.md                    [M]
│   ├── modules.md                           [M]
│   ├── sdd.md                               [M]
│   └── tooling.md                           [M]
├── scripts/
│   ├── tests/
│   │   ├── check-changed.test.mjs           [M]
│   │   ├── check-complexity.test.mjs        [M]
│   │   ├── check-test-integrity.test.mjs    [M]
│   │   ├── install-backoffice-cli.test.mjs  [N]
│   │   └── run-hermes-pr-review.test.mjs    [M]
│   ├── check-changed.mjs                    [M]
│   ├── check-complexity.mjs                 [M]
│   ├── check-test-integrity.mjs             [M]
│   ├── install-backoffice-cli.mjs           [N]
│   └── run-hermes-pr-review.mjs             [M]
├── .dependency-cruiser.cjs                  [M]
├── README.md                                [M]
├── coverage-baseline.json                   [M]
├── knip.json                                [M]
├── package.json                             [M]
└── pnpm-lock.yaml                           [G]
```

## Mapa canônico de paths afetados

### packages/core — pacote e global

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `packages/core/package.json` | Modify | Exports de `./backoffice/*` e import `#backoffice/*` | AV-07 |
| `packages/core/src/main.ts` | Modify | Exporta o módulo `backoffice` | AV-07 |
| `packages/core/src/global/interfaces/cli/Terminal.ts` | Create | `Terminal` e `TerminalEnvironment` | AV-05, AV-08 |
| `packages/core/src/global/interfaces/cli/Command.ts` | Create | `Command` | AV-05, AV-08 |
| `packages/core/src/global/interfaces/cli/index.ts` | Create | Barrel | AV-07 |
| `packages/core/src/global/interfaces/index.ts` | Modify | Exporta `cli` | AV-07 |
| `packages/core/src/global/constants/http-headers.ts` | Modify | `xBackofficeSession: 'X-Backoffice-Session'` | AV-04 |

### packages/core — auth

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `packages/core/src/auth/domain/entities/BackofficeSession.ts` | Create | `BackofficeSession` | AV-01 |
| `packages/core/src/auth/domain/entities/index.ts` | Modify | Exporta a entidade | AV-07 |
| `packages/core/src/auth/domain/entities/dtos/BackofficeSessionDto.ts` | Create | `BackofficeSessionDto` | AV-07 |
| `packages/core/src/auth/domain/entities/dtos/index.ts` | Modify | Exporta o DTO | AV-07 |
| `packages/core/src/auth/domain/entities/fakers/BackofficeSessionsFaker.ts` | Create | `BackofficeSessionsFaker.fake` e `fakeDto` | AV-02 |
| `packages/core/src/auth/domain/entities/fakers/index.ts` | Modify | Exporta o faker | AV-07 |
| `packages/core/src/auth/domain/entities/tests/BackofficeSession.test.ts` | Create | Validade e revogação | AV-01 |
| `packages/core/src/auth/domain/errors/BackofficeSessionInvalidError.ts` | Create | 401: sessão ausente, expirada ou revogada | AV-02, AV-04 |
| `packages/core/src/auth/domain/errors/BackofficeAccessDeniedError.ts` | Create | 403: conta fora da lista, lançado pela borda | AV-04 |
| `packages/core/src/auth/domain/errors/AdminPasswordDeniedError.ts` | Create | 403: senha ausente, errada ou de outra conta | AV-02, AV-04 |
| `packages/core/src/auth/domain/errors/index.ts` | Modify | Exporta os três erros | AV-07 |
| `packages/core/src/auth/interfaces/BackofficeSessionsRepository.ts` | Create | `findByHash`, `add`, `revoke` | AV-02, AV-04 |
| `packages/core/src/auth/interfaces/AccountCredentialsProvider.ts` | Create | `verify` | AV-02, AV-04 |
| `packages/core/src/auth/interfaces/index.ts` | Modify | Exporta as duas portas | AV-07 |
| `packages/core/src/auth/use-cases/VerifyAccountCredentialsUseCase.ts` | Create | Confere e-mail e senha | AV-02 |
| `packages/core/src/auth/use-cases/OpenBackofficeSessionUseCase.ts` | Create | Cria a sessão da conta conferida | AV-02 |
| `packages/core/src/auth/use-cases/AuthenticateBackofficeSessionUseCase.ts` | Create | Confere código, validade e revogação | AV-02 |
| `packages/core/src/auth/use-cases/CloseBackofficeSessionUseCase.ts` | Create | Revoga a sessão | AV-02 |
| `packages/core/src/auth/use-cases/VerifyAdminPasswordUseCase.ts` | Create | Confere a senha da conta da sessão | AV-02 |
| `packages/core/src/auth/use-cases/index.ts` | Modify | Exporta os cinco casos de uso | AV-07 |
| `packages/core/src/auth/use-cases/tests/VerifyAccountCredentialsUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |
| `packages/core/src/auth/use-cases/tests/OpenBackofficeSessionUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |
| `packages/core/src/auth/use-cases/tests/AuthenticateBackofficeSessionUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |
| `packages/core/src/auth/use-cases/tests/CloseBackofficeSessionUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |
| `packages/core/src/auth/use-cases/tests/VerifyAdminPasswordUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |

### packages/core — space

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `packages/core/src/space/domain/structures/StarLabel.ts` | Create | `StarLabel` | AV-01 |
| `packages/core/src/space/domain/structures/StarRename.ts` | Create | `StarRename` | AV-01 |
| `packages/core/src/space/domain/structures/index.ts` | Modify | Exporta as duas estruturas | AV-07 |
| `packages/core/src/space/domain/structures/dtos/StarLabelDto.ts` | Create | `StarLabelDto` | AV-07 |
| `packages/core/src/space/domain/structures/dtos/StarRenameDto.ts` | Create | `StarRenameDto` | AV-07 |
| `packages/core/src/space/domain/structures/dtos/index.ts` | Create | Barrel. O export `./space/structures/dtos` já existe, mas aponta para um arquivo ausente | AV-07 |
| `packages/core/src/space/domain/structures/tests/StarLabel.test.ts` | Create | Link calculado, vazio e comparação exata | AV-01 |
| `packages/core/src/space/domain/structures/tests/StarRename.test.ts` | Create | Nome novo e retorno ao rótulo anterior | AV-01 |
| `packages/core/src/space/domain/errors/StarNameUnchangedError.ts` | Create | 409: nada mudaria | AV-01 |
| `packages/core/src/space/domain/errors/StarLinkInUseError.ts` | Create | 409: link de outra estrela | AV-02, AV-04 |
| `packages/core/src/space/domain/errors/StarChangedError.ts` | Create | 409: estrela diferente do plano | AV-02, AV-04 |
| `packages/core/src/space/domain/errors/index.ts` | Modify | Exporta os três erros | AV-07 |
| `packages/core/src/space/interfaces/StarRenamesRepository.ts` | Create | `lock`, `findCurrentLabel`, `isSlugInUse`, `replaceLabel` | AV-02, AV-04 |
| `packages/core/src/space/interfaces/index.ts` | Modify | Exporta a porta | AV-07 |
| `packages/core/src/space/domain/entities/dtos/GalaxyTreeDto.ts` | Create | `GalaxyTreeDto` | AV-07 |
| `packages/core/src/space/domain/entities/dtos/index.ts` | Modify | Exporta o DTO | AV-07 |
| `packages/core/src/space/use-cases/ListGalaxyTreeUseCase.ts` | Create | Monta a árvore de galáxias | AV-02 |
| `packages/core/src/space/use-cases/index.ts` | Modify | Exporta o caso de uso | AV-07 |
| `packages/core/src/space/use-cases/tests/ListGalaxyTreeUseCase.test.ts` | Create | Ordem, situação e galáxia sem planetas | AV-02 |

### packages/core — backoffice

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `packages/core/src/backoffice/domain/entities/AppliedPlan.ts` | Create | `AppliedPlan` | AV-01 |
| `packages/core/src/backoffice/domain/entities/index.ts` | Create | Barrel | AV-07 |
| `packages/core/src/backoffice/domain/entities/dtos/AppliedPlanDto.ts` | Create | `AppliedPlanDto` | AV-07 |
| `packages/core/src/backoffice/domain/entities/dtos/StarRenameOperationDto.ts` | Create | `StarRenameOperationDto` | AV-07 |
| `packages/core/src/backoffice/domain/entities/dtos/index.ts` | Create | Barrel | AV-07 |
| `packages/core/src/backoffice/domain/entities/fakers/AppliedPlansFaker.ts` | Create | `AppliedPlansFaker.fake` e `fakeDto` | AV-02 |
| `packages/core/src/backoffice/domain/entities/fakers/index.ts` | Create | Barrel | AV-07 |
| `packages/core/src/backoffice/domain/entities/tests/AppliedPlan.test.ts` | Create | Criação e estado anterior | AV-01 |
| `packages/core/src/backoffice/domain/errors/PlanAlreadyAppliedError.ts` | Create | 409: segundo uso | AV-02, AV-04 |
| `packages/core/src/backoffice/domain/errors/PlanMismatchError.ts` | Create | 409: destino diferente do recalculado | AV-02, AV-04 |
| `packages/core/src/backoffice/domain/errors/AppliedPlanNotFoundError.ts` | Create | 404: origem da restauração sem registro | AV-02, AV-04 |
| `packages/core/src/backoffice/domain/errors/index.ts` | Create | Barrel | AV-07 |
| `packages/core/src/backoffice/interfaces/AppliedPlansRepository.ts` | Create | `findById`, `add` | AV-02, AV-04 |
| `packages/core/src/backoffice/interfaces/BackofficeService.ts` | Create | Contrato e tipos de resposta do service da ferramenta | AV-05, AV-08 |
| `packages/core/src/backoffice/interfaces/index.ts` | Create | Barrel | AV-07 |
| `packages/core/src/backoffice/use-cases/PreviewStarRenameUseCase.ts` | Create | Calcula a troca, sem gravar | AV-02 |
| `packages/core/src/backoffice/use-cases/ApplyStarRenameUseCase.ts` | Create | Aplica o plano uma única vez | AV-02 |
| `packages/core/src/backoffice/use-cases/GetAppliedPlanUseCase.ts` | Create | Diz se o plano foi aplicado | AV-02 |
| `packages/core/src/backoffice/use-cases/index.ts` | Create | Barrel | AV-07 |
| `packages/core/src/backoffice/use-cases/tests/PreviewStarRenameUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |
| `packages/core/src/backoffice/use-cases/tests/ApplyStarRenameUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |
| `packages/core/src/backoffice/use-cases/tests/GetAppliedPlanUseCase.test.ts` | Create | Sucesso e recusas | AV-02 |

### packages/validation

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `packages/validation/package.json` | Modify | Export `./backoffice/schemas` | AV-07 |
| `packages/validation/src/main.ts` | Modify | Exporta o módulo | AV-07 |
| `packages/validation/src/modules/backoffice/schemas/openBackofficeSessionSchema.ts` | Create | Corpo do login | AV-04 |
| `packages/validation/src/modules/backoffice/schemas/previewStarRenameSchema.ts` | Create | Corpo da preparação | AV-04 |
| `packages/validation/src/modules/backoffice/schemas/applyPlanSchema.ts` | Create | Corpo da aplicação | AV-04 |
| `packages/validation/src/modules/backoffice/schemas/index.ts` | Create | Barrel | AV-07 |

### apps/server — banco

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/server/src/database/drizzle/models/auth/backoffice-session-model.ts` | Create | `backofficeSessionModel` | AV-04 |
| `apps/server/src/database/drizzle/models/auth/index.ts` | Modify | Exporta o model | AV-07 |
| `apps/server/src/database/drizzle/models/backoffice/applied-plan-model.ts` | Create | `appliedPlanModel`, tabela `backoffice_applied_plans` | AV-04 |
| `apps/server/src/database/drizzle/models/backoffice/index.ts` | Create | Barrel | AV-07 |
| `apps/server/src/database/drizzle/models/index.ts` | Modify | Exporta `backoffice` | AV-07 |
| `apps/server/src/database/drizzle/types/entities/auth/DrizzleBackofficeSession.ts` | Create | Tipos de leitura e escrita | AV-07 |
| `apps/server/src/database/drizzle/types/entities/auth/index.ts` | Modify | Exporta os tipos | AV-07 |
| `apps/server/src/database/drizzle/types/entities/backoffice/DrizzleAppliedPlan.ts` | Create | Tipos de leitura e escrita | AV-07 |
| `apps/server/src/database/drizzle/types/entities/backoffice/index.ts` | Create | Barrel | AV-07 |
| `apps/server/src/database/drizzle/types/entities/index.ts` | Modify | Exporta `backoffice` | AV-07 |
| `apps/server/src/database/drizzle/mappers/auth/DrizzleBackofficeSessionMapper.ts` | Create | `toEntity`, `toDrizzle`; `user_id` ↔ `accountId` | AV-04 |
| `apps/server/src/database/drizzle/mappers/auth/index.ts` | Modify | Exporta o mapper | AV-07 |
| `apps/server/src/database/drizzle/mappers/backoffice/DrizzleAppliedPlanMapper.ts` | Create | `toEntity`, `toDrizzle` | AV-04 |
| `apps/server/src/database/drizzle/mappers/backoffice/index.ts` | Create | Barrel | AV-07 |
| `apps/server/src/database/drizzle/mappers/index.ts` | Modify | Exporta `backoffice` | AV-07 |
| `apps/server/src/database/drizzle/repositories/auth/DrizzleBackofficeSessionsRepository.ts` | Create | Implementa `BackofficeSessionsRepository` | AV-04 |
| `apps/server/src/database/drizzle/repositories/auth/index.ts` | Modify | Exporta o repository | AV-07 |
| `apps/server/src/database/drizzle/repositories/backoffice/DrizzleAppliedPlansRepository.ts` | Create | Implementa `AppliedPlansRepository` | AV-04 |
| `apps/server/src/database/drizzle/repositories/backoffice/index.ts` | Create | Barrel | AV-07 |
| `apps/server/src/database/drizzle/repositories/index.ts` | Modify | Exporta `backoffice` | AV-07 |
| `apps/server/src/database/drizzle/mappers/space/DrizzleStarLabelMapper.ts` | Create | `toEntity`, `toDrizzle` de nome e link | AV-04 |
| `apps/server/src/database/drizzle/mappers/space/index.ts` | Modify | Exporta o mapper | AV-07 |
| `apps/server/src/database/drizzle/repositories/space/DrizzleStarRenamesRepository.ts` | Create | Implementa `StarRenamesRepository` | AV-04 |
| `apps/server/src/database/drizzle/repositories/space/index.ts` | Modify | Exporta o repository | AV-07 |

### apps/server — migration gerada

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/server/src/database/drizzle/migrations/0014_create_backoffice_tables.sql` | Generate | Fonte: os dois models. Comando: `pnpm --filter @stardust/server run db:generate -- --name create_backoffice_tables` | AV-04 |
| `apps/server/src/database/drizzle/migrations/meta/0014_snapshot.json` | Generate | Mesmo comando | AV-04 |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | Mesmo comando | AV-04 |

### apps/server — REST, provision e configuração

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/server/src/rest/controllers/backoffice/OpenBackofficeSessionController.ts` | Create | `handle`: 201 com código, conta e validade | AV-03 |
| `apps/server/src/rest/controllers/backoffice/CloseBackofficeSessionController.ts` | Create | `handle`: 204 | AV-03 |
| `apps/server/src/rest/controllers/backoffice/ListGalaxyTreeController.ts` | Create | `handle`: 200 com a árvore | AV-03 |
| `apps/server/src/rest/controllers/backoffice/PreviewStarRenameController.ts` | Create | `handle`: 200 com a operação e `isPasswordRequired` | AV-03 |
| `apps/server/src/rest/controllers/backoffice/ApplyStarRenameController.ts` | Create | `handle`: 200 com o plano aplicado | AV-03 |
| `apps/server/src/rest/controllers/backoffice/FetchAppliedPlanController.ts` | Create | `handle`: 200 com `isApplied` | AV-03 |
| `apps/server/src/rest/controllers/backoffice/index.ts` | Create | Barrel | AV-07 |
| `apps/server/src/rest/controllers/backoffice/tests/OpenBackofficeSessionController.test.ts` | Create | Entrada, status e corpo | AV-03 |
| `apps/server/src/rest/controllers/backoffice/tests/CloseBackofficeSessionController.test.ts` | Create | Entrada, status e corpo | AV-03 |
| `apps/server/src/rest/controllers/backoffice/tests/ListGalaxyTreeController.test.ts` | Create | Entrada, status e corpo | AV-03 |
| `apps/server/src/rest/controllers/backoffice/tests/PreviewStarRenameController.test.ts` | Create | Entrada, status e corpo | AV-03 |
| `apps/server/src/rest/controllers/backoffice/tests/ApplyStarRenameController.test.ts` | Create | Entrada, status e corpo | AV-03 |
| `apps/server/src/rest/controllers/backoffice/tests/FetchAppliedPlanController.test.ts` | Create | Entrada, status e corpo | AV-03 |
| `apps/server/src/provision/auth/SupabaseAccountCredentialsProvider.ts` | Create | Implementa `AccountCredentialsProvider`; saída com escopo local | AV-04 |
| `apps/server/src/provision/auth/index.ts` | Modify | Exporta o provider | AV-07 |
| `apps/server/src/constants/env.ts` | Modify | `environment`, de `STARDUST_ENVIRONMENT`, com padrão `production` | AV-07 |
| `apps/server/.env.example` | Modify | Documenta `STARDUST_ENVIRONMENT` | AV-07 |
| `apps/server/rest-client/backoffice/backoffice.rest` | Create | Exemplos das seis rotas, sem credencial | Não executável |

### apps/server — Hono

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/server/src/app/hono/middlewares/BackofficeMiddleware.ts` | Create | `verifyCredentials`, `verifySession`, `verifyPlanPassword` | AV-04 |
| `apps/server/src/app/hono/middlewares/index.ts` | Modify | Exporta o middleware | AV-07 |
| `apps/server/src/app/hono/middlewares/RateLimitMiddleware.ts` | Modify | Limite sensível em login e aplicação | AV-04 |
| `apps/server/src/app/hono/routers/backoffice/BackofficeRouter.ts` | Create | Seis rotas e a transação da aplicação | AV-04 |
| `apps/server/src/app/hono/routers/backoffice/index.ts` | Create | Barrel | AV-07 |
| `apps/server/src/app/hono/routers/index.ts` | Modify | Exporta o router | AV-07 |
| `apps/server/src/app/hono/HonoApp.ts` | Modify | Cria e monta o router | AV-04 |

### apps/server — testes de rota

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/server/src/tests/fixtures/BackofficeFixture.ts` | Create | Abre sessão, muda validade, lê e remove registros próprios | AV-04 |
| `apps/server/src/tests/hono/routes/backoffice/OpenBackofficeSessionRoute.test.ts` | Create | Sucesso, recusas e persistência | AV-04 |
| `apps/server/src/tests/hono/routes/backoffice/CloseBackofficeSessionRoute.test.ts` | Create | Sucesso, recusas e persistência | AV-04 |
| `apps/server/src/tests/hono/routes/backoffice/ListGalaxyTreeRoute.test.ts` | Create | Sucesso, recusas e persistência | AV-04 |
| `apps/server/src/tests/hono/routes/backoffice/PreviewStarRenameRoute.test.ts` | Create | Sucesso, recusas e persistência | AV-04 |
| `apps/server/src/tests/hono/routes/backoffice/ApplyPlanRoute.test.ts` | Create | Sucesso, recusas e persistência | AV-04 |
| `apps/server/src/tests/hono/routes/backoffice/FetchAppliedPlanRoute.test.ts` | Create | Sucesso, recusas e persistência | AV-04 |
| `apps/server/src/tests/hono/routes/global/RateLimiterRoute.test.ts` | Modify | Limite sensível das duas rotas novas | AV-04 |
| `apps/server/src/tests/hono/routes/space/stars/FetchStarByIdRoute.test.ts` | Modify | Recusa a sessão do Backoffice | AV-04 |
| `apps/server/src/tests/hono/routes/space/stars/EditStarNameRoute.test.ts` | Modify | Recusa a sessão do Backoffice | AV-04 |

### apps/backoffice-cli — pacote

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/backoffice-cli/package.json` | Create | `@stardust/backoffice-cli`, `bin.stardust`, `engines.node >=22` e scripts `build`, `check:code`, `check:types`, `check:complexity`, `check:architecture`, `format`, `lint`, `test:unit`, `test:coverage` | AV-06, AV-07 |
| `apps/backoffice-cli/tsconfig.json` | Create | TypeScript estrito, alias `@/*` | AV-07 |
| `apps/backoffice-cli/jest.config.ts` | Create | Jest com `ts-jest`; exclui testes e barrels da cobertura | AV-05 |
| `apps/backoffice-cli/tsup.config.ts` | Create | Arquivo único CommonJS, dependências embutidas e linha `#!/usr/bin/env node` | AV-06 |
| `apps/backoffice-cli/README.md` | Create | Instalação, ambientes, comandos, arquivos e códigos de saída | Leitura |

### apps/backoffice-cli — entrada e comandos

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/backoffice-cli/src/main.ts` | Create | Composição real: pasta do usuário, terminal, saídas e código de saída | AV-06 |
| `apps/backoffice-cli/src/cli/commander/CommanderApp.ts` | Create | Registra os grupos, valida as opções, trata erros e define o código de saída | AV-08 |
| `apps/backoffice-cli/src/cli/commander/CommandGroup.ts` | Create | Classe base: `registerCommands`, criação de `Terminal` e do service | AV-08 |
| `apps/backoffice-cli/src/cli/commander/command-groups/SessionCommandGroup.ts` | Create | `login` e `logout` | AV-08 |
| `apps/backoffice-cli/src/cli/commander/command-groups/StarsCommandGroup.ts` | Create | `stars list` e `stars rename` | AV-08 |
| `apps/backoffice-cli/src/cli/commander/command-groups/PlansCommandGroup.ts` | Create | `plans list`, `plans show` e `plans apply` | AV-08 |
| `apps/backoffice-cli/src/cli/commander/command-groups/CopiesCommandGroup.ts` | Create | `copies list` e `copies restore` | AV-08 |
| `apps/backoffice-cli/src/cli/commander/command-groups/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/cli/commander/CommanderTerminal.ts` | Create | Implementa `Terminal`, com `Prompt` e `Output` | AV-08 |
| `apps/backoffice-cli/src/cli/commander/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/cli/commands/auth/LoginCommand.ts` | Create | `LoginCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/auth/LogoutCommand.ts` | Create | `LogoutCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/space/ListStarsCommand.ts` | Create | `ListStarsCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/space/RenameStarCommand.ts` | Create | `RenameStarCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/backoffice/ListPlansCommand.ts` | Create | `ListPlansCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/backoffice/ShowPlanCommand.ts` | Create | `ShowPlanCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/backoffice/ApplyPlanCommand.ts` | Create | `ApplyPlanCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/backoffice/ListCopiesCommand.ts` | Create | `ListCopiesCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/backoffice/RestoreCopyCommand.ts` | Create | `RestoreCopyCommand implements Command` | AV-05, AV-08 |
| `apps/backoffice-cli/src/cli/commands/auth/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/cli/commands/space/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/cli/commands/backoffice/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/cli/commands/auth/tests/LoginCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/auth/tests/LogoutCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/space/tests/ListStarsCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/space/tests/RenameStarCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ListPlansCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ShowPlanCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ApplyPlanCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/ListCopiesCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commands/backoffice/tests/RestoreCopyCommand.test.ts` | Create | Sucesso e recusas | AV-05 |
| `apps/backoffice-cli/src/cli/commander/tests/CommanderApp.test.ts` | Create | Grupos, sessão, falta de terminal, JSON e códigos de saída, com o service simulado | AV-08 |
| `apps/backoffice-cli/src/rest/services/tests/BackofficeService.test.ts` | Create | Rotas do service e regras dos pedidos, sobre o cliente real e um servidor local | AV-08 |
| `apps/backoffice-cli/src/storage/tests/PrivateStorage.test.ts` | Create | Permissões, sessões, planos, cópias e arquivos ilegíveis | AV-08 |
| `apps/backoffice-cli/src/terminal/tests/Terminal.test.ts` | Create | Senha sem eco, cancelamento, texto como dado e JSON | AV-08 |
| `apps/backoffice-cli/jest.integration.config.ts` | Create | Configuração dos testes de integração, um arquivo por vez | AV-09 |
| `apps/backoffice-cli/src/tests/fixtures/ServerFixture.ts` | Create | Server real em outro processo, com as regras de staging ou de produção | AV-09 |
| `apps/backoffice-cli/src/tests/fixtures/HomeDirectoryFixture.ts` | Create | Pasta pessoal temporária e leitura do que foi salvo | AV-09 |
| `apps/backoffice-cli/src/tests/fixtures/PromptFixture.ts` | Create | Respostas digitadas no terminal | AV-09 |
| `apps/backoffice-cli/src/tests/fixtures/CommanderFixture.ts` | Create | Linhas de comando e desfazer das trocas | AV-09 |
| `apps/backoffice-cli/src/tests/fixtures/SeedAccountsFixture.ts` | Create | Contas públicas do seed, lidas do arquivo do Server | AV-09 |
| `apps/backoffice-cli/src/tests/fixtures/index.ts` | Create | Exportações das fixtures | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/auth/LoginCommand.test.ts` | Create | `LoginCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/auth/LogoutCommand.test.ts` | Create | `LogoutCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/space/ListStarsCommand.test.ts` | Create | `ListStarsCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/space/RenameStarCommand.test.ts` | Create | `RenameStarCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ApplyPlanCommand.test.ts` | Create | `ApplyPlanCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ListPlansCommand.test.ts` | Create | `ListPlansCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ShowPlanCommand.test.ts` | Create | `ShowPlanCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/ListCopiesCommand.test.ts` | Create | `ListCopiesCommand` com o Server e o banco reais | AV-09 |
| `apps/backoffice-cli/src/tests/commander/commands/backoffice/RestoreCopyCommand.test.ts` | Create | `RestoreCopyCommand` com o Server e o banco reais | AV-09 |

### apps/backoffice-cli — apoio

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `apps/backoffice-cli/src/constants/environments.ts` | Create | `ENVIRONMENTS`, com os endereços | AV-08 |
| `apps/backoffice-cli/src/constants/exit-codes.ts` | Create | `EXIT_CODES` | AV-08 |
| `apps/backoffice-cli/src/constants/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/errors/CliError.ts` | Create | `CliError extends AppError`, com `code` e `exitCode` | AV-08 |
| `apps/backoffice-cli/src/errors/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/rest/axios/AxiosRestClient.ts` | Create | Implementa `RestClient`; limite de tempo e sem redirecionamento | AV-08 |
| `apps/backoffice-cli/src/rest/axios/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/rest/services/BackofficeService.ts` | Create | Implementa `BackofficeService` do Core | AV-08 |
| `apps/backoffice-cli/src/rest/services/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/storage/PrivateFile.ts` | Create | Leitura e escrita atômica, com acesso só do usuário | AV-08 |
| `apps/backoffice-cli/src/storage/SessionsStorage.ts` | Create | Sessões por ambiente | AV-08 |
| `apps/backoffice-cli/src/storage/PlansStorage.ts` | Create | Planos | AV-08 |
| `apps/backoffice-cli/src/storage/CopiesStorage.ts` | Create | Cópias | AV-08 |
| `apps/backoffice-cli/src/storage/schemas.ts` | Create | Schemas dos três arquivos | AV-08 |
| `apps/backoffice-cli/src/storage/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/terminal/NodePrompt.ts` | Create | Implementa `Prompt`, com senha sem eco | MV-01, MV-02 |
| `apps/backoffice-cli/src/terminal/Output.ts` | Create | Texto, JSON e troca de caracteres de controle | AV-08 |
| `apps/backoffice-cli/src/terminal/index.ts` | Create | Barrel | AV-07 |
| `apps/backoffice-cli/src/types/index.ts` | Create | `StoredSession`, `StoredPlan`, `StoredCopy`, `Prompt` | AV-07 |

### raiz — scripts, gates e CI

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `package.json` | Modify | `install:backoffice-cli`; `check:architecture` inclui `apps/backoffice-cli/src` | AV-06, AV-07 |
| `pnpm-lock.yaml` | Generate | Fonte: os `package.json`. Comando: `pnpm install` | AV-07 |
| `.dependency-cruiser.cjs` | Modify | A ferramenta não importa outros apps, Supabase nem Drizzle; Core e os demais apps não a importam | AV-07 |
| `knip.json` | Modify | Entrada e projeto do app | AV-07 |
| `coverage-baseline.json` | Modify | `@stardust/backoffice-cli`, com o resultado medido na entrega | AV-07 |
| `scripts/install-backoffice-cli.mjs` | Create | Compila, empacota e instala; `--pack-only <pasta>` | AV-06 |
| `scripts/tests/install-backoffice-cli.test.mjs` | Create | Argumentos, comandos e limpeza | AV-06 |
| `scripts/check-changed.mjs` | Modify | Workspace `apps/backoffice-cli` | AV-06 |
| `scripts/tests/check-changed.test.mjs` | Modify | Lista esperada com o novo app | AV-06 |
| `scripts/check-complexity.mjs` | Modify | Escopo `apps/backoffice-cli` | AV-06 |
| `scripts/tests/check-complexity.test.mjs` | Modify | Caso do novo escopo | AV-06 |
| `scripts/check-test-integrity.mjs` | Modify | Exige e aceita os testes da ferramenta (DT-16) | AV-06 |
| `scripts/tests/check-test-integrity.test.mjs` | Modify | Casos aceitos e recusados | AV-06 |
| `scripts/run-hermes-pr-review.mjs` | Modify | Aguarda `backoffice-cli-ci.yaml` | AV-06 |
| `scripts/tests/run-hermes-pr-review.test.mjs` | Modify | Lista e contagens com o novo workflow | AV-06 |
| `.github/workflows/backoffice-cli-ci.yaml` | Create | Checks do app | CI do PR |

### raiz — documentação

| Path | Change | Contract | Tests |
| --- | --- | --- | --- |
| `README.md` | Modify | Apps e estrutura | Leitura |
| `documentation/prds/admin/stardust-backoffice-prd.md` | Modify | Sessão, ambiente local e link da estrela (já feito nesta branch) | Leitura |
| `documentation/architecture.md` | Modify | App, fluxo de aplicação, estrutura comandos como handlers e a segunda consulta pública por hash | Leitura |
| `documentation/infrastructure.md` | Modify | `STARDUST_ENVIRONMENT`, staging, workflow, `axios` e `commander` | Leitura |
| `documentation/modules.md` | Modify | Módulo `backoffice` e sessão em `auth` | Leitura |
| `documentation/tooling.md` | Modify | Scripts do app, instalação, arquitetura, cobertura e local de teste dos comandos | Leitura |
| `documentation/sdd.md` | Modify | Local de teste dos comandos da ferramenta | Leitura |
| `documentation/rules/rules.md` | Modify | `Command` e o seu contexto na entrada das regras de testes de handlers | Leitura |
| `documentation/rules/handlers-testing-rules.md` | Modify | `Command` e `Terminal` na lista de handlers, com o local dos testes | Leitura |
| `documentation/rules/database-rules.md` | Modify | Consulta pública por hash também na sessão do Backoffice | Leitura |
| `documentation/github-flow.md` | Modify | Workflow novo | Leitura |

## Detalhamento técnico por camada afetada

### Core — global

```ts
type TerminalEnvironment = 'staging' | 'production' | 'local'

interface Terminal<Input = void> {
  getInput(): Input
  getEnvironment(): TerminalEnvironment
  ask(question: string): Promise<string>
  askSecret(question: string): Promise<string>
  printNotice(text: string): void
  printResult(text: string, value: Record<string, unknown>): void
}

interface Command<Input = void> {
  handle(terminal: Terminal<Input>): Promise<void>
}
```

Cada método existe porque algum comando precisa dele:

| Método | Usado por |
| --- | --- |
| `getInput` | `stars rename`, `plans show`, `plans apply`, `copies restore` |
| `getEnvironment` | todos |
| `ask` | `login`, para o e-mail |
| `askSecret` | `login` e `plans apply`, para a senha, sem eco |
| `printNotice` | `plans apply`, para o resumo antes da senha; `login`, se não encerrar a sessão anterior |
| `printResult` | todos, uma única vez, no fim: o texto ou, com `--json`, o valor |

- `ask` e `askSecret` interrompem o comando com `TERMINAL_REQUIRED` quando não há terminal, e com `CANCELLED`
  quando o usuário cancela ou responde vazio. Por isso `plans apply` pede a senha antes de salvar a cópia.
- Perguntas e avisos vão para a saída de erros. O resultado vai para a saída padrão.
- O contexto não informa se a saída é JSON, não confirma com sim ou não, não encerra o processo, não mostra
  erros e não executa comandos do sistema. Erros e código de saída são de `CommanderApp`.

### Core — auth

```ts
type BackofficeSessionDto = {
  id?: string
  codeHash: string
  accountId: string
  createdAt: Date
  expiresAt: Date
  revokedAt?: Date
}

class BackofficeSession extends Entity<Props> {
  static readonly DURATION_IN_DAYS = 7
  static create(dto: BackofficeSessionDto): BackofficeSession
  static open(codeHash: Text, accountId: Id, createdAt: Date): BackofficeSession
  isActiveAt(moment: Date): Logical
  get codeHash(): Text
  get accountId(): Id
  get createdAt(): Date
  get expiresAt(): Date
  get revokedAt(): Date | undefined
  get dto(): BackofficeSessionDto
}

interface BackofficeSessionsRepository {
  findByHash(codeHash: Text): Promise<BackofficeSession | null>
  add(session: BackofficeSession): Promise<void>
  revoke(sessionId: Id, revokedAt: Date): Promise<void>
}

interface AccountCredentialsProvider {
  verify(email: Email, password: Password): Promise<Id | null>
}
```

`verify` devolve o ID da conta, ou `null` quando e-mail ou senha não conferem. Uma falha do serviço de
autenticação lança `AppError`, para não ser confundida com senha incorreta.

| Caso de uso | Dependências | Entrada → saída | Erros |
| --- | --- | --- | --- |
| `VerifyAccountCredentialsUseCase` | `AccountCredentialsProvider` | `{ email, password }` → `{ accountId }` | `InvalidCredentialsError` |
| `OpenBackofficeSessionUseCase` | `BackofficeSessionsRepository`, `ApiKeySecretProvider` | `{ accountId }` → `{ code, accountId, expiresAt: string }` | nenhum |
| `AuthenticateBackofficeSessionUseCase` | `BackofficeSessionsRepository`, `ApiKeySecretProvider` | `{ code }` → `{ sessionId, accountId }` | `BackofficeSessionInvalidError` |
| `CloseBackofficeSessionUseCase` | `BackofficeSessionsRepository` | `{ sessionId }` → `void` | nenhum |
| `VerifyAdminPasswordUseCase` | `AccountCredentialsProvider` | `{ accountId, email, password }` → `void` | `AdminPasswordDeniedError` |

- `BackofficeSessionInvalidError` estende `AuthError` (401) e cobre sessão ausente, expirada e revogada.
- `BackofficeAccessDeniedError` e `AdminPasswordDeniedError` estendem `ForbiddenError` (403). O primeiro é
  lançado só pela borda do Server, que é dona da lista de administradores.
- `VerifyAdminPasswordUseCase` recusa do mesmo modo a senha errada e a senha de outra conta.

### Core — space

```ts
type StarLabelDto = { name: string; slug: string }
type StarRenameDto = { starId: string; current: StarLabelDto; next: StarLabelDto }
type GalaxyTreeDto = {
  id: string
  name: string
  slug: string
  position: number
  status: 'published' | 'announced' | 'unpublished'
  planets: {
    id: string
    name: string
    position: number
    stars: { id: string; number: number; name: string; slug: string; isAvailable: boolean }[]
  }[]
}

class StarLabel {
  static create(dto: StarLabelDto): StarLabel
  static fromName(name: Name): StarLabel
  isEqualTo(label: StarLabel): Logical
  get name(): Name
  get slug(): Text
  get dto(): StarLabelDto
}

class StarRename {
  static create(dto: StarRenameDto): StarRename
  static toName(starId: Id, current: StarLabel, name: Name): StarRename
  static toPrevious(starId: Id, current: StarLabel, previous: StarLabel): StarRename
  get starId(): Id
  get current(): StarLabel
  get next(): StarLabel
  get dto(): StarRenameDto
}

interface StarRenamesRepository {
  lock(): Promise<void>
  findCurrentLabel(starId: Id): Promise<StarLabel | null>
  isSlugInUse(slug: Text, exceptStarId: Id): Promise<Logical>
  replaceLabel(rename: StarRename): Promise<Logical>
}
```

`ListGalaxyTreeUseCase` recebe `GalaxiesRepository` e `PlanetsRepository`, não tem entrada e devolve
`GalaxyTreeDto[]`, em ordem de posição e número.

- `fromName` calcula o link com `name.slug` e lança `ValidationError` quando ele fica vazio.
- `toName` recusa o mesmo nome. `toPrevious` recusa só quando nome e link já são os anteriores. Os dois
  lançam `StarNameUnchangedError`.
- `lock` vale até o fim da transação. `replaceLabel` devolve falso quando a condição não encontra a linha.
- `StarNameUnchangedError`, `StarLinkInUseError` e `StarChangedError` estendem `ConflictError` (409).
- `EditStarNameUseCase`, `StarsRepository` e a deduplicação de `Star.name` não mudam.

### Core — backoffice

```ts
type StarRenameOperationDto = StarRenameDto & {
  type: 'star-rename'
  restoredPlanId?: string
}
type AppliedPlanDto = {
  id: string
  accountId: string
  operation: StarRenameOperationDto
  appliedAt: Date
}

class AppliedPlan extends Entity<Props> {
  static create(dto: AppliedPlanDto): AppliedPlan
  get accountId(): Id
  get operation(): StarRenameOperationDto
  get previousLabel(): StarLabel
  get appliedAt(): Date
  get dto(): AppliedPlanDto
}

interface AppliedPlansRepository {
  findById(planId: Id): Promise<AppliedPlan | null>
  add(plan: AppliedPlan): Promise<Logical>
}
```

`add` devolve falso quando o ID já existe, sem lançar erro.

O contrato do service consumido pela ferramenta também fica no módulo:

```ts
type OpenedSessionDto = { code: string; accountId: string; expiresAt: string }
type StarRenamePreviewDto = { operation: StarRenameOperationDto; isPasswordRequired: boolean }
type PlanApplicationDto = { id: string; operation: StarRenameOperationDto; appliedAt: string }
type PlanStatusDto = { isApplied: boolean; appliedAt: string | null }
type PlanCredentials = { email: Email; password: Password }

interface BackofficeService {
  openSession(email: Email, password: Password): Promise<RestResponse<OpenedSessionDto>>
  closeSession(): Promise<RestResponse>
  fetchGalaxyTree(): Promise<RestResponse<GalaxyTreeDto[]>>
  previewStarRename(starId: Id, name: Name): Promise<RestResponse<StarRenamePreviewDto>>
  previewStarRestore(starId: Id, restoredPlanId: Id): Promise<RestResponse<StarRenamePreviewDto>>
  applyPlan(
    planId: Id,
    operation: StarRenameOperationDto,
    credentials?: PlanCredentials,
  ): Promise<RestResponse<PlanApplicationDto>>
  fetchPlan(planId: Id): Promise<RestResponse<PlanStatusDto>>
}
```

| Caso de uso | Dependências | Entrada → saída | Erros |
| --- | --- | --- | --- |
| `PreviewStarRenameUseCase` | `StarRenamesRepository`, `AppliedPlansRepository` | `{ starId, name }` ou `{ starId, restoredPlanId }` → `StarRenameOperationDto` | `StarNotFoundError`, `AppliedPlanNotFoundError`, `StarNameUnchangedError`, `StarLinkInUseError`, `ValidationError` |
| `ApplyStarRenameUseCase` | `StarRenamesRepository`, `AppliedPlansRepository` | `{ planId, accountId, operation }` → `AppliedPlanDto` | os de preparação, `PlanAlreadyAppliedError`, `StarChangedError`, `PlanMismatchError` |
| `GetAppliedPlanUseCase` | `AppliedPlansRepository` | `{ planId }` → `{ isApplied: boolean; appliedAt: string \| null }` | nenhum |

`ApplyStarRenameUseCase` segue esta ordem, e qualquer erro interrompe a transação:

1. `lock()`;
2. `add(plan)`; falso → `PlanAlreadyAppliedError`;
3. `findCurrentLabel`; ausente → `StarNotFoundError`; diferente de `operation.current` → `StarChangedError`;
4. recalcular o destino pelo nome ou pelo plano de origem, que precisa ser da mesma estrela; diferente de
   `operation.next` → `PlanMismatchError`;
5. `isSlugInUse`; verdadeiro → `StarLinkInUseError`;
6. `replaceLabel`; falso → `StarChangedError`.

`PlanAlreadyAppliedError` e `PlanMismatchError` estendem `ConflictError`. `AppliedPlanNotFoundError`
estende `NotFoundError`. Um `restoredPlanId` de outra estrela é tratado como não encontrado.

### Validation — backoffice

| Schema | Forma |
| --- | --- |
| `openBackofficeSessionSchema` | `{ email: emailSchema, password: passwordSchema }` |
| `previewStarRenameSchema` | união estrita de `{ starId: idSchema, name }` e `{ starId: idSchema, restoredPlanId: idSchema }`; `name` remove espaços das pontas antes de `nameSchema` (3 a 100 caracteres) |
| `applyPlanSchema` | `{ operation: { type: 'star-rename', starId, current, next, restoredPlanId? }, credentials?: { email, password } }`; `current` e `next` têm nome e link não vazios |

As mensagens nunca incluem o valor recebido. `ValidationMiddleware` registra só campos e mensagens.

### Server — banco

| Tabela | Colunas | Restrições e índices |
| --- | --- | --- |
| `backoffice_sessions` | `id uuid`, `code_hash text`, `user_id varchar`, `created_at timestamptz`, `expires_at timestamptz`, `revoked_at timestamptz null` | PK `id`; única em `code_hash`; FK `user_id` → `users` com `ON DELETE CASCADE`; índice em `user_id` |
| `backoffice_applied_plans` | `id uuid`, `account_id varchar`, `operation jsonb`, `applied_at timestamptz default now()` | PK `id`, que garante o uso único; sem FK (DT-10) |

- Uma migration, só com criação. Não há backfill nem mudança em tabela existente.
- A migration 0002 já retira de `anon` e `authenticated` os privilégios padrão das tabelas novas.
- A migration roda no pipeline do Server antes do deploy. O código anterior ignora as duas tabelas, então
  voltar a versão do Server não exige desfazer a migration.
- `DrizzleBackofficeSessionsRepository.findByHash` é a única operação com acesso público, pois roda antes de a
  conta ser conhecida, como na chave de API. `add`, `revoke`, `DrizzleAppliedPlansRepository` e
  `DrizzleStarRenamesRepository` exigem acesso `god`. `architecture.md` e `database-rules.md` passam a citar a
  segunda exceção.
- `replaceLabel` executa um único `UPDATE` de nome e link, com `RETURNING id`. O `WHERE` exige o ID, o nome e o
  link atuais do plano, e `NOT EXISTS` de outra estrela com o link novo.
- `DrizzleStarLabelMapper` converte a projeção de nome e link em `StarLabel`, e o rótulo em colunas.

### Server — rotas

| Rota | Entrada | Sucesso | Recusas |
| --- | --- | --- | --- |
| `POST /backoffice/sessions` | `openBackofficeSessionSchema` | 201 `{ code, accountId, expiresAt }` | 400, 401, 403, 429 |
| `DELETE /backoffice/sessions/current` | sessão | 204 | 401, 403 |
| `GET /backoffice/galaxies` | sessão | 200 `GalaxyTreeDto[]` | 401, 403 |
| `POST /backoffice/star-renames/preview` | sessão e `previewStarRenameSchema` | 200 `{ operation, isPasswordRequired }` | 400, 401, 403, 404, 409 |
| `POST /backoffice/plans/:planId/apply` | sessão e `applyPlanSchema` | 200 `{ id, operation, appliedAt }` | 400, 401, 403, 404, 409, 429 |
| `GET /backoffice/plans/:planId` | sessão | 200 `{ isApplied, appliedAt }` | 400, 401, 403 |

- `BackofficeMiddleware.verifyCredentials(context, next)`: só no login, depois da validação. Confere a senha com
  `VerifyAccountCredentialsUseCase`, confere a conta em `ENV.godAccountIds` e define `account` e
  `databaseAccess` `{ kind: 'god', accountId }`. O repository de sessões é composto depois disso.
- `BackofficeMiddleware.verifySession(context, next)`: lê `X-Backoffice-Session`, autentica com o repository em
  acesso público, confere a conta em `ENV.godAccountIds`, define `account` e `databaseAccess` `god`, guarda o
  ID da sessão no contexto e aplica `rateLimiter.limitByAccount`, como a chave de API.
- Nos dois, conta fora da lista recebe `BackofficeAccessDeniedError`. No login, isso só ocorre depois de a senha
  estar correta.
- `BackofficeMiddleware.verifyPlanPassword(context, next)`: roda depois da validação e antes da transação.
  Quando `ENV.environment` é `production`, exige `credentials` e chama `VerifyAdminPasswordUseCase`. Sem
  `credentials`, lança `AdminPasswordDeniedError`. Sob regras de staging, ignora `credentials`.
- A conta vem sempre da sessão. O corpo não escolhe quem aplica.
- O router abre a transação e compõe os dois repositories com ela, como `FeedbackRouter`.
- `RateLimitMiddleware.getPolicy` usa `SENSITIVE_POLICY` em `POST /backoffice/sessions` e em
  `POST /backoffice/plans/:planId/apply`.
- `SupabaseAccountCredentialsProvider` recebe o `SupabaseClient` do pedido.
- `ENV.environment` nasce de `STARDUST_ENVIRONMENT`.

### Ferramenta — uso

| Comando | Efeito |
| --- | --- |
| `stardust login` | Pede e-mail e senha, salva a sessão e, se havia outra no ambiente, tenta encerrá-la no Server |
| `stardust logout` | Encerra no Server e apaga a sessão local. Sessão já inválida também é apagada |
| `stardust stars list` | Lista galáxias, planetas e estrelas |
| `stardust stars rename <id> "<nome>"` | Prepara e salva um plano |
| `stardust plans list` | Lista os planos do ambiente, do mais novo para o mais antigo |
| `stardust plans show <plano>` | Mostra um plano |
| `stardust plans apply <plano>` | Aplica um plano |
| `stardust copies list` | Lista as cópias do ambiente |
| `stardust copies restore <cópia>` | Prepara um plano que devolve o estado da cópia |

Todo comando aceita `--env staging|production|local` e `--json`. `plans` e `copies` não precisam de rede
para listar ou mostrar.

| Código de saída | Significado |
| --- | --- |
| 0 | Concluído |
| 1 | Recusado ou falhou, sem alteração |
| 2 | Comando ou opção inválida |
| 3 | Resultado da aplicação não confirmado |
| 4 | É preciso entrar de novo |

### Ferramenta — handlers

| Handler | Entrada | Dependências |
| --- | --- | --- |
| `LoginCommand` | nenhuma | `BackofficeService`, `SessionsStorage` |
| `LogoutCommand` | nenhuma | `BackofficeService`, `SessionsStorage` |
| `ListStarsCommand` | nenhuma | `BackofficeService` |
| `RenameStarCommand` | `{ starId: string; name: string }` | `BackofficeService`, `PlansStorage` |
| `ListPlansCommand` | nenhuma | `PlansStorage` |
| `ShowPlanCommand` | `{ planId: string }` | `PlansStorage` |
| `ApplyPlanCommand` | `{ planId: string }` | `BackofficeService`, `SessionsStorage`, `PlansStorage`, `CopiesStorage` |
| `ListCopiesCommand` | nenhuma | `CopiesStorage` |
| `RestoreCopyCommand` | `{ copyId: string }` | `BackofficeService`, `PlansStorage`, `CopiesStorage` |

- Todos são classes que implementam `Command` e recebem as dependências pelo construtor, como os controllers.
- Um `CommandGroup` cria cada comando e chama `handle` com um `CommanderTerminal`.

### Ferramenta — grupos de comandos

```ts
type CommandGroupDependencies = {
  homeDirectory: string
  prompt: Prompt
  streams: { out: Writable; error: Writable }
  baseUrls: Record<TerminalEnvironment, string>
  timeoutInMilliseconds: number
}

abstract class CommandGroup {
  constructor(protected readonly dependencies: CommandGroupDependencies)
  abstract registerCommands(program: CommanderProgram): void
  protected createTerminal<Input>(options: CommandOptions, input: Input): Terminal<Input>
  protected createService(environment: TerminalEnvironment): Promise<BackofficeService>
  protected createSessionService(environment: TerminalEnvironment): Promise<BackofficeService>
}

class CommanderApp {
  constructor(dependencies: CommandGroupDependencies)
  run(args: string[]): Promise<number>
}
```

| Grupo | Comandos |
| --- | --- |
| `SessionCommandGroup` | `login`, `logout` |
| `StarsCommandGroup` | `stars list`, `stars rename` |
| `PlansCommandGroup` | `plans list`, `plans show`, `plans apply` |
| `CopiesCommandGroup` | `copies list`, `copies restore` |

- `CommanderProgram` é o tipo `Command` da biblioteca, importado com outro nome para não se confundir com o
  `Command` do Core. `CommandOptions` é `{ env: TerminalEnvironment; json: boolean }`.
- `createService` lê a sessão do ambiente. Sem ela, ou com a validade vencida, falha com `LOGIN_REQUIRED`, sem
  rede. Só os comandos que falam com o Server o usam.
- `createSessionService` serve a `login` e `logout`: leva a sessão salva, se houver, e não a exige.
- `LogoutCommand` encerra a sessão no Server e depois apaga o arquivo. Com a sessão vencida, apaga o arquivo sem
  chamar o Server. Sem sessão salva, falha com `LOGIN_REQUIRED`, sem rede.
- `LoginCommand` salva a nova sessão e depois tenta encerrar a anterior com o mesmo service.
- `CommanderApp` registra os quatro grupos, valida `--env` e `--json`, mostra os erros com `Output` e devolve o
  código de saída. `main.ts` só cria as dependências reais e define `process.exitCode`.
- Só `cli/commander` importa a biblioteca `commander`.

### Ferramenta — peças

```ts
type StoredSession = { code: string; email: string; accountId: string; expiresAt: string }
type StoredPlan = {
  id: string
  environment: TerminalEnvironment
  operation: StarRenameOperationDto
  isPasswordRequired: boolean
  status: 'pending' | 'applied' | 'unknown'
  createdAt: string
  appliedAt?: string
}
type StoredCopy = {
  id: string
  environment: TerminalEnvironment
  starId: string
  label: StarLabelDto
  status: 'unconfirmed' | 'saved'
  createdAt: string
}

const AxiosRestClient: (options?: { timeoutInMilliseconds?: number }) => RestClient
const BackofficeService: (restClient: RestClient) => IBackofficeService

class PrivateFile {
  static read<Value>(path: string, schema: ZodSchema<Value>): Promise<Value | null>
  static write(path: string, value: unknown): Promise<void>
  static remove(path: string): Promise<void>
  static list(directory: string): Promise<string[]>
}

class SessionsStorage {
  constructor(homeDirectory: string)
  find(environment: TerminalEnvironment): Promise<StoredSession | null>
  save(environment: TerminalEnvironment, session: StoredSession): Promise<void>
  remove(environment: TerminalEnvironment): Promise<void>
}

class PlansStorage {
  constructor(homeDirectory: string)
  find(planId: string): Promise<StoredPlan | null>
  list(environment: TerminalEnvironment): Promise<StoredPlan[]>
  save(plan: StoredPlan): Promise<string>
}

class CopiesStorage {
  constructor(homeDirectory: string)
  find(copyId: string): Promise<StoredCopy | null>
  list(environment: TerminalEnvironment): Promise<StoredCopy[]>
  save(copy: StoredCopy): Promise<string>
  remove(copy: StoredCopy): Promise<void>
}

interface Prompt {
  readonly isInteractive: boolean
  ask(question: string): Promise<string | null>
  askSecret(question: string): Promise<string | null>
}

class Output {
  constructor(streams: { out: Writable; error: Writable }, isJson: boolean)
  printResult(text: string, value: Record<string, unknown>): void
  printNotice(text: string): void
  printFailure(error: CliError, environment?: TerminalEnvironment): void
}
```

- Endereços fixos em `constants/environments.ts`: staging `https://server-staging.stardust-app.com.br`,
  produção `https://api.stardust-app.com.br` e local `http://localhost:3334`. Só os testes injetam outros.
- `AxiosRestClient` implementa `RestClient` com `axios`, com um prazo de 30 segundos para o pedido inteiro,
  `maxRedirects: 0` e `proxy: false`, para o código não seguir a outro endereço. Respostas 4xx e 5xx viram `RestResponse` com a mensagem do Server,
  inclusive a de validação. Falha de rede e limite de tempo lançam `CliError` com `UNREACHABLE`. `getFile` e
  `postFormData` lançam `MethodNotImplementedError`, porque nenhum comando os usa.
- `CommandGroup` cria o cliente, define o endereço com `setBaseUrl` e a sessão com
  `setHeader('X-Backoffice-Session', código)`, e o entrega ao service.
- Na aplicação, 4xx é recusa definitiva. `UNREACHABLE` e 5xx levam à consulta do plano.
- E-mail, senha, nome e IDs viram objetos do Core antes do pedido. Um valor inválido é recusado sem rede.
- Caminhos: `~/.config/stardust/sessions.json`, `~/.local/share/stardust/<ambiente>/plans/<id>.json` e
  `~/.local/share/stardust/<ambiente>/copies/<id>.json`.
- `PrivateFile.write` cria pastas com `0700` e grava em arquivo temporário `0600`, renomeado no fim. Um
  arquivo ilegível ou fora do schema é informado, e não sobrescrito. IDs de plano e cópia precisam ser
  UUIDs, o que impede sair da pasta.
- `find` de planos e cópias procura nos três ambientes, para informar quando o ambiente não corresponde.
- `Output` troca caracteres de controle por uma forma visível em todo texto que vem do Server ou de
  arquivos. O texto do conteúdo aparece entre aspas.
- `CliError` estende `AppError` e acrescenta `code` e `exitCode`. `CliError.fromResponse(response, environment)`
  converte 401 em `LOGIN_REQUIRED`, com o comando de login, e as demais recusas em `REFUSED`.
- Os códigos de `CliError` são `USAGE`, `LOGIN_REQUIRED`, `TERMINAL_REQUIRED`, `CANCELLED`, `REFUSED`, `UNREACHABLE`, `LOCAL_FILE` e `UNCONFIRMED`.
- A ferramenta importa Core e Validation. Não importa outros apps, banco nem Supabase.

### Instalação e gates

- `pnpm run install:backoffice-cli` compila o pacote, gera o `.tgz` em uma pasta temporária, instala com
  `npm install --global` e remove a pasta. `--pack-only <pasta>` gera o pacote sem instalar. O script não
  usa `sudo`; sem permissão na pasta global do npm, informa a falha.
- O `package.json` da ferramenta declara Core, Validation, `axios`, `commander` e `zod` como dependências de
  desenvolvimento, porque o arquivo final embute o que usa. `files` contém só `build`.
- O novo workflow repete os checks de `backoffice-app-ci.yaml`: arquitetura, lint, complexidade, tipos,
  testes com cobertura mínima e build. Ele também gera o pacote e executa `stardust --version` fora do
  repositório.
- `coverage-baseline.json` recebe o resultado medido na entrega.

## Runtime Flow

O login e a leitura são pedidos simples. A aplicação junta ferramenta, Server, Supabase e banco:

```mermaid
sequenceDiagram
  actor A as Administrador
  participant C as stardust
  participant S as Server
  participant U as Supabase Auth
  participant D as Banco
  A->>C: plans apply <plano> --env production
  C->>C: confere ambiente e estado do plano
  C-->>A: resumo e pedido de senha
  A->>C: senha
  C->>C: salva a cópia (falha: para aqui)
  C->>S: aplicar (sessão, operação, e-mail e senha)
  S->>D: sessão ativa?
  S->>S: conta na lista de administradores?
  S->>U: confere a senha e encerra só esse acesso
  S->>D: início da transação e trava
  S->>D: registra o plano
  S->>D: confere rótulo e link
  S->>D: UPDATE condicionado
  alt tudo confere
    S->>D: confirma
    S-->>C: 200
    C-->>A: resultado e caminho da cópia
  else recusa
    S->>D: desfaz tudo
    S-->>C: 4xx com o motivo
    C->>C: descarta a cópia
    C-->>A: nada foi alterado
  end
```

- **Login:** a ferramenta exige terminal, envia e-mail e senha, recebe o código e salva a sessão. O Server
  confere a senha, encerra o acesso do Supabase, confere a lista e só então cria a sessão.
- **Preparação:** o Server lê e calcula, sem gravar. A ferramenta salva o plano com um UUID novo.
- **Staging:** o fluxo é o mesmo, sem senha e sem consulta ao Supabase. Se o Server responder que a senha é
  exigida e o plano não a previa, nada muda, e a ferramenta pede um novo plano.
- **Sem resposta:** a ferramenta consulta `GET /backoffice/plans/:planId`. Aplicado: marca plano e cópia, e
  informa sucesso. Nos outros casos: marca o plano como `unknown`, mantém a cópia e sai com código 3.
- **Falha local depois do sucesso:** se a ferramenta não conseguir atualizar o arquivo do plano, informa que
  a alteração foi feita e onde está a cópia. Uma nova tentativa recebe 409, sem alterar nada.
- **Concorrência:** a trava ordena as aplicações. A chave primária impede o segundo uso do plano. O
  `UPDATE` condicionado protege contra alterações de nome e link feitas por outras rotas.
- **Restauração:** `copies restore` envia o ID da cópia, que é o do plano de origem. O Server calcula o
  destino pelo registro. O plano criado segue o mesmo caminho de aplicação e gera a própria cópia.
- **Cache:** nenhuma rota nova usa cache. A Web lê nome e link pelas rotas atuais. O link antigo da lição
  deixa de funcionar, como já ocorre na troca feita pelo Studio.

# Verification Contract

## Shared setup

- **Core e ferramenta (Jest):** sem serviços externos. Nos casos de uso, valores e datas fixos, por causa
  do gate de mutação. Nos handlers da ferramenta, contexto e dependências simulados. Nas demais peças da ferramenta, um teste
  por pasta, com pasta temporária real, service simulado no programa e servidor local no service. Cada teste
  remove a própria pasta.
- **Server:** Docker local e `pnpm --filter @stardust/server run db:test`. Usa `HonoFixture`,
  `SupabaseFixture`, `AuthFixture`, `SpaceFixture` e a nova `BackofficeFixture`, que abre sessões, muda a
  validade, lê registros e remove só as linhas criadas pelo teste. `ENV.godAccountIds` e `ENV.environment`
  são ajustados e devolvidos ao valor anterior em cada teste.
- **Manual:**
  - `.env.local` da raiz, `db:test` e `db:seed` no Supabase local;
  - Server em `http://localhost:3334`, Web em `http://localhost:3000` e Studio pelo fluxo de
    `documentation/playwright.md`, em terminais separados;
  - conta administradora de `apps/server/src/database/seeders/data/seed-accounts.json`, com o seu ID em
    `GOD_ACCOUNT_IDS`; a senha é lida do arquivo em tempo de execução e não é escrita em comando ou registro;
  - `HOME` apontando para uma pasta temporária, e o pacote instalado com um prefixo do npm também
    temporário, para não tocar na instalação do usuário;
  - terminal real ou pseudoterminal (`python3 -m pty` ou `script`) para digitar a senha.
- **Limpeza:** restaurar o nome da estrela pelo próprio fluxo, apagar as pastas temporárias e encerrar só
  os processos iniciados para a verificação.
- **Limites:** nenhum passo toca staging ou produção.

## Automated

### AV-01 — Regras de domínio

**Criteria:** CA-01, CA-07, CA-17, CA-27, CA-28
**Target / boundary:** `packages/core/src/auth/domain/entities/tests/BackofficeSession.test.ts`,
`packages/core/src/space/domain/structures/tests/StarLabel.test.ts`, `StarRename.test.ts` e
`packages/core/src/backoffice/domain/entities/tests/AppliedPlan.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/auth/domain/entities/tests/BackofficeSession.test.ts src/space/domain/structures/tests/StarLabel.test.ts src/space/domain/structures/tests/StarRename.test.ts src/backoffice/domain/entities/tests/AppliedPlan.test.ts`
**Approval condition:**
- os quatro arquivos passam;
- a sessão é testada um milissegundo antes, no instante e depois da validade, e revogada;
- há casos de nome igual, link vazio, link que não deriva do nome e retorno com o mesmo nome e outro link.

### AV-02 — Casos de uso e mutação

**Criteria:** CA-01, CA-02, CA-07, CA-10, CA-15, CA-17, CA-21, CA-22, CA-23, CA-24, CA-27, CA-28
**Target / boundary:** cinco testes novos em `packages/core/src/auth/use-cases/tests/`, um em
`packages/core/src/space/use-cases/tests/` e três em `packages/core/src/backoffice/use-cases/tests/`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/auth/use-cases/tests/VerifyAccountCredentialsUseCase.test.ts src/auth/use-cases/tests/OpenBackofficeSessionUseCase.test.ts src/auth/use-cases/tests/AuthenticateBackofficeSessionUseCase.test.ts src/auth/use-cases/tests/CloseBackofficeSessionUseCase.test.ts src/auth/use-cases/tests/VerifyAdminPasswordUseCase.test.ts src/space/use-cases/tests/ListGalaxyTreeUseCase.test.ts src/backoffice/use-cases/tests`; depois `pnpm --filter @stardust/core run test:mutation --files src/auth/use-cases/VerifyAccountCredentialsUseCase.ts src/auth/use-cases/OpenBackofficeSessionUseCase.ts src/auth/use-cases/AuthenticateBackofficeSessionUseCase.ts src/auth/use-cases/CloseBackofficeSessionUseCase.ts src/auth/use-cases/VerifyAdminPasswordUseCase.ts src/space/use-cases/ListGalaxyTreeUseCase.ts src/backoffice/use-cases/PreviewStarRenameUseCase.ts src/backoffice/use-cases/ApplyStarRenameUseCase.ts src/backoffice/use-cases/GetAppliedPlanUseCase.ts`
**Approval condition:**
- os nove arquivos passam, e cada erro das tabelas de casos de uso tem um caso;
- a ordem da aplicação é conferida: nenhuma escrita na estrela depois de uma recusa;
- cada arquivo atinge ao menos 70% no score de mutação.

### AV-03 — Controllers

**Criteria:** CA-01, CA-08, CA-15, CA-16, CA-18, CA-29
**Target / boundary:** `apps/server/src/rest/controllers/backoffice/tests/`
**Command:** `pnpm --filter @stardust/server run test:unit -- src/rest/controllers/backoffice/tests`
**Approval condition:** seis arquivos passam e conferem a entrada do caso de uso, o status e o corpo; a
conta e a sessão vêm do contexto autenticado, e não do corpo.

### AV-04 — Rotas, sessão e concorrência com banco real

**Criteria:** CA-01, CA-02, CA-04, CA-07, CA-08, CA-09, CA-10, CA-11, CA-12, CA-13, CA-15, CA-16, CA-17, CA-21, CA-22, CA-23, CA-24, CA-27, CA-28, CA-33, CA-35, CA-37
**Target / boundary:** seis arquivos em `apps/server/src/tests/hono/routes/backoffice/`,
`apps/server/src/tests/hono/routes/global/RateLimiterRoute.test.ts` e, para CA-11, `FetchStarByIdRoute.test.ts` e
`EditStarNameRoute.test.ts` em `apps/server/src/tests/hono/routes/space/stars/`
**Command:** `pnpm --filter @stardust/server run db:test`; depois `pnpm --filter @stardust/server run test:hono src/tests/hono/routes/backoffice/OpenBackofficeSessionRoute.test.ts src/tests/hono/routes/backoffice/CloseBackofficeSessionRoute.test.ts src/tests/hono/routes/backoffice/ListGalaxyTreeRoute.test.ts src/tests/hono/routes/backoffice/PreviewStarRenameRoute.test.ts src/tests/hono/routes/backoffice/ApplyPlanRoute.test.ts src/tests/hono/routes/backoffice/FetchAppliedPlanRoute.test.ts src/tests/hono/routes/global/RateLimiterRoute.test.ts src/tests/hono/routes/space/stars/FetchStarByIdRoute.test.ts src/tests/hono/routes/space/stars/EditStarNameRoute.test.ts`
**Approval condition:**
- os nove arquivos executam e passam;
- a linha da sessão contém o hash, e nunca o código;
- uma sessão da Web aberta antes continua a responder 200 depois do login e da aplicação com senha;
- sob regras de produção, os três casos sem a senha certa mantêm estrela e registro iguais, e o mesmo
  plano é aplicado em seguida com a senha certa;
- dois pedidos simultâneos do mesmo plano resultam em um 200 e um 409, com uma alteração;
- a estrela é alterada por outra conexão entre a leitura e a escrita, e o pedido recebe 409 sem registro;
- dois planos simultâneos para o mesmo link resultam em um 200 e um 409;
- a leitura e a troca de nome de uma estrela pelas rotas atuais recusam a sessão do Backoffice com 401;
- outra estrela recebe o link entre a consulta e a escrita, e o `UPDATE` não altera nada;
- o console é observado no login e na aplicação, com corpo válido e inválido, sem senha nem código.

### AV-05 — Handlers da ferramenta

**Criteria:** CA-01, CA-02, CA-03, CA-08, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-25, CA-26, CA-27, CA-28, CA-29
**Target / boundary:** os nove arquivos `*Command.test.ts` em `apps/backoffice-cli/src/cli/commands/**/tests/`,
com `Terminal`, service e arquivos locais simulados, como em `handlers-testing-rules.md`
**Command:** `pnpm --filter @stardust/backoffice-cli run test:unit -- src/cli/commands`
**Approval condition:**
- os nove arquivos passam, com sucesso e recusas de cada comando;
- `ApplyPlanCommand` salva a cópia antes de chamar o service e, se ela falhar, não o chama;
- as três respostas possíveis da consulta do plano são cobertas;
- um plano de outro ambiente e um cancelamento não chamam o service.

### AV-06 — Instalação e scripts do repositório

**Criteria:** CA-34
**Target / boundary:** `scripts/tests/install-backoffice-cli.test.mjs`, `check-changed.test.mjs`,
`check-complexity.test.mjs`, `check-test-integrity.test.mjs` e `run-hermes-pr-review.test.mjs`
**Command:** `node --test scripts/tests/install-backoffice-cli.test.mjs scripts/tests/check-changed.test.mjs scripts/tests/check-complexity.test.mjs scripts/tests/check-test-integrity.test.mjs scripts/tests/run-hermes-pr-review.test.mjs`; depois `pnpm run install:backoffice-cli --pack-only <pasta temporária>`, extração do pacote fora do repositório e `node package/build/main.js --version`
**Approval condition:** os cinco arquivos passam; o pacote contém só `package.json` e `build`; o comando
imprime a versão em uma pasta sem `node_modules`; um teste da ferramenta fora dos
locais de DT-16 continua recusado.

### AV-07 — Checagens de base

**Criteria:** CA-13
**Scope:** `packages/core`, `packages/validation`, `apps/server`, `apps/backoffice-cli` e os consumidores de
tipos `apps/web`, `apps/backoffice` e `packages/lsp`
**Checks:**
- `pnpm --filter @stardust/<workspace> run check:code` nos quatro workspaces alterados;
- `pnpm --filter @stardust/<workspace> run check:types` nos quatro e nos três consumidores;
- `git fetch origin` e `pnpm --filter @stardust/<workspace> run check:complexity` nos quatro;
- `pnpm run check:architecture`, com `apps/backoffice-cli/src`;
- `pnpm run check:test-integrity`;
- `pnpm run check:spec-implementation documentation/features/admin/stardust-backoffice-foundation/spec.md`;
- `pnpm --filter @stardust/backoffice-cli run test:coverage` e `pnpm run check:coverage @stardust/backoffice-cli`;
- cobertura das linhas alteradas de Core e Server por `pnpm run check:changed`, sobre os testes selecionados;
- build do Server e da ferramenta;
- o Server é iniciado sem `STARDUST_ENVIRONMENT`, com `staging` e com um valor desconhecido.
**Approval condition:** todas passam, sem seleção vazia; sem a variável, a preparação responde
`isPasswordRequired: true`; o valor desconhecido impede o início. Não se aplicam testes de navegador da Web
nem qualidade web, porque nenhuma rota de página muda. As suítes completas e o ratchet conjunto do Server
ficam no CI.

### AV-08 — Peças da ferramenta

**Criteria:** CA-01, CA-03, CA-05, CA-06, CA-07, CA-08, CA-14, CA-25, CA-29, CA-30, CA-31, CA-32
**Target / boundary:** as pastas `tests/` de `cli/commander`, `rest/services`, `storage` e `terminal`
**Command:** `pnpm --filter @stardust/backoffice-cli run test:unit -- src/cli/commander src/rest src/storage src/terminal`
**Approval condition:**
- os quatro arquivos passam;
- um comando sem sessão não chega a criar o service;
- o pedido é recusado como `UNREACHABLE` quando o servidor local derruba a conexão, redireciona, não responde
  ou não termina a resposta, e o proxy do ambiente não é usado;
- a sessão é salva sem a senha, e nem a senha nem o código aparecem nas saídas;
- as permissões são lidas com `stat`.

### AV-09 — Commands com Server e banco reais

**Criteria:** CA-01, CA-03, CA-05, CA-06, CA-25, CA-30
**Target / boundary:** `src/tests/commander/commands/`, pela linha de comando
**Command:** `pnpm --filter @stardust/backoffice-cli run test:integration`
**Approval condition:**
- os nove arquivos passam contra o banco preparado com `db:test` e `db:seed`;
- aplicar um plano muda a estrela no banco, um plano desatualizado não muda nada e, nas regras de produção,
  a senha é exigida e não é salva nem mostrada;
- as estrelas renomeadas voltam ao nome anterior;
- o job `Integration Tests` do workflow da ferramenta roda o mesmo comando.

## Manual

### MV-01 — Instalar, trocar o nome e restaurar com regras de staging

**Criteria:** CA-05, CA-18, CA-27, CA-34
**Tool / setup:** terminal e Playwright; Server local com `STARDUST_ENVIRONMENT=staging`
**Procedure:**
1. instalar o pacote no prefixo temporário e sair do repositório;
2. entrar com `stardust login --env local`, digitando a senha;
3. listar as estrelas e escolher `logica-de-programacao`;
4. preparar a troca e conferir na Web que nada mudou;
5. aplicar, sem pedido de senha;
6. abrir a lição pelo link novo na Web e conferir o nome;
7. restaurar a cópia, aplicar o plano criado e abrir a lição pelo link original;
8. sair.
**Approval condition:** a senha não aparece; nome e link mudam e voltam exatamente; as respostas essenciais
são `2xx`; cada resultado mostra `local` e o caminho da cópia.

### MV-02 — Aplicar com regras de produção

**Criteria:** CA-05, CA-19
**Tool / setup:** terminal; Server local sem `STARDUST_ENVIRONMENT`
**Procedure:**
1. entrar, preparar uma troca e pedir a aplicação;
2. conferir o resumo e cancelar; confirmar que o plano continua pendente;
3. aplicar de novo com a senha certa;
4. restaurar o nome, também com a senha.
**Approval condition:** o resumo aparece antes da senha; o cancelamento não altera nada; a aplicação e a
restauração terminam com sucesso.

### MV-03 — Login do Studio

**Criteria:** CA-36
**Tool / setup:** Playwright, Studio e Server locais, conta do seed por
`eval "$(node ./scripts/export-backoffice-app-e2e-env.mjs --seed)"`
**Procedure:** entrar no Studio e abrir a tela de planetas.
**Approval condition:** a tela protegida mostra os planetas, e as respostas essenciais são `2xx`.

## Visual

Não se aplica. A entrega não tem interface gráfica nem frame de referência no canvas Doop `StarDust`.

# Documentation alignment and revision history

## Alinhamento documental

- **PRD do StarDust Backoffice:** atualizado junto com esta Spec, com aprovação do usuário: sessão de 7
  dias, perda imediata do acesso, ambiente local, regra segura sem ambiente configurado e regra do link em
  RP-05.
- **PRD de planetas e estrelas:** o link derivado do nome continua válido. A restauração é a única exceção,
  e só para um estado que a estrela já teve.
- **Cobertura parcial do PRD:** de RP-02, ficam para as próximas entregas as alterações de histórias,
  narração, progresso e SQL. De RP-05, entram só a leitura e a troca de nome.
- **Ajustes da implementação, sem nova revisão:** a aplicação revalida as regras do nome novo no domínio
  (Q23, DT-05); o provider de telemetria, fora do mapa de caminhos, retira segredos do evento; e, quando o
  Server responde que o plano já foi aplicado, a ferramenta mantém a cópia, em vez de descartá-la como o texto
  do CA-26 sugere. Detalhes na Evaluation (ACH-01 a ACH-06).
- **Issue 740:** não será editada. O link da estrela e o ambiente local, ausentes do texto dela, foram
  decididos em Q24 e Q27.
- **Configuração depois do merge:** staging precisa de `STARDUST_ENVIRONMENT=staging` no Coolify. Enquanto a
  variável faltar, staging pede senha. Produção não precisa de mudança. O usuário faz ou autoriza a
  configuração.
- **Conferência em produção:** feita pelo administrador depois da publicação, e não é condição do PR.

## Rule Pack

`documentation/rules/code-conventions-rules.md`, `core-package-rules.md`,
`domain-objects-testing-rules.md`, `use-cases-testing-rules.md`, `validation-layer-rules.md`,
`database-rules.md`, `server-application-rules.md`, `rest-layer-rules.md`, `provision-layer-rules.md`,
`handlers-testing-rules.md` e `server-routes-testing-rules.md`.

Os comandos seguem o padrão de handler já usado no projeto, e `handlers-testing-rules.md` passa a citá-los.
Ainda não há uma Rule própria para a camada de linha de comando, como existe para REST, RPC, filas e IA. Esta
Spec define a estrutura. Criar essa Rule depende da decisão do usuário e não bloqueia a implementação.

## Histórico de revisões

| Revisão | Data | Mudança |
| --- | --- | --- |
| 1 | 2026-12-25 | Criação a partir da Issue 740, do PRD do StarDust Backoffice, das decisões Q22–Q29 e do design em quatro seções aprovado pelo usuário |
| 2 | 2026-12-25 | A pedido do usuário, os comandos passam a ser handlers do Core (`Command` e `Cli`), com um teste por comando e testes do programa completo |
| 3 | 2026-12-25 | O contexto dos comandos recebe o nome `Terminal`, no lugar de `Cli`, e o seu contrato é reduzido ao que os nove comandos usam |
| 4 | 2026-12-25 | A pedido do usuário, os comandos passam a ser declarados em quatro grupos, no lugar de um único `CommanderApp` |
| 5 | 2026-12-25 | A pedido do usuário, a ferramenta faz os pedidos HTTP com `axios`, em `AxiosRestClient`, no lugar do `fetch` |
| 6 | 2026-12-25 | A pedido do usuário, os testes do programa completo são removidos e substituídos por testes unitários ao lado de cada peça da ferramenta |
| 7 | 2026-12-25 | A pedido do usuário, cada command ganha um teste de integração com o Server e o banco reais, com fixtures próprias e um job no CI |

**Revisão independente da revisão 1 (2026-12-25): `clear`.** A primeira leitura apontou sete achados
bloqueantes, conferidos nas Rules e no código e corrigidos no rascunho: acesso `god` para criar a sessão; lista
de administradores conferida no Server; listagem da trilha em `space`; link livre exigido na própria escrita;
camada REST e erros da ferramenta conforme as Rules; local de teste dos comandos registrado nos documentos. A
segunda leitura não encontrou bloqueio, e a sua única sugestão, de nomes de DTO, foi aplicada.

**Revisão independente da revisão 2 (2026-12-25): `clear`.** Sem bloqueios. A única sugestão, atualizar também o
roteador de Rules, foi aplicada.

**Revisão independente da revisão 3 (2026-12-25): `clear`.** Sem bloqueios. Um nome trocado neste histórico foi
corrigido.

A revisão 3 foi aprovada pelo usuário em 2026-12-25 e voltou a rascunho com a revisão 4.

**Revisão independente da revisão 4 (2026-12-25): `clear`.** Sem bloqueios. O texto sobre a saída da sessão foi
esclarecido, e os testes passam a poder reduzir o limite de tempo dos pedidos.

A revisão 4 foi aprovada pelo usuário em 2026-12-25.

A revisão 5 nasceu de um pedido direto do usuário durante a publicação (usar `axios` no lugar do `fetch`), que
é a sua aprovação.

**Revisão independente da revisão 5 (2026-12-25): `clear`.** Sem bloqueios.

A revisão 7 também nasceu de pedido direto do usuário e muda só a verificação, sem revisão independente.

A revisão 6 nasceu de um pedido direto do usuário (remover `src/tests` e adicionar testes unitários), que é a
sua aprovação. Ela muda só a verificação e os locais de teste, sem revisão independente.
