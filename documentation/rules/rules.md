# Regras do Projeto

Este arquivo serve como índice para as regras de documentação do projeto.
Sempre consulte os arquivos específicos abaixo com base na tarefa em questão.

## Regras da aplicação Crew

**Arquivo:** `/documentation/rules/crew-app-rules.md`
**Quando consultar:** ao alterar `apps/crew/**`, `Dockerfile.crew` ou o CI de Crew.
Crew é tooling independente; suas exceções de estrutura, classes, persistência e
testes não se aplicam às aplicações de produto.

## Regras de execução do SDD

**Arquivo principal e única fonte normativa:** `/documentation/sdd.md`
**Quando consultar:**

- Ao criar ou revisar uma Spec técnica.
- O Spec Reviewer executa um único gate antes da implementação (com retries da
  mesma revisão quando houver findings) e avalia somente compatibilidade com
  Architecture e Rules.
- Ao implementar uma Spec diretamente.
- Ao executar sensores e concluir uma implementação.
- Ao atualizar Spec, PRD, Architecture ou Rules durante a implementação.
- Ao registrar revisão humana, progresso ou finding.
- Ao criar ou atualizar `evaluation.md`.
- Ao separar sensores locais dos checks e do build do CI.

Consulte `documentation/sdd.md` para o fluxo completo, contratos, estados,
papéis, artefatos, sensores e critérios de conclusão.

## Regras de Convenções de Código

**Arquivo:** `/documentation/rules/code-conventions-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado às convenções de código.
- Para convenções gerais de nomenclatura (variáveis, funções, classes,
  arquivos).
- Para entender o uso de Factory Functions e Objetos de Domínio (Entidades,
  Objetos de Valor, Agregados).
- Para regras sobre Barrel files (index.ts).
- Ao criar classes de Evento ou Erro.
- Ao definir constantes e aplicar a proibicao de testes dedicados a elas.

## Regras de Commit

**Arquivo:** `/documentation/rules/commit-rules.md`
**Quando consultar:**

- Antes de criar commits no repositório.
- Para escolher o prefixo, emoji e formato da mensagem de commit.
- Para agrupar alterações por responsabilidade semântica.
- Para substituir o uso de prompts específicos de commit como fonte principal de decisão.

## Regras da Camada UI

**Arquivo:** `/documentation/rules/ui-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada UI.
- Ao criar ou modificar componentes React (Widgets).
- Para entender a estrutura de um widget (View, Hook, Index).
- Para convenções de nomenclatura de Views, Hooks e Props.
- Ao implementar manipuladores de eventos ou executores de ações.
- Para entender quando usar `forwardRef`.

## Regras da Camada REST

**Arquivo:** `/documentation/rules/rest-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada REST.
- Ao realizar requisições HTTP para APIs externas ou serviços.
- Para implementar novos Services usando `RestClient`.
- Para entender como funciona `RestResponse` e o tratamento de erros nesta
  camada.

## Regras da Camada RPC

**Arquivo:** `/documentation/rules/rpc-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada RPC.
- Ao implementar Actions no servidor usando o padrão Factory Function.
- Para entender a interface `Call` e como lidar com
  requisições/redirecionamentos.
- Ao organizar actions por domínio.

## Regras da Camada LSP

**Arquivo:** `/documentation/rules/lsp-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada LSP.
- Ao alterar o pacote `packages/lsp`.
- Para entender as responsabilidades de `DeleguaLsp`, `DeleguaInterpretador` e `DeleguaConfiguracaoParaEditorMonaco`.
- Ao adicionar snippets, documentacoes, regex ou tokens da linguagem Delegua.
- Ao integrar recursos de edicao, execucao ou analise de codigo com contratos do core.

## Regras da Linguagem Delegua

**Arquivo:** `/documentation/rules/delegua-rules.md`
**Quando consultar:**

- Ao criar ou modificar código executável em Delégua.
- Ao escrever desafios, soluções oficiais, fixtures, mocks ou snippets de
  Delégua.
- Ao definir entradas, saídas ou resultados esperados de programas Delégua.
- Para garantir que booleanos, palavras reservadas, tipos e funções nativas
  estejam em português.
- Ao escolher a solução mais simples, legível e didática para um desafio.
- Ao integrar código Delégua com o editor, o LSP, o servidor ou o playback.

## Regras de Escrita de Histórias

**Arquivo:** `/documentation/rules/story-writing-rules.md`
**Quando consultar:**

- Ao escrever ou reescrever a história de uma estrela de lição (blocos de texto,
  exemplos, visuais e questões).
- Ao criar ou alterar `texts.ts` ou `questions.ts` em
  `apps/web/src/mocks/lesson/planets/**`, ou as estrelas do catálogo de seed.
- Para definir o ritmo de blocos de texto e questões e a ordem das questões de
  uma estrela.
- Ao escrever alternativas de múltipla escolha, dicas ou questões de corrigir o
  erro.
- Ao escrever os ganchos de abertura e de encerramento de uma estrela, ou ao
  escolher um efeito sonoro para um bloco.
- Para conferir uma história com a narrativa aprovada antes de publicá-la.

## Regras da Camada de Fila (queue)

**Arquivo:** `/documentation/rules/queue-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada de fila.
- Ao implementar jobs em background ou processamento assíncrono.
- Para entender a interface `Job` e o protocolo `Amqp`.
- Ao definir novos jobs com a estrutura `Job<Payload>`.

## Regras da Camada Realtime

**Arquivo:** `/documentation/rules/realtime-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada realtime.
- Ao implementar novos canais, adaptadores ou clients realtime no `apps/web`.
- Para entender como expor eventos do provedor para a UI sem acoplar widgets ao SDK externo.
- Ao integrar hooks, contexts e listeners com contratos do core, como `ProfileChannel`.

## Regras da Camada de Providers (provision)

**Arquivo:** `/documentation/rules/provision-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada de provision.
- Ao integrar com ferramentas de terceiros (Armazenamento, Email, Pagamentos,
  etc.).
- Para implementar novos Providers (Gateways) que encapsulam SDKs externos.
- Para validar providers pela fronteira consumidora, sem testes dedicados na
  camada Provision.

## Regras da Camada AI

**Arquivo:** `/documentation/rules/ai-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada AI.
- Ao implementar tools, agentes, prompts ou fluxos de IA.
- Para entender as fronteiras entre adapters de IA e contratos internos do projeto.
- Ao integrar modelos, provedores ou orchestration de inferencia.

## Regras de Uso de MCPs

**Arquivo:** `/documentation/rules/mcp-rules.md`
**Quando consultar:**

- Ao decidir qual MCP usar para uma tarefa.
- Ao validar fluxos reais de browser com Playwright MCP.
- Ao explorar simbolos e caminhos de chamada com CodeGraph.
- Ao consultar documentacao atualizada com Context7.
- Ao interagir com Supabase Dev/Prod.
- Ao inspecionar ou editar o canvas Doop `StarDust` via Doop MCP.

## Regras da Aplicação Web

**Arquivo:** `/documentation/rules/web-application-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a aplicação web.
- Para uma visão geral da arquitetura e stack da Aplicação Web (Next.js,
  Tailwind, etc.).
- Para entender a estrutura de pastas do projeto `apps/web`.
- Ao escrever ou alterar código que dependa do Next.js, ou ao precisar da
  documentação do framework: a fonte é a distribuída com o pacote instalado.

## Regras da Aplicação Backoffice

**Arquivo:** `/documentation/rules/backoffice-application-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a aplicação backoffice.
- Para uma visao geral da arquitetura e stack da Aplicacao Backoffice (Painel
  Admin - React Router v7, Vite, Shadcn).
- Para entender a estrutura de pastas do projeto `apps/backoffice`.

## Regras da Aplicacao Server

**Arquivo:** `/documentation/rules/server-application-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a aplicacao server.
- Para uma visao geral da arquitetura e stack da Aplicacao Server (Hono, Inngest, Supabase, etc.).
- Para entender a estrutura de pastas do projeto `apps/server`.

## Regras da Camada de Banco de Dados (db)

**Arquivo:** `/documentation/rules/database-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado a camada de banco de dados.
- Ao implementar persistência de dados (Repositories).
- Para entender o padrão de Mappers (conversão DB <-> Entidade).
- Ao configurar conexões ou tratar erros específicos de banco de dados.

## Regras do Pacote Core (core)

**Arquivo:** `/documentation/rules/core-package-rules.md`
**Quando consultar:**

- Ao criar ou modificar um documento relacionado ao pacote core.
- Para entender a arquitetura de Domínio (DD Tático).
- Ao criar Entidades, Estruturas (Value Objects), Agregados e Eventos.
- Ao implementar Casos de Uso (Use Cases) e DTOs.
- Ao escrever testes unitários, Fakers ou Mocks para o domínio.

## Regras da Camada de Validation

**Arquivo:** `/documentation/rules/validation-layer-rules.md`
**Quando consultar:**

- Ao criar ou modificar schemas Zod no pacote `packages/validation`.
- Para entender como organizar validacoes globais e por modulo.
- Para padronizar mensagens de erro em PT-BR dentro do proprio schema.
- Ao expor novos schemas nos barrel files do pacote.

## Regras de Testes de Handlers

**Arquivo:** `/documentation/rules/handlers-testing-rules.md`
**Quando consultar:**

- Ao escrever testes para Controllers (REST), Actions (RPC), Jobs (Queue) ou Tools (AI).
- Para entender como mockar os objetos de contexto `Http`, `Call`, `Amqp` e `Mcp`.
- Para seguir os padrões de orquestração e tradução de dados nos testes de
  entrada da aplicação.

## Regras de Testes de Rotas da App Server

**Arquivo:** `/documentation/rules/server-routes-testing-rules.md`
**Quando consultar:**

- Ao escrever testes para rotas HTTP da aplicacao server.
- Para validar integracao entre handlers, middlewares e contratos de resposta.
- Ao padronizar testes de endpoints expostos pelo `apps/server`.
- Ao criar ou alterar fixtures de integracao, que nao recebem testes dedicados.

## Regras de Testes de Inngest Functions da App Server

**Arquivo:** `/documentation/rules/inngest-functions-testing-rules.md`
**Quando consultar:**

- Ao escrever testes de integração para Inngest Functions do `apps/server`.
- Para entender como enviar um evento ao Inngest Dev Server real e esperar a run.
- Ao criar ou alterar `InngestFixture`, que não recebe testes dedicados.
- Ao diagnosticar falhas de serialização entre steps de um job.

## Regras de Testes de Rotas da App Web

**Arquivo:** `/documentation/rules/web-app-routes-testing-rules.md`
**Quando consultar:**

- Ao escrever testes para paginas, slots e fluxos do `Next.js App Router` em
  `apps/web/src/app/**`.
- Para padronizar testes co-localizados de `page.tsx` e entradas do App Router.
- Para escrever testes de navegador com Playwright em
  `apps/web/tests/<dominio>/{pages,layouts,endpoints}/**`.
- Ao validar composicao de borda web, requests da rota, redirects, `notFound()`
  e bridges test-only da app web.
- Ao definir a cobertura obrigatoria de navegacao autenticada e de
  redirecionamento para login em fluxos da Web.

## Regras de Testes de Casos de Uso

**Arquivo:** `/documentation/rules/use-cases-testing-rules.md`
**Quando consultar:**

- Ao escrever testes unitários para Casos de Uso (Use Cases) no pacote core.
- Para entender como mockar repositórios e outras dependências usando
  `ts-jest-mocker`.
- Para seguir o padrão de teste de caminhos de sucesso e erros de negócio.
- Para instruções sobre o uso de Fakers para gerar dados de teste.

## Regras de Testes de Widgets

**Arquivo:** `/documentation/rules/widget-tests-rules.md`
**Quando consultar:**

- Ao testar componentes React (Widgets) na camada de UI.
- Para entender a separação de testes entre Hooks e Views.
- Para utilizar funções auxiliares como `Hook()` e `View()` para testes mais
  limpos.
- Para instruções sobre testes de integração de widgets de formulário complexos.

## Regras de Testes de Objetos de Domínio

**Arquivo:** `/documentation/rules/domain-objects-testing-rules.md`
**Quando consultar:**

- Ao escrever testes para Entidades, Estruturas (Structures) e Agregados.
- Para entender como usar Fakers para preparar o estado dos testes de domínio.
- Para seguir os padrões de asserção e validação de regras de negócio no
  domínio.

## Regras do Canvas de Design (Doop)

**Arquivo:** `/documentation/doop.md`
**Quando consultar:**

- Ao criar ou editar frames, componentes ou tokens no canvas Doop `StarDust`.
- Para decidir qual página (Desktop, Mobile, Components ou Design System) é dona de um frame.
- Para nomear telas, diálogos, componentes e propriedades de variantes.
- Ao extrair um elemento repetido para um componente ou atualizar a página Design System.
- Ao criar ou atualizar um registro de revisão de design em `documentation/design-reviews/`.
