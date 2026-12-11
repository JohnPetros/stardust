## Visão geral

O Stardust é hospedado em uma VPS Hostinger (KVM 2 — 2 vCPU, 8 GB RAM, 100 GB NVMe) com **Coolify v4** como plataforma de deploy. O Coolify gerencia o build, deploy e certificados SSL de todas as aplicações via Docker.

**Decisões-chave:**

- Variáveis de ambiente centralizadas no Coolify (sem Infisical)
- Deploy via Dockerfiles multi-stage com `turbo prune`
- CI no GitHub Actions, CD via webhook do Coolify
- DNS gerenciado no Cloudflare
- Studio migrado da Vercel para o Coolify

---

## Serviços

| Serviço                | App           | Tipo                        | Porta | Domínio                                          |
| ---------------------- | ------------- | --------------------------- | ----- | ------------------------------------------------ |
| `stardust-web`         | `apps/web`    | Next.js SSR (standalone)    | 3000  | `stardust-app.com.br`, `www.stardust-app.com.br` |
| `stardust-web-staging` | `apps/web`    | Next.js SSR (standalone)    | 3000  | `staging.stardust-app.com.br`                    |
| `stardust-server`      | `apps/server` | Hono API (Node.js)          | 3333  | `api.stardust-app.com.br`                        |
| `stardust-server-staging` | `apps/server` | Hono API (Node.js)       | 3333  | `server-staging.stardust-app.com.br` |
| `stardust-studio`      | `apps/backoffice` | React Router v7 SPA (Nginx) | 80    | `studio.stardust-app.com.br`                     |
| Crew                  | `apps/crew`   | Mastra / API de revisão    | 4111  | `crew.stardust-app.com.br`                      |
| Hermes (`Herrmes`, projeto `StarDust Hermes`) | — (imagem `nousresearch/hermes-agent:latest`) | Hermes Agent: gateway, dashboard e API de runs | 9119 / 8642 | `hermes.stardust-app.com.br` (dashboard), `hermes-api.stardust-app.com.br` (API) |

---

## VPS

- **Provedor:** Hostinger
- **Plano:** KVM 2
- **Recursos:** 2 vCPU / 8 GB RAM / 100 GB NVMe SSD
- **SO:** Ubuntu 24.04 LTS
- **IP:** `2.25.181.108`
- **Swap:** 4 GB configurado para absorver picos de build
- **Localização:** EUA (slots Brasil indisponíveis no momento da contratação)

---

## Coolify

- **URL:** `https://coolify.stardust-app.com.br`
- **Versão:** v4.x
- **Timezone:** `America/Sao_Paulo`
- **Proxy:** Traefik (gerenciado pelo Coolify)
- **SSL:** Let's Encrypt (automático)

### Configuração dos serviços

Cada serviço usa **Build Pack: Dockerfile** com os seguintes Dockerfiles na raiz do repositório:

| Serviço           | Dockerfile          | Base Directory |
| ----------------- | ------------------- | -------------- |
| web / web-staging | `Dockerfile.web`    | `/`            |
| server            | `Dockerfile.server` | `/`            |
| backoffice            | `Dockerfile.backoffice` | `/`            |
| crew              | `Dockerfile.crew`   | `/`            |

### Variáveis de ambiente

As variáveis são configuradas diretamente no Coolify, separadas por escopo:

**Web (Build + Runtime):** `NEXT_PUBLIC_WEB_APP_URL`, `NEXT_PUBLIC_SERVER_APP_URL`, `NEXT_PUBLIC_CDN_URL`, `NEXT_PUBLIC_DISCORD_CHANNEL_URL`, `GOOGLE_ANALYTICS_ID`

**Web (só Runtime):** `INNGEST_SIGNING_KEY`, `INNGEST_EVENT_KEY`

**Server (só Runtime):** `MODE`, `PORT`, `BASE_URL`, `STARDUST_WEB_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, `REDIS_URL`, `TRUSTED_PROXY_CIDRS`, `S3_ACCOUNT_ID`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `DROPBOX_REFRESH_TOKEN`, `DROPBOX_APP_KEY`, `DROPBOX_APP_SECRET`, `DISCORD_WEBHOOK_URL`, `SENTRY_DSN`, `ONBOARDING_RECEIPT_SECRET`, `GOD_ACCOUNT_IDS`, `PRODUCTION_INTEGRATIONS_OPTIONAL`

O Server mantém um provider Redis dedicado para o rate limiter. `REDIS_URL` pode
usar `rediss://` para preservar TLS; a conexão usa timeout de 250 ms e o
middleware opera fail-open com breaker local de 30 segundos. O endereço do
cliente é resolvido pelo proxy confiável: Traefik deve produzir
`X-Forwarded-For` e o endereço da conexão precisa pertencer a um dos CIDRs em
`TRUSTED_PROXY_CIDRS`. Somente nesse caso o Server usa o endereço mais à direita;
caso contrário, ignora o header e usa o endereço real da conexão como fallback.
Em produção, `TRUSTED_PROXY_CIDRS` é obrigatório para evitar falsificação do IP
por clientes que alcancem o Server diretamente. Nenhuma chave Redis ou identidade
é enviada à telemetria.

**Backoffice:** variáveis `VITE_*`, incluindo `VITE_CDN_URL`, como Build Variables (se aplicável).

**Crew (só Runtime):** `CREW_ENV=prod`, `CREW_HOST=0.0.0.0`, `CREW_PORT=4111`,
`CREW_DATABASE_URL`, `ANTHROPIC_API_KEY`, `COMPOSIO_API_KEY`, `COMPOSIO_USER_ID`,
`COMPOSIO_GITHUB_CONNECTED_ACCOUNT_ID`, `PR_REVIEWER_API_KEY`, `E2E_TESTER_API_KEY`
(obrigatória, o boot falha sem ela) e `USER_EXPLORER_PASSWORD` (opcional no boot,
com o mesmo nome e valor do secret do GitHub lido pelo CD de staging do Server; sem
ela, todo run do `e2e-tester` falha com `explorer_credentials_missing`). Use PostgreSQL
persistente próprio com suporte a pgvector; não use o banco dos apps de produto.
O proxy e o health check do Coolify devem apontar para a porta interna `4111`,
com `GET /health`. Credenciais não são passadas ao build nem ao job de CD.

**Hermes (só Runtime):** serviço Docker Compose do Coolify, sem código no repositório,
com a imagem `nousresearch/hermes-agent:latest` (atualizada a cada restart ou redeploy) e
os dados no volume `kepler_data` (`/opt/data`). Variáveis: `API_SERVER_ENABLED=true`,
`API_SERVER_HOST=0.0.0.0`, `API_SERVER_PORT=8642`, `API_SERVER_KEY` e as credenciais do
dashboard (`HERMES_DASHBOARD_BASIC_AUTH_USERNAME`, `_PASSWORD` e `_SECRET`). O dashboard
é servido pelo próprio gateway na porta 9119 (`webapp.*` no `config.yaml` do volume). A
revisão de PRs usa o agente `pr-reviewer`, sem ferramentas, pela API de runs
(`/p/pr-reviewer/v1/runs`); sua configuração (`SOUL.md`, toolsets e modelo) fica no volume,
fora do repositório. A API é pública, porque os runners do GitHub Actions não têm IPs
fixos, e cada agente tem a própria chave: as rotas `/p/<agente>/` aceitam somente o
`API_SERVER_KEY` do `.env` do agente (`/opt/data/profiles/<agente>/.env`), e a chave do
Coolify vale só para as rotas sem prefixo, do agente `default`. Um agente sem chave própria
fica inacessível pela API.

Risco aceito: a chave do `pr-reviewer` é estática e, se vazar, permite disparar runs desse
agente, com custo de modelo e possível injeção de prompt; como o agente não tem
ferramentas, o impacto se limita a isso. A chave do Coolify abre o agente `default`, que
tem terminal no container (root, sem sandbox), e não é usada pelo CI. Mitigações: chaves
longas e aleatórias (por exemplo `openssl rand -hex 32`), a do `pr-reviewer` guardada
somente no `.env` do agente e no secret `HERMES_API_KEY`, nenhuma chave em logs e o
`pr-reviewer` mantido sem ferramentas. Endurecer os agentes com terminal (backend em
sandbox Docker ou remoção do terminal de quem não precisa) é pré-requisito pendente para
reduzir o risco da chave do `default`.

Rotação da chave do `pr-reviewer` (após suspeita de vazamento ou periodicamente):

1. No terminal do container `hermes` (Coolify), gerar uma nova chave e substituir a linha
   `API_SERVER_KEY` em `/opt/data/profiles/pr-reviewer/.env`.
2. Reiniciar o serviço `Herrmes` no Coolify e confirmar `GET /health` com HTTP 200 em
   `https://hermes-api.stardust-app.com.br/health`.
3. Atualizar o secret `HERMES_API_KEY` do repositório com o mesmo valor.
4. Confirmar que uma chamada com a chave antiga recebe HTTP 401 e reexecutar o
   `Crew PR review` de um PR aberto para validar a nova chave.

Entre os passos 2 e 3 as revisões falham com HTTP 401; reexecute o workflow dos PRs
afetados depois da troca.

A imagem do Crew executa o Chromium do `e2e-tester` com o sandbox ligado, o que exige um
perfil seccomp customizado: `apps/crew/seccomp-chromium.json` (o perfil padrão do Docker
com `clone`, `unshare` e user namespaces permitidos). Copie o arquivo para o host do
Coolify e aplique-o ao container do Crew nas opções customizadas do Docker, com
`--security-opt seccomp=<caminho no host>`. Sem o perfil, o sandbox não inicia e o run
do `e2e-tester` falha com `browser_unavailable`; não use `--no-sandbox` nem
`seccomp=unconfined` sem uma nova decisão registrada.

> As variáveis `NEXT_PUBLIC_*` e `VITE_*` precisam estar marcadas como **Available at Buildtime** no Coolify, pois são embutidas no bundle durante o build.

### Auto-deploy

| Serviço     | Auto-deploy            | Trigger real                                                                                           |
| ----------- | ---------------------- | ------------------------------------------------------------------------------------------------------ |
| web prod    | Desabilitado           | GitHub Actions workflow em `release: published` aciona webhook do Coolify                              |
| web staging | Habilitado             | Push em `main` (paths: `apps/web/**`, `packages/core/**`, `packages/validation/**`, `packages/lsp/**`) |
| server      | Depende da preferência | Push em `main` (paths: `apps/server/**`, `packages/core/**`, `packages/validation/**`) via workflow    |
| server staging | Desabilitado no Coolify | Push relevante em `main` ou execução manual `initial_cutover` do workflow `Server app staging CD`, que migra, envia as imagens e os vídeos, roda o seed e aciona o webhook |
| backoffice      | Habilitado             | Push em `main` (paths: `apps/backoffice/**`)                                                               |
| crew        | Desabilitado no Coolify | Push relevante em `main` ou execução manual do workflow `Crew app CD`, que aciona o webhook e verifica revisão e saúde |

---

## DNS (Cloudflare)

**Nameservers:** `gabe.ns.cloudflare.com`, `sneh.ns.cloudflare.com`

| Tipo | Nome                | Conteúdo                                | Proxy    |
| ---- | ------------------- | --------------------------------------- | -------- |
| A    | `@`                 | `2.25.181.108`                          | DNS only |
| A    | `www`               | `2.25.181.108`                          | DNS only |
| A    | `api`               | `2.25.181.108`                          | DNS only |
| A    | `staging`           | `2.25.181.108`                          | DNS only |
| A    | `studio`            | `2.25.181.108`                          | DNS only |
| A    | `coolify`           | `2.25.181.108`                          | DNS only |
| MX   | `send`              | `feedback-smtp.us-east-1.amazonses.com` | DNS only |
| TXT  | `_dmarc`            | `v=DMARC1; p=none;`                     | DNS only |
| TXT  | `resend._domainkey` | (chave DKIM do Resend)                  | DNS only |
| TXT  | `send`              | `v=spf1 include:amazonses.com ~all`     | DNS only |
| TXT  | `@`                 | Google Site Verification (×2)           | DNS only |

> O proxy do Cloudflare (nuvem laranja) está **desligado** para permitir que o Let's Encrypt valide os domínios via HTTP challenge. Pode ser habilitado depois com SSL mode **Full (Strict)** no Cloudflare.

---

## CI/CD

### Workflows

| Workflow                          | Trigger                      | O que faz                                                                                    |
| --------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------- |
| `server-app-ci.yaml`              | PR → `main` (paths server)   | Codecheck, typecheck, testes, build                                                          |
| `core-mutation-ci.yaml`           | PR → `main` (paths core)     | Testes de mutação (Stryker) dos casos de uso do Core e gate de score                         |
| `server-app-cd-coolify.yml`       | Push → `main` (paths server) | Migra banco (Supabase CLI) → aciona webhook Coolify                                          |
| `server-app-staging-cd.yml`       | Push → `main` (paths server) ou `workflow_dispatch` com `initial_cutover` | Preflight → migrate → preflight → imagens e vídeos no R2 de staging → seed de staging → webhook Coolify → SHA e health; environment `staging`, grupo `stardust-web-staging` |
| `web-app-ci.yaml`                 | PR → `main` (paths web)      | Codecheck, typecheck, testes, build                                                          |
| `web-app-cd-coolify.yaml`         | Release published            | Aciona webhook Coolify → notifica Discord                                                    |
| `web-app-staging-cd-coolify.yaml` | Push → `main` (paths web)    | Aciona webhook Coolify → notifica Discord                                                    |
| `crew-pr-review.yaml`             | PR → `main` (`pull_request_target`) | Aguarda os CIs aplicáveis, chama o Crew implantado e publica resumo e apontamentos inline; executa somente código do base confiável |
| `crew-app-production-cd.yaml`     | Push relevante em `main` ou execução manual em `main` | Solicita deploy no Coolify, aguarda a implantação do SHA esperado e exige `/health` com HTTP 200 e `status: ok` |
| `crew-e2e-testing.yaml`           | PR de `release/vX.Y.Z` → `production` | Verifica staging e Crew e testa os `RP-*` afetados de cada milestone com o agente `e2e-tester` do Crew |
| `release.yaml`             | Merge do PR de release       | Confirma o `Crew release E2E testing`, cria a tag e publica a GitHub Release                 |

### Workflows E2E do GitHub Actions

O `crew-e2e-testing.yaml` (workflow `Crew release E2E testing`) é executado para
PRs de release de uma branch `release/vX.Y.Z` para `production`. O fluxo:

1. prova que o head da release pertence ao `main` e identifica os PRDs, milestones
   e `RP-*` afetados pelo PR;
2. verifica a disponibilidade da Web App de staging existente e do Crew;
3. chama o agente `e2e-tester` do Crew para cada milestone, com no máximo duas
   execuções simultâneas;
4. o agente planeja os casos de teste a partir do PRD e os executa no staging com
   Playwright MCP e Chromium dentro da imagem do Crew;
5. publica uma conclusão consolidada no PR e os resultados e evidências como
   artifacts do Actions.

O workflow `release.yaml` verifica a execução E2E correspondente antes de
criar a tag e publicar a GitHub Release. A publicação da release dispara o
deploy da Web App de produção via workflow de CD.

Os resultados textuais da validação são publicados no PR. Screenshots de todos os
casos e traces sanitizados dos casos `falhou` ficam em `crew.agent_run_artifacts`
por 7 dias (exceção delimitada em `crew-app-rules.md`) e são baixados pelo caller
e publicados como artifacts do Actions por 14 dias.

Os scripts do caller (`scripts/prepare-crew-e2e-manifest.mjs`,
`scripts/run-crew-e2e-tester.mjs` e `scripts/publish-crew-e2e-conclusion.mjs`) usam
só Node.js, sem instalar dependências. Eles rodam do checkout do head da release,
exceção registrada a "nunca executar código do PR", e somente depois do primeiro
passo do job `prepare`, que exige que o head pertença ao `main` (comparação
`main...head_sha` com status `identical` ou `behind`). O `AGENTS.md` das
instruções confiáveis vem do SHA base de `production`; o PRD vem do head.

### Fluxo de release

Uma release é promovida por um Pull Request da branch `release/vX.Y.Z` para
`production`. Essa branch deve ser criada apontando exatamente para o SHA de
`main` que será publicado. O PR deve ser aberto no próprio repositório, não
pode ser draft e deve usar o título exato `Release vX.Y.Z`, seguindo o formato
de versão semântica.

#### 1. Preparação do E2E

O `crew-e2e-testing.yaml` é acionado quando o PR é aberto, atualizado,
reaberto, marcado como pronto para revisão ou editado. O job `prepare`:

- prova, no primeiro passo e antes de qualquer checkout ou script do head, que o
  head pertence ao `main` e publica o output `ancestry=verified`; sem isso, nenhum
  script do head roda e o gate da release rejeita o PR;
- confirma a direção `release/vX.Y.Z` → `production` e valida a correspondência
  entre a branch e o título da release;
- compara os SHAs de `production` e a release branch, associa cada commit a um
  PR merged em `main` e registra commits sem PR;
- deriva os milestones da seção `## PRD` de cada PR incluído e exige uma
  classificação inequívoca por milestone ou `Não aplicável`;
- compara a classificação derivada com `## PRDs afetados` e `## PRs sem PRD`
  do release PR, impedindo que a edição do corpo omita cobertura;
- consulta os milestones no GitHub, limita a matriz a 10 PRDs, lê o PRD
  do milestone no head e deriva os `RP-*` afetados: expande a seção
  `## Requisitos afetados` de cada PR de origem (IDs únicos, listas com vírgula
  ou "e", intervalos como `RP-01 a RP-03`, lidos antes do primeiro `—`; `JN-*` e
  `RF-*` são ignorados) e mantém só os IDs que existem como cabeçalhos `RP-*` do
  PRD; um PR do milestone sem nenhum `RP-*` restante falha o `prepare`;
- verifica a saúde do staging e do Crew (`GET /health`);
- publica o manifesto como artefato por 14 dias.

Se todos os PRs incluídos estiverem explicitamente classificados como
`Não aplicável`, a disponibilidade do staging ainda é validada, mas nenhuma
chamada ao Crew é feita.

#### 2. Validação no staging existente

A verificação do staging não aciona o Coolify nem exige os secrets de deploy. Ela
aguarda o health check de `https://web-staging.stardust-app.com.br/` e usa a
versão já disponível nesse ambiente. O release workflow registra o SHA do head
como alvo da validação, mas não afirma que esse SHA foi implantado pelo próprio
workflow.

O release E2E e o CD normal de staging compartilham o grupo de concorrência
`stardust-web-staging`. Os workflows são serializados sem cancelamento para
evitar que um deploy concorrente altere o ambiente durante a validação.

Depois do `prepare`, o job `e2e` cria uma execução por milestone em uma matriz
com no máximo duas execuções simultâneas (`timeout-minutes: 90`). Cada execução do
agente `e2e-tester`:

1. recebe o `AGENTS.md` do base SHA de `production` como instruções confiáveis, o
   PRD do head (dado não confiável, até 200.000 caracteres) e o conjunto exato de
   `RP-*` afetados; a chave de idempotência é
   `<repo>:release:<pr>:<head_sha>:milestone:<n>:attempt:<run_attempt>`;
2. planeja até 15 casos de teste que cobrem cada `RP-*` afetado ou o declaram
   `não_aplicável` (requisitos exclusivos do Backoffice ou da conta Admin);
3. executa os casos em sequência, cada um com um processo Playwright MCP e um
   navegador isolado, até 5 minutos e 30 passos por caso, com uma allowlist de 19
   ferramentas e navegação restrita à origem do staging; casos `explorer` recebem
   uma sessão autenticada por login determinístico, sem que o modelo veja a senha;
4. devolve veredito por caso e por requisito (`passou`, `não_aplicável`, `falhou`,
   `bloqueado`), evidências, categoria de causa e sugestão de correção, em pt-BR;
5. recebe uma solicitação de cancelamento (`POST /e2e-tester/v1/runs/:runId/stop`)
   se o job terminar antes de a execução chegar a um estado terminal.

O caller consulta o run a cada 10 segundos por até 80 minutos (o Crew encerra o
run em 75), valida a saída contra o manifesto (schema, cobertura exata dos
requisitos, `head_sha` e milestone) e baixa os artifacts. Qualquer falha gera um
`result.json` `bloqueado` com o motivo. O job termina com sucesso quando o milestone
passa o gate da release: `passou`, `não_aplicável` ou `bloqueado` com ao menos um
requisito `passou`. Um requisito `bloqueado` (o executor não conseguiu exercitá-lo)
não reprova a release, mas não conta como verificado; um milestone sem nenhum
requisito verificado, como o `result.json` de erro do sistema, continua reprovando.

#### 3. Conclusão do E2E

O job `conclusion` (`if: always()` condicionado à prova de ancestralidade)
consolida os resultados da matriz em um comentário no PR com o marcador
`<!-- crew-release-e2e-conclusion -->`, incluindo o SHA-alvo, o ambiente, a
quantidade de requisitos e o resumo por milestone. O comentário é criado ou
atualizado com o token do Actions (`pull-requests: write`), sem duplicação. Todo
milestone do manifesto aparece; um resultado ausente ou inválido aparece como
`bloqueado`. Os resumos são limitados a 500 caracteres e sanitizados antes da
publicação, e o job falha se algum milestone não passar o gate descrito acima. Os
requisitos `bloqueado` de milestones aprovados aparecem em "Requisitos que exigem
atenção" e o comentário informa quantos ficaram sem verificação.

#### 4. Merge e criação da release

Após a aprovação e o merge do PR em `production`, o `release.yaml` é
acionado. O job só continua quando o PR foi realmente merged, veio de uma
release branch com nome correspondente à versão, pertence ao mesmo repositório
e tem `production` como destino. Ele então:

1. faz checkout do commit de merge com histórico completo;
2. valida novamente o título `Release vX.Y.Z`;
3. compara as árvores Git do SHA alvo da validação E2E e do commit incorporado
   em `production`, bloqueando a release se forem diferentes;
4. procura a execução mais recente de `Crew release E2E testing` para o SHA e
   PR exatos e exige status `completed` com conclusão `success`;
5. cria ou valida uma tag anotada `vX.Y.Z` apontando para o commit de merge;
6. cria ou valida a GitHub Release correspondente, usando o corpo do PR como
   release notes;
7. publica no PR os links para a tag, a GitHub Release e os deploys.

Uma GitHub Release publicada dispara o `web-app-production-cd.yaml`, que chama o
webhook de produção do Coolify. O deploy da Web App pode ser acompanhado pelos
workflows do GitHub Actions e pelo painel do Coolify.

### GitHub Secrets necessários

| Secret                          | Uso                                                                |
| ------------------------------- | ------------------------------------------------------------------ |
| `COOLIFY_API_TOKEN`             | Autenticação na API do Coolify                                     |
| `COOLIFY_WEBHOOK_SERVER_PROD`   | Webhook do serviço stardust-server                                 |
| `COOLIFY_WEBHOOK_WEB_PROD`      | Webhook do serviço stardust-web                                    |
| `COOLIFY_WEBHOOK_WEB_STG`       | Webhook do CD normal de `stardust-web-staging` (não usado pelo release E2E) |
| `COOLIFY_WEBHOOK_SERVER_STG`    | Webhook do CD do `stardust-server-staging` (environment `staging`) |
| `COOLIFY_WEBHOOK_CREW_PROD`     | Webhook HTTPS do Coolify para uma única aplicação Crew (`/api/v1/deploy?uuid=...`) |
| `SERVER_TEST_ENV`               | Conteúdo do `.env.testing` do server (para CI)                     |
| `WEB_DEV_ENV`                   | Conteúdo do `.env` de dev do web (para CI)                         |
| `WEB_TEST_ENV`                  | Conteúdo do `.env.test` do web (para CI)                           |
| `SUPABASE_ACCESS_TOKEN`         | Token de acesso Supabase CLI (para migrations)                     |
| `SUPABASE_DB_PASSWORD`          | Senha do banco Supabase (para migrations)                          |
| `DISCORD_WEBHOOK_URL`           | Notificações de deploy no Discord                                  |
| `DATABASE_URL` (environment `staging`) | Conexão do projeto Supabase de staging (`rxffdkvohnabhaicsakw`) usada por migrations e seed |
| `S3_ACCOUNT_ID`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (environment `staging`) | Credenciais e bucket do R2 de staging, usados só por `scripts/seed-staging-assets.mjs` |
| `CDN_STAGING_URL` (environment `staging`) | URL pública (HTTPS) do bucket de staging, usada para confirmar a leitura pública de cada imagem enviada |
| `ASSETS_BUCKET_STAGING` (environment `staging`) | Nome do bucket R2 de staging; `S3_BUCKET_NAME` precisa ser igual a ele |
| `ASSETS_BUCKET_PRODUCTION` (environment `staging`) | Nome do bucket R2 de produção; o script de imagens recusa rodar se `S3_BUCKET_NAME` for igual a ele |
| `USER_EXPLORER_PASSWORD`, `SEED_ADMIN_USER_PASSWORD` (environment `staging`) | Senhas das duas contas de demonstração do seed de staging |
| `CREW_API_URL`                | URL base HTTPS do serviço Crew implantado, sem o path do reviewer |
| `PR_REVIEWER_API_KEY`          | Autenticação do `pr-reviewer` no serviço Crew; não é mais lida pelo workflow `Crew PR review` |
| `HERMES_API_URL`               | URL base HTTPS da API do Hermes (`https://hermes-api.stardust-app.com.br`), sem o path do agente |
| `HERMES_API_KEY`               | Chave do agente `pr-reviewer` na API do Hermes (o `API_SERVER_KEY` de `/opt/data/profiles/pr-reviewer/.env`, não a chave do Coolify) |
| `E2E_TESTER_API_KEY`           | Autenticação do `e2e-tester` no serviço Crew (mesmo valor configurado no Coolify) |

No Coolify, o runtime do Crew também recebe `E2E_TESTER_API_KEY` e
`USER_EXPLORER_PASSWORD` (mesmo nome e valor do secret do GitHub lido pelo CD de
staging do Server).

Remoção pendente, a fazer depois do merge: os secrets do E2E anterior (URL da API,
chave do perfil e as duas credenciais da GitHub App de publicação) ainda precisam
ser removidos do GitHub.

### Server de staging

O Server de staging roda com `MODE=production` (o schema de `apps/server/src/constants/env.ts` só aceita `development`, `production` e `test`) e com `PRODUCTION_INTEGRATIONS_OPTIONAL=true`, que dispensa `SENTRY_DSN`, `POSTHOG_*` e `DROPBOX_*`: sem eles o Server só registra um aviso ou ignora o envio. A flag nunca deve ser definida em produção; `TRUSTED_PROXY_CIDRS`, `S3_*` e as demais variáveis obrigatórias continuam exigidas.

O workflow `server-app-staging-cd.yml` (`Server app staging CD`) roda no environment `staging` a cada push em `main` que toque `apps/server/**`, `packages/core/**`, `packages/validation/**`, o próprio workflow ou `scripts/seed-staging-assets.mjs`, e manualmente uma única vez com `initial_cutover` (em um banco legado, adota o baseline `legacy` e aplica as migrations na fase `adopted`). Um banco vazio (sem objetos de aplicação e sem ledger, como o de um projeto Supabase novo) é detectado por `db:preflight --phase empty` e recebe as migrations do zero, sem adoção, tanto em push quanto em `initial_cutover`; o projeto novo precisa ter as extensões `pgaudit` (schema `extensions`) e `unaccent` (schema `public`) instaladas antes (o `vector` não é mais exigido; um banco legado que o tenha deve removê-lo com `DROP EXTENSION vector` antes da adoção). O projeto de staging é o ambiente `dev` dos scripts de banco (`--environment dev`). Pushes normais exigem o estado `server-owned`. A ordem dos passos é:

1. `db:preflight --phase empty` (detecta banco vazio); se não estiver vazio, `db:preflight` (`server-owned`; no `initial_cutover`, `legacy` seguido de `db:adopt`);
2. `db:migrate`;
3. `db:preflight` (`server-owned`);
4. `node scripts/seed-staging-assets.mjs`: envia as dez imagens `images/planets/planet-<id>-image.webp`, os três vídeos do catálogo (`videos/planets/` e `videos/galaxies/`) e as Lotties das galáxias (`lotties/galaxies/<animation>`) ao R2 de staging, com `Content-Type: image/webp`, `video/mp4` ou `application/json` e `CacheControl: no-cache`, confirma a leitura pública de cada uma em `CDN_STAGING_URL` e nunca lista, apaga nem altera policy de nenhum objeto; recusa antes de qualquer chamada ao R2 se faltarem credenciais, se `S3_BUCKET_NAME` diferir de `ASSETS_BUCKET_STAGING`, se for igual a `ASSETS_BUCKET_PRODUCTION` ou se `MODE=production`;
5. `pnpm --filter @stardust/server run db:seed:staging`: recarrega o catálogo, as contas de demonstração e o progresso do Explorer de staging (trilha parcial em `logica-de-programacao` e `galaxia-de-teste` com todas as estrelas concluídas, para o E2E de release) só no projeto de staging, com as senhas de `USER_EXPLORER_PASSWORD` e `SEED_ADMIN_USER_PASSWORD`; recusa produção ou outro projeto antes de qualquer escrita;
6. webhook do Coolify (`COOLIFY_WEBHOOK_SERVER_STG`), espera do deploy, conferência do SHA implantado e health `2xx` em `https://server-staging.stardust-app.com.br/health`. O `/health` do Server responde `503` quando qualquer dependência (Postgres, Redis, Inngest, Supabase Auth ou R2) está `DOWN`, então esse passo falha enquanto uma delas estiver fora; o `/live` só confirma que o processo está de pé.

O grupo de concorrência `stardust-web-staging` é compartilhado com o CD da Web e com o E2E de release, sem cancelamento, para que o seed nunca recarregue o banco durante o E2E. O workflow não depende de `PRODUCTION_RELEASES_PAUSED`. Nenhum passo toca produção.

---

## Dockerfiles

### Dockerfile.server

Multi-stage: `builder` (turbo prune) → `installer` (pnpm install + build) → `runner` (Node.js 22 Alpine). Variáveis de ambiente injetadas pelo Coolify em runtime via `process.env`. Não usa arquivo `.env`.

### Dockerfile.web

Multi-stage: `builder` (turbo prune) → `installer` (pnpm install + Next.js build com `output: 'standalone'`) → `runner` (Node.js 22 Alpine). Variáveis `NEXT_PUBLIC_*` e `MODE` precisam estar disponíveis em tempo de build (no Coolify, com Buildtime ligado). O `turbo.json` declara `MODE` em `env` da tarefa `build`: sem isso o Turbo remove a variável do build e `appModeSchema` assume `development`, o que faz o Web exigir um `NEXT_PUBLIC_CDN_URL` local e abortar o build.

### Dockerfile.backoffice

Multi-stage: `builder` (turbo prune) → `installer` (pnpm install + Vite build) → `runner` (Nginx Alpine servindo arquivos estáticos). Config do Nginx com `try_files` para fallback SPA.

### Dockerfile.crew

Multi-stage em Node 24 Debian bookworm-slim (a mesma libc nos estágios `build` e
`runner`, necessária para `.mastra/output/node_modules`): instala as dependências
pelos manifests dos workspaces, compila somente Crew e copia o output do Mastra e
as migrations geradas para o runtime não-root (usuário `node`). O `runner` define
`PLAYWRIGHT_BROWSERS_PATH=/ms-playwright` e instala o Chromium da revisão fixada
do `playwright-core` (`node ./node_modules/playwright-core/cli.js install
--with-deps chromium`) antes de `USER node`; o Chromium roda com sandbox ligado.
O `@playwright/mcp/cli.js` é resolvido pelo diretório do `package.json` do pacote,
porque o campo `exports` do pacote não expõe esse subpath. A imagem usa
`CREW_ENV=prod`, `CREW_HOST=0.0.0.0`, porta `4111` e health check local em `/health`.
As migrations do Crew são aplicadas no startup, conforme a exceção documentada
em `crew-app-rules.md`; o CD não executa migrations ou resets do Server.
O workflow de deploy é serializado, respeita o ambiente `production` e falha
se o commit implantado divergir do SHA solicitado ou se o banco não estiver
saudável. Configuração e recuperação: `apps/crew/README.md`.

Dependências do Crew para o `e2e-tester`, registradas como adições à stack aprovada
(todas com versão exata): `@mastra/mcp` (cliente MCP stdio), `@playwright/mcp`
(servidor Playwright MCP), `playwright-core` (login determinístico e Chromium
fixado, na versão exata de que `@playwright/mcp` depende) e `fflate` (zip do
trace sanitizado).

---

## Migrations

As migrations do banco de dados rodam **antes** do deploy, no job `migrate-database` do workflow `server-app-cd-coolify.yml`:

```
supabase link --project-ref <project-id>
supabase db push
```

O container do server **não** contém a Supabase CLI nem o `postgresql-client`. Migrations são responsabilidade exclusiva do CI/CD.

### Migrations posteriores à transição Drizzle

Depois da transição, o ledger `drizzle.__drizzle_migrations` pode ter mais de três linhas: as três primeiras são sempre as migrations da transição e as seguintes seguem o `meta/_journal.json`. O fluxo de cada release com migrations novas é:

1. `db:preflight --phase server-owned` no ambiente alvo (estado de transição exato ou prefixo mais journal aplicado);
2. `db:migrate --phase server-owned` no job de migrations do Server, antes do deploy, sob o advisory lock da transição;
3. `db:preflight --phase server-owned` novamente, confirmando que todas as entradas do journal estão no ledger e que não há caminho de acesso externo.

O rollback de acesso continua restrito ao estado de transição exato (três linhas).

#### Pré-condição de produção: trilha da galáxia

As migrations `0006`–`0008` (fatos de progresso, catálogo de dez planetas e remoção das tabelas de desbloqueio) zeram o progresso da trilha e removem tabelas. O CD do Server de produção continua bloqueado pela variable `PRODUCTION_RELEASES_PAUSED` até o release conjunto com a Web, e liberar exige um backup verificado do banco de produção antes de despausar. O Server de staging valida o mesmo caminho antes, sem depender dessa variable.

#### Passo de release: imagens dos planetas

O `scripts/seed-staging-assets.mjs` só escreve no bucket de staging. Antes do deploy da release que introduz a trilha, envie manualmente ao R2 de produção as dez imagens `planet-<id>-image.webp` listadas em `seed-catalog.json` (de `apps/server/src/database/seeders/assets/images/planets/`) para `images/planets/`, com `Content-Type: image/webp` e leitura pública, sem apagar nem alterar outros objetos.

#### Passo de release: vídeos do catálogo

A Web carrega os vídeos de `videos/planets` e `videos/galaxies` no storage. O `scripts/seed-staging-assets.mjs` só escreve no bucket de staging. Antes do deploy da release que introduz os vídeos, envie manualmente ao R2 de produção, com `Content-Type: video/mp4` e leitura pública, sem apagar nem alterar outros objetos (arquivos de `apps/server/src/database/seeders/assets/videos/`):

- `planets/planet-aurora-presentation.mp4` → `videos/planets/planet-aurora-presentation.mp4`;
- `provisional.mp4` → `videos/planets/planet-provisional-presentation.mp4`;
- `provisional.mp4` → `videos/galaxies/galaxy-provisional-closing.mp4`.

Trocar um vídeo provisório é enviar outro arquivo com o mesmo nome ou apontar a coluna do catálogo para um novo nome por migration.

#### Passo de release: animações das galáxias

A Web carrega as animações das galáxias de `lotties/galaxies/` no storage (R2 em staging e produção). Em staging, o `scripts/seed-staging-assets.mjs` envia a Lottie de cada animação do catálogo, lida da pasta com o nome da animação (não do slug) em `packages/studio/public/projects/galaxies/`. Em produção, antes do deploy da Web da release que introduz a Página de Galáxias, envie `logica-de-programacao.json` e `orientacao-a-objetos.json` (de `packages/studio/public/projects/galaxies/<nome da animação sem .json>/lottie.json`, a mesma pasta que o seed de staging usa) para `lotties/galaxies/` no R2, com `Content-Type: application/json` e leitura pública. A galáxia `galaxia-de-teste` existe apenas nos seeds local e de staging e não é enviada à produção.

Como a Web busca o JSON da Lottie de outra origem, o bucket do CDN precisa de uma regra de CORS que permita a origem da Web com `GET` e `HEAD`. Em staging, o bucket `stardust-bucket-staging` permite `https://web-staging.stardust-app.com.br`; sem ela, a Página de Galáxias não renderiza o mapa e o E2E de release bloqueia os requisitos que dependem dele.

---

## Serviços externos

| Serviço             | Uso                                   | Gerenciado por   |
| ------------------- | ------------------------------------- | ---------------- |
| Supabase            | Banco de dados, autenticação, storage | Supabase Cloud   |
| Inngest             | Filas e jobs assíncronos              | Inngest Cloud    |
| Resend / Amazon SES | Envio de emails transacionais         | SaaS             |
| Dropbox             | Armazenamento de backups              | Dropbox API      |
| Sentry              | Monitoramento de erros                | Sentry Cloud     |
| Discord             | Notificações de deploy                | Discord Webhooks |
| Cloudflare          | DNS e (futuro) CDN/DDoS protection    | Cloudflare       |
| Doop                | Fonte canônica do design, lida e editada pelo Doop MCP | Doop Cloud       |

### Ferramentas locais de autoria

| Ferramenta  | Uso                                                                                         | Execução                       |
| ----------- | ------------------------------------------------------------------------------------------- | ------------------------------ |
| HyperFrames | Produção dos vídeos pré-renderizados (`packages/motion-studio`), licença Apache-2.0          | CLI local e app desktop        |

O HyperFrames é dependência de desenvolvimento de `packages/motion-studio` e não entra
em nenhuma imagem de deploy. A renderização é local; o HyperFrames Cloud e o MCP
hospedado da HeyGen, cobrados por crédito, não foram adotados.

---

## Notas operacionais

- **Builds paralelos:** evitar na VPS KVM 2 (2 vCPU). Configurar concurrency nos workflows e no Coolify para serializar.
- **Swap:** 4 GB de swap configurado (`/swapfile`) para absorver picos de memória durante builds Docker.
- **Renovação VPS:** o preço promocional do KVM 2 (R$ 43,99/mês) renova a R$ 77,99/mês. Avaliar upgrade para KVM 4 se os builds ficarem lentos.
- **Proxy Cloudflare:** pode ser habilitado (nuvem laranja) após confirmar que todos os certificados Let's Encrypt foram gerados. Requer configurar SSL mode como **Full (Strict)** no Cloudflare.
- **Inngest:** após migração completa, atualizar as URLs de callback no painel do Inngest Cloud para os novos domínios.

## Transição aprovada: Drizzle e SSE (Issue #602)

O pipeline Supabase CLI acima é o legado. O destino da Issue #602 é aplicar migrations Drizzle pelo workflow Server; o container de runtime não executa migrations. Na primeira implantação, Server e Web são coordenados numa única manutenção com writers pausados, backup/restauração ensaiada, preflight, adoção, revogação de acesso direto, deploy das duas apps, smoke e reabertura. Um webhook Coolify aceito não prova que a revisão está servindo tráfego: o runbook deve verificar revisão implantada e saúde das apps antes da reabertura. Não há mecanismo de manutenção da aplicação verificado nesta autoria; o runbook opera pausa/reabertura pelos controles existentes do ambiente e registra sua execução, sem inventar endpoints de manutenção.

## Renomeação do painel administrativo

O código do painel agora fica em `apps/backoffice`, com workspace
`@stardust/backoffice` e `Dockerfile.backoffice`. O player de animações local
usa `packages/studio` e `@stardust/studio`.

No Coolify, o recurso existente do painel deve apontar para
`Dockerfile.backoffice`. O workflow mantém o secret `COOLIFY_WEBHOOK_STUDIO`
para continuar usando o webhook já configurado. O domínio público
`studio.stardust-app.com.br` e os nomes dos recursos implantados permanecem
como estão até uma migração explícita de infraestrutura.
