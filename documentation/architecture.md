# Arquitetura do StarDust

## Visão Geral

O StarDust usa uma arquitetura **Hexagonal (Ports and Adapters)** onde o pacote `@stardust/core` atua como núcleo agnóstico a frameworks, e as aplicações (`web`, `server`, `backoffice`, `backoffice-cli`) atuam como adaptadores. É um monorepo gerenciado pelo TurboRepo com frontend em Next.js e backend em Hono/Node.js.

## Apps e Pacotes

- **Web (`apps/web/`)**: Frontend principal em Next.js 15 com React Server Components. UI organizada por domínio seguindo o padrão Widget (View + Hook + Index).
- **Server (`apps/server/`)**: API REST em Hono/Node.js. Processa requisições HTTP, expõe um endpoint MCP autenticado em `/mcp` e executa jobs assíncronos via Inngest.
- **Backoffice (`apps/backoffice/`)**: Aplicação administrativa interna em React Router v7.
- **Backoffice CLI (`apps/backoffice-cli/`)**: Ferramenta de linha de comando `stardust` para administradores, instalada fora do repositório. É um cliente do Server: não acessa banco nem Supabase, e as regras ficam no Server e no Core.
- **Core (`packages/core/`)**: Regras de negócio puras com DDD tático. Sem dependência de frameworks. Contém Entities, Structures, Aggregates, Use Cases e Interfaces.
- **Validation (`packages/validation/`)**: Schemas de validação com Zod, compartilhados entre as apps.
- **Email (`packages/email/`)**: Templates de e-mail construidos com React Email para envio de e-mails.
- **Studio (`packages/studio/`)**: Ferramenta local independente para criar e visualizar animações Lottie, portada do Shifu. Usa React, Vite e CanvasKit/Skottie; o plugin de desenvolvimento lê e grava os arquivos em `public/projects`. Mantém a estrutura da UI do port e não depende do Server, autenticação ou banco.
- **Motion Studio (`packages/motion-studio/`)**: Ferramenta local independente para produzir vídeos em motion graphics com o HyperFrames. Cada vídeo é um projeto em `projects/<projeto>/`, escrito em HTML, CSS e GSAP e renderizado para MP4 pela CLI ou pelo app desktop do HyperFrames. Os vídeos são pré-renderizados: nenhuma aplicação depende do pacote em runtime, e os arquivos renderizados ficam fora do Git.
- **LSP (`packages/lsp/`)**: Implementação da Linguagem de Programação Delegua para análise, execução, autocomplete e configuração de editor.

## Fluxo de Dados (resumo)

**Revisão de PR**: GitHub Actions `Hermes PR review` → CI aplicável ao diff → API autenticada `/p/pr-reviewer/v1/runs` do Hermes (serviço externo no Coolify, sem código no repositório) → validação do JSON devolvido → revisão `COMMENT` com resumo e apontamentos inline no GitHub. O caller usa somente código e políticas do base confiável e nunca executa código do PR. O agente `pr-reviewer` não tem ferramentas e recebe o diff como dado; resultados de outro SHA ou fora das linhas adicionadas são rejeitados. Revisões parciais ou bloqueadas são identificadas e falham o check.

**E2E de release**: GitHub Actions `Hermes release E2E testing` (PR `release/vX.Y.Z` → `production`) → prova de que o head pertence ao `main` → manifesto com os `RP-*` afetados por milestone → API autenticada `/p/e2e-tester/v1/runs` do Hermes (um run por milestone, com o `AGENTS.md` do base e o PRD do head) → o agente planeja e executa os casos na Web App de staging com o navegador Chromium do Hermes, entrando com a conta Explorer pelo cofre de credenciais ligado à origem do staging → veredito por caso e por requisito, com evidências em texto → validação do JSON pelo caller → resultados guardados pelo Actions (14 dias) → comentário consolidado no PR e gate em `release.yaml`. Fronteira de saída: o Hermes acessa a Web App de staging por navegador, sem importar código dela. Os scripts do caller rodam do head da release somente depois da prova de ancestralidade.

**RPC**: Route/Controller → Action.execute(call) → Use Case → call.redirect() ou call.json()

**REST**: Service → RestClient (Axios/Fetch) → API externa → RestResponse\<T\>

**MCP**: Hono `/mcp` → API key auth + verificação de insignia → Toolkit/Tool → Use Case

**Backoffice CLI**: `CommanderApp` → `CommandGroup` → `Command.handle(terminal)` → `BackofficeService` → `RestClient` (`axios`) → Server `/backoffice/*` com o cabeçalho `X-Backoffice-Session` → `BackofficeMiddleware` (sessão e lista de administradores) → use cases de `auth`, `space` e `backoffice` → repositories Drizzle. A troca de nome tem duas etapas: a preparação não grava no Server e vira um plano local; a aplicação roda em uma transação que trava as trocas de nome, gasta o plano (`backoffice_applied_plans`), confere o estado esperado e altera nome e link. Sob regras de produção (`STARDUST_ENVIRONMENT`), aplicar também exige a senha da mesma conta no próprio pedido.

**Rate limiting transversal**: CORS → limite por IP → Supabase/autenticação → limite por conta → rota REST ou MCP. O Core expõe somente o port `RateLimiterProvider`; o Server usa um adapter ioredis dedicado com janela fixa, política geral/sensível, fail-open e circuit breaker local. O IP e a conta são dimensões independentes e a identidade usada nas chaves é SHA-256 opaca.

**Galáxias**: Web `/space/[galaxySlug]` e `/space/galaxies` → `SpaceService` (leituras: `fetchGalaxies`, `fetchCurrentGalaxy`, `fetchGalaxyPlanets`) e `ProfileService` (`enterGalaxy`) → Server `GET /space/galaxies`, `GET /space/galaxies/current`, `GET /space/galaxies/:galaxySlug/planets` e `PUT /profile/users/current-galaxy` → controllers dos módulos `space` e `profile` compostos em cadeia na borda (`SpaceMiddleware` decide se a galáxia pode ser aberta; `EnterGalaxyUseCase` do módulo `profile` grava `users.current_galaxy_id`) → Core (`GalaxyCatalog`, `Galaxy`, `GalaxyStatus`). O progresso não é gravado: é derivado por galáxia dos fatos da conta (`users_completed_stars` e `users_opened_planets`) pela structure `GalaxyTrail` do módulo `space`, que recebe os fatos de `profile` como `IdsList`; nenhum módulo importa repositórios do outro. As animações são arquivos Lottie servidos de `lotties/galaxies` no storage. O catálogo também informa, por nome de arquivo, o vídeo de apresentação de cada planeta (`planets.presentation_video`, servido de `videos/planets`) e o vídeo de encerramento de cada galáxia (`galaxies.closing_video`, servido de `videos/galaxies`). A Web apenas monta o endereço com o CDN e o widget global `VideoDialog` os reproduz: no mapa, para o planeta aberto, e em `/lesson/ending`, que lê o `closingVideo` do primeiro item publicado de `GET /space/galaxies`.

**Trilha da galáxia**: o `profile` grava apenas fatos, uma linha por fato e sem duplicação (`users_completed_stars`, `users_opened_planets`); o estado das estrelas e dos planetas, o item atual e a conclusão total vêm de `GalaxyTrail` (`space`). Abrir um planeta: Web (`Planet`) → `ProfileService.openPlanet` → Server `PUT /profile/users/planets/:planetId/open` → `ProfileMiddleware` (fatos da conta da sessão) → `SpaceMiddleware` (`403` para planeta bloqueado, `404` para inexistente) → `OpenPlanetUseCase` (`INSERT … ON CONFLICT DO NOTHING`, idempotente). Concluir uma estrela: lição ou desafio → cadeia de middlewares (`appendUserTrailFactsToBody`, `appendStarCompletionToBody`, `403` para estrela bloqueada) → `CompleteStarUseCase` (grava o fato e publica `PlanetCompletedEvent` ao fechar o planeta) → recompensa (metade se já concluída) → `CompleteSpaceUseCase`. As guardas de acesso às páginas de estrela e desafio usam a mesma derivação (`getCurrentGalaxyTrail`). Os passos não compartilham transação; repetir após falha parcial é seguro porque a conclusão é idempotente.

**Programação em blocos (Lesson)**: exemplos (`blocks` em `stars.texts`) e questões (`block-assembly` e `block-execution` em `stars.questions`) dentro da história. O Core é dono do catálogo de blocos, do gerador de Delégua, do mapa linha→bloco, das regras de montagem e do avaliador; o Blockly existe só na Web, carregado no cliente, e apenas edita e desenha a montagem no formato do domínio. A execução usa o port `LspProvider` (entradas definidas e limite de passos). O rascunho da montagem é salvo em `story_attempts.block_drafts` por `PUT /lesson/attempts/star/:starId/block-drafts/:questionPosition`, sem disputar a versão da tentativa; o Server não reavalia a resposta.

**Deploy do Server em staging**: push relevante em `main` ou execução manual (redeploy normal, ou `initial_cutover` uma única vez) → workflow `Server app staging CD` no environment `staging` → `db:preflight` (ou a fase `empty`, que migra um banco vazio do zero) → `db:migrate` → `db:preflight` (fase `server-owned`) → `scripts/seed-staging-assets.mjs` (dez imagens de planeta, três vídeos e as Lotties de galáxia e de história, estas em `lotties/story`, no R2 de staging) → `db:seed:staging` (catálogo e contas de demonstração, só no projeto de staging) → webhook autenticado do Coolify → verificação do SHA implantado e `GET` de health com `2xx`. O workflow compartilha o grupo de concorrência `stardust-web-staging` com o CD da Web e com o E2E de release, sem cancelamento. Produção só recebe o Server depois que o `Create release` valida o merge do PR de release em `production` (workflow `Server app CD`), e a Web só depois que esse deploy do Server conclui com sucesso; o release que leva as migrations da trilha exige backup antes do merge.

**Queue**: Event Dispatcher → Inngest → Job.handle(amqp) → Use Case

**Product analytics**: Use cases confirmam fatos de negócio → publicam eventos de domínio → Inngest `AnalyticsFunctions` normaliza payloads e usa `context.event.id` como `$insert_id` → `TrackAnalyticsEventJob` executa `ServerAnalyticsProvider.trackEvent(...)` dentro de `amqp.run(...)` → PostHog. No browser, `ClientProviders` inicializa PostHog com bootstrap da conta autenticada, captura pageviews/session recording e `AuthContextProvider` identifica login/cadastro social ou reseta no logout.

**Web integration tests**: Playwright → app web local em `MODE=testing` → route test-only `/api/tests/server` registra respostas fake HTTP consumidas por SSR e browser → `ClientProviders` injeta `ProfileChannelMock` no `RealtimeContextProvider` → rota real `/auth/sign-up` valida requests, estados de UI e eventos de criação de perfil sem depender do backend real nem do polling real.

**Daily active users report**: Backoffice `DailyActiveUsersChart` → Server `GET /profile/users/daily-active-users-report?days=N` → `GetDailyActiveUsersReportUseCase` → `AnalyticsReportingProvider` → PostHog Query API → `DailyActiveUsersDto [{ date, web, mobile }]`

**Lesson audio generation/removal**: REST `/lesson/text-blocks` → use cases do modulo `lesson` → eventos Inngest (`requested`, `batch requested`, `generated`, `cancelled`, `audio-file.removed`) → jobs de fan-out, TTS/upload, limpeza fisica de arquivo e persistencia final do `audio` em `stars.texts[blockIndex].audio`

**Challenge code executions**: Web `ChallengeCodeEditorSlot` → Server `POST /challenging/challenges/:challengeId/code-executions` autenticado → `RunChallengeCodeUseCase` executa Delegua via `LspProvider`, classifica o status e persiste `challenge_code_executions` no Supabase → aba `Execucoes` lista historico paginado por usuario/desafio → recompensa de challenge/star challenge valida ultima execucao aceita e contagem de erros no server, sem confiar em contadores do browser.

**Backoffice signed upload**: Backoffice `ImageInput` → `StorageService.createSignedUploadUrl(...)` → Server `POST /storage/signed-upload-url` → `CreateSignedUploadUrl` → provider de armazenamento selecionado no Server → browser envia o arquivo diretamente à URL assinada.

**Upload local e produção**: Backoffice `ImageInput` → Server `POST /storage/signed-upload-url` → `StorageMiddleware` compõe o provider por ambiente → MinIO via `S3FileStorageProvider` em development ou Cloudflare R2 em production → browser envia o arquivo diretamente à URL assinada. Os providers concretos ficam separados por provedor em `apps/server/src/provision/storage/s3/` e `dropbox/`; o contrato `FileStorageProvider` permanece no Core.

**Infraestrutura local de desenvolvimento**: `docker-compose.yml` inicia o PostgreSQL Supabase, GoTrue, PostgREST, Realtime, Envoy, Mailpit, MinIO, Redis e Inngest. Envoy encaminha Auth, REST e Realtime e traduz a chave publishable opaca para a credencial interna; credenciais internas ficam somente no `.env.local` raiz e não são passadas aos apps. O Server usa `SUPABASE_PUBLISHABLE_KEY`; a Web não possui client nem variáveis Supabase. O Mailpit captura o SMTP e expõe a API local; o serviço separado `supabase-templates` serve os templates versionados de confirmação e recuperação. O Server mantém PostgREST para os repositories atuais (`supabase.from(...)`) e usa `DATABASE_URL` apenas para operações administrativas de feedback após autorização de God Account; a futura adoção de Drizzle e a retirada ampla de RLS ficam para task separada. `pnpm --filter @stardust/server run db:test` aplica o reset e as migrations versionadas sem seed; os testes de rota confirmam contas efêmeras pelo link/token hash extraído da mensagem no Mailpit. Somente PostgreSQL e MinIO persistem sob `docker/volumes/`; os demais serviços locais são descartáveis. Portas host são configuráveis na `.env.local` raiz, limitadas a loopback pelos guards das aplicações.

**Feedback history and conversations**: authenticated Web `FeedbackLayout` → `ReportingService` → Server `mine` controllers with the request JWT → Core user-history use cases → Supabase repositories/RLS filtered by `auth.uid()`; initial and message attachments use contextual signed-upload endpoints and upload directly to storage before report/message persistence. God Account feedback administration authenticates in Server and uses its direct PostgreSQL connection, without a Supabase service-role API key. User replies publish the existing idempotent feedback event for the Inngest Discord job, while the UI re-queries history, detail and unread count instead of opening a realtime channel.

## Padrões Principais

- **Widget** na UI para separar View (renderização), Hook (lógica/estado) e Index (integração).
- **Command** como handler da linha de comando (`Command.handle(terminal)`), ao lado de Controller, Action, Job e Tool; **CommandGroup** declara os comandos e compõe as dependências, como o router no REST.
- **Action/RPC** para conectar rotas ao domínio sem acoplar o framework ao Core.
- **MCP Toolkit** no server para compor tools com `inputSchema`/`outputSchema` na borda e delegar comportamento ao Core.
- **RestClient** como adapter sobre Axios/Fetch para chamadas HTTP externas.
- **Providers de Analytics** para isolar SDKs/APIs externas como PostHog atrás de contratos do Core (`ServerAnalyticsProvider`, `ClientAnalyticsProvider`, `AnalyticsReportingProvider`).
- **RateLimiterProvider** no Core, implementado por `IORedisRateLimiterProvider` no Server; o middleware Hono aplica IP antes da autenticação e conta após identidade REST/API key verificada.
- **ProvisionContext no Backoffice** para resolver providers client-side de infraestrutura, como o upload direto por URL assinada, sem misturar essa responsabilidade no dominio nem no widget.
- **Job** para tarefas assíncronas, agendadas ou falháveis (e-mail, relatórios).
- **Factory Functions** no lugar de `new Class()` para Serviços e Controllers.

## Decisões Arquiteturais

- O Core permanece puro: sem Next.js, Hono ou Axios — apenas interfaces e lógica de domínio.
- Dependências apontam sempre para dentro: Apps importam Core, nunca o contrário.
- TurboRepo garante compartilhamento de código e orquestração de scripts entre as apps.
- TypeScript estrito em todo o projeto para máxima segurança de tipos.

## Stack Tecnológica

| Tecnologia | Pacote/Ferramenta | Finalidade |
| :--- | :--- | :--- |
| **Linguagem** | TypeScript 5.8+ | Tipagem estática em todo o projeto |
| **Frontend** | Next.js 15, React 19 | Server Components e UI principal |
| **Backend** | Hono, Node.js | API REST leve e rápida |
| **App Interno** | React Router v7 | Ferramentas administrativas |
| **Banco de Dados** | Supabase (PostgreSQL) | Persistência relacional e BaaS |
| **Fila/Jobs** | Inngest | Background jobs e workflows assíncronos |
| **Estilização** | Tailwind CSS, Radix UI | Utility-first CSS e primitivos acessíveis |
| **Validação** | Zod | Schemas compartilhados entre apps |
| **Monorepo** | TurboRepo, pnpm | Orquestração e gerenciamento de dependências |
| **Linter/Formatter** | Biome | Qualidade e padronização de código |
| **Testes** | Jest, Playwright | Testes unitários, de composição e fluxos reais de navegador |
| **Testes de mutação** | Stryker (runner do Jest) | Score de detecção de defeitos nos casos de uso do Core |

## Estrutura de Diretórios Geral

```
stardust/
├── apps/
│   ├── web/
│   ├── server/
│   ├── backoffice/
│   └── backoffice-cli/
└── packages/
    ├── core/
    ├── validation/
    ├── email/
    ├── studio/
    ├── motion-studio/
    └── lsp/
```

## Transição aprovada: Drizzle (Issue #602)

O estado implementado ainda é o descrito acima. O destino aprovado para a Issue #602 é PostgreSQL via Drizzle no Server para toda persistência relacional, mantendo Supabase Auth no Server e S3 para arquivos. A Spec em `documentation/features/global/supabase-replacement-with-drizzle/spec.md` define a transição; este texto não declara a implementação concluída.

A organização Drizzle segue o padrão de models, tipos inferidos em types/entities, mappers, repositories e migrations de Scoops, adaptado à camada Database StarDust: apps/server/src/database/drizzle é a única raiz, agrupada pelos domínios StarDust; schema.ts agrega models e migrations ficam dentro do adapter. Esta referência de organização não introduz módulos ou dependências de Scoops.

No destino, REST, MCP e jobs compõem repositories Drizzle na borda. Os ports do Core continuam agnósticos. Identidade de conta é verificada pelo Auth/API key antes da composição; God Account e ownership permanecem no Server. O bootstrap de API key preserva a consulta interna por hash antes da identidade: contexto public só autoriza findByHash em ApiKeysRepository para validação, sem exposição HTTP de chaves; após validar, a borda compõe os repositories de negócio com a conta resultante. A sessão do Backoffice é a segunda exceção do mesmo tipo: contexto public só autoriza `findByHash` em `BackofficeSessionsRepository`, antes de a conta ser conhecida. Contexto público, conta, God e sistema são explícitos; ausência de identidade não concede privilégio de sistema. RLS de tabelas públicas da aplicação deixa de ser uma fronteira de autorização e o acesso direto de anon/authenticated às tabelas, views, sequências e funções da aplicação é revogado, incluindo privilégios herdados de PUBLIC. Políticas de infraestrutura cron permanecem.

O browser detecta a criação do perfil por polling (`PollingProfileChannel`, Issue #643), sem conexão longa: a cada 2 s (backoff até 8 s, timeout de 120 s) consulta `GET /profile/users/id/:id` com a sessão verificada nas confirmações, ou `GET /api/auth/onboarding-attempt` no cadastro anterior ao login. Nesta rota same-origin, a Web usa o comprovante temporário restrito guardado em cookie HttpOnly e o encaminha ao Server em `GET /profile/onboarding-attempt`. Não há stream SSE nem client Supabase Realtime no Web. Fechar a página encerra as consultas, mas os jobs continuam. Retornar retoma a tentativa enquanto o comprovante estiver válido.

Migrations Drizzle são aplicadas no pipeline, nunca no boot. A primeira transição exige janela coordenada de manutenção de Server, Web e writers assíncronos, adoção sem reset nos bancos existentes, rollback ensaiado e validação antes da reabertura. O pool PostgreSQL é único por processo. Após a entrega, os trechos anteriores sobre PostgREST, RLS de feedback e variáveis Supabase públicas da Web devem ser substituídos pelo estado verificado.
