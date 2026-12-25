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

### Variáveis de ambiente

As variáveis são configuradas diretamente no Coolify, separadas por escopo:

**Web (Build + Runtime):** `NEXT_PUBLIC_WEB_APP_URL`, `NEXT_PUBLIC_SERVER_APP_URL`, `NEXT_PUBLIC_CDN_URL`, `NEXT_PUBLIC_DISCORD_CHANNEL_URL`, `GOOGLE_ANALYTICS_ID`

**Web (só Runtime):** `INNGEST_SIGNING_KEY`, `INNGEST_EVENT_KEY`

**Server (só Runtime):** `MODE`, `PORT`, `BASE_URL`, `STARDUST_WEB_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, `REDIS_URL`, `TRUSTED_PROXY_CIDRS`, `S3_ACCOUNT_ID`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `DROPBOX_REFRESH_TOKEN`, `DROPBOX_APP_KEY`, `DROPBOX_APP_SECRET`, `DISCORD_WEBHOOK_URL`, `SENTRY_DSN`, `ONBOARDING_RECEIPT_SECRET`, `GOD_ACCOUNT_IDS`, `PRODUCTION_INTEGRATIONS_OPTIONAL`, `STARDUST_ENVIRONMENT`

`STARDUST_ENVIRONMENT` define quais regras o Server aplica às operações do Backoffice
CLI: `production` (padrão) exige a senha do administrador para alterar, e `staging`
não exige. `MODE` não serve para isso, porque staging também roda com
`MODE=production`. Staging precisa de `STARDUST_ENVIRONMENT=staging` no Coolify; sem a
variável, staging passa a pedir a senha. Produção não precisa de configuração.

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

**Hermes (só Runtime):** serviço Docker Compose do Coolify, sem código no repositório,
com a imagem `nousresearch/hermes-agent:latest` (atualizada a cada restart ou redeploy) e
os dados no volume `kepler_data` (`/opt/data`). Variáveis: `API_SERVER_ENABLED=true`,
`API_SERVER_HOST=0.0.0.0`, `API_SERVER_PORT=8642`, `API_SERVER_KEY` e as credenciais do
dashboard (`HERMES_DASHBOARD_BASIC_AUTH_USERNAME`, `_PASSWORD` e `_SECRET`). O dashboard
é servido pelo próprio gateway na porta 9119 (`webapp.*` no `config.yaml` do volume).

Dois agentes atendem ao CI pela API de runs; a configuração de cada um (`SOUL.md`,
toolsets, modelo e credenciais) fica no volume, em `/opt/data/profiles/<agente>/`, fora
do repositório:

- `pr-reviewer` (`/p/pr-reviewer/v1/runs`): revisão de PRs, sem nenhuma ferramenta.
- `e2e-tester` (`/p/e2e-tester/v1/runs`): E2E de release na Web App de staging com o
  navegador Chromium do Hermes. Usa os toolsets `browser` e `terminal` (o `browser_exec`
  só é oferecido junto com o terminal) e entra com a conta Explorer pelo cofre de
  credenciais (`hermes -p e2e-tester vault add`), com o login ligado à origem
  `https://web-staging.stardust-app.com.br`: o cofre só preenche a senha nessa origem e
  ela nunca entra na conversa do modelo. Os demais toolsets ficam desabilitados, e o
  `security.website_blocklist` bloqueia o domínio de produção.

A API é pública, porque os runners do GitHub Actions não têm IPs fixos, e cada agente
tem a própria chave: as rotas `/p/<agente>/` aceitam somente o `API_SERVER_KEY` do `.env`
do agente (`/opt/data/profiles/<agente>/.env`), e a chave do Coolify vale só para as rotas
sem prefixo, do agente `default`. Um agente sem chave própria fica inacessível pela API.

Riscos aceitos:

- A chave do `pr-reviewer` é estática e, se vazar, permite disparar runs desse agente,
  com custo de modelo e possível injeção de prompt; como ele não tem ferramentas, o
  impacto se limita a isso.
- O `e2e-tester` lê conteúdo não confiável (o PRD do head e as páginas do staging) e tem
  terminal no container, como root e sem sandbox. Uma injeção de prompt bem-sucedida, ou
  o vazamento da sua chave, permite executar comandos no container, que guarda as
  credenciais de todos os agentes. O navegador não fica preso à origem do staging: o
  Hermes só oferece lista de bloqueio, e a restrição à origem é uma instrução do
  `SOUL.md`. É uma regressão em relação ao Crew, que travava a navegação no staging,
  expunha só uma lista fechada de ferramentas do navegador e não tinha terminal.
- A chave do Coolify abre o agente `default`, que também tem terminal, e não é usada
  pelo CI.

Mitigações: chaves longas e aleatórias (por exemplo `openssl rand -hex 32`), cada chave
de agente guardada somente no `.env` do agente e no secret correspondente do GitHub,
nenhuma chave em logs, o `pr-reviewer` sem ferramentas e o `e2e-tester` só com `browser`
e `terminal`. Pré-requisito pendente para reduzir esses riscos: rodar o terminal dos
agentes em sandbox (`terminal.backend: docker`) ou num container separado do gateway.

Rotação da chave de um agente (`pr-reviewer` ou `e2e-tester`; após suspeita de
vazamento ou periodicamente):

1. No terminal do container `hermes` (Coolify), gerar uma nova chave e substituir a linha
   `API_SERVER_KEY` em `/opt/data/profiles/<agente>/.env`.
2. Reiniciar o serviço `Herrmes` no Coolify e confirmar `GET /health` com HTTP 200 em
   `https://hermes-api.stardust-app.com.br/health`.
3. Atualizar o secret do repositório com o mesmo valor: `HERMES_API_KEY` para o
   `pr-reviewer` e `HERMES_E2E_TESTER_API_KEY` para o `e2e-tester`.
4. Confirmar que uma chamada com a chave antiga recebe HTTP 401 e reexecutar o workflow
   do agente (`Hermes PR review` de um PR aberto, ou `Hermes release E2E testing` do PR
   de release) para validar a nova chave.

Entre os passos 2 e 3 as execuções do agente falham com HTTP 401; reexecute os workflows
afetados depois da troca.

> As variáveis `NEXT_PUBLIC_*` e `VITE_*` precisam estar marcadas como **Available at Buildtime** no Coolify, pois são embutidas no bundle durante o build.

### Auto-deploy

| Serviço     | Auto-deploy            | Trigger real                                                                                           |
| ----------- | ---------------------- | ------------------------------------------------------------------------------------------------------ |
| web prod    | Desabilitado           | Workflow `Web app CD to Coolify`, após o `Server app CD` concluir com sucesso uma release, aciona o webhook com o mesmo commit |
| web staging | Habilitado             | Push em `main` (paths: `apps/web/**`, `packages/core/**`, `packages/validation/**`, `packages/lsp/**`) |
| server      | Desabilitado           | Workflow `Server app CD`, após o `Create release` concluir com sucesso o merge de um PR de release, que migra e aciona o webhook |
| server staging | Desabilitado no Coolify | Push relevante em `main` ou execução manual do workflow `Server app staging CD` (redeploy normal ou `initial_cutover`), que migra, envia as imagens, os vídeos e as Lotties, roda o seed e aciona o webhook |
| backoffice      | Habilitado             | Push em `main` (paths: `apps/backoffice/**`)                                                               |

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
| `backoffice-cli-ci.yaml`          | PR → `main` (paths backoffice-cli) | Arquitetura, lint, complexidade, tipos, testes com cobertura, build, pacote e execução fora do repositório |
| `server-app-production-cd.yml`    | `workflow_run` do `Create release` com sucesso ou `workflow_dispatch` (cutover inicial ou rollback de acesso) | Preflight → migrate → preflight → webhook Coolify → SHA e health; environment `production` |
| `server-app-staging-cd.yml`       | Push → `main` (paths server) ou `workflow_dispatch` (redeploy normal ou `initial_cutover`) | Preflight → migrate → preflight → imagens, vídeos e Lotties no R2 de staging → seed de staging → webhook Coolify → SHA e health; environment `staging`, grupo `stardust-web-staging` |
| `web-app-ci.yaml`                 | PR → `main` (paths web)      | Codecheck, typecheck, testes, build                                                          |
| `web-app-production-cd.yaml`      | `workflow_run` do `Server app CD` com sucesso | Baixa o commit da release implantado pelo Server → webhook Coolify → SHA e health; environment `production` |
| `web-app-staging-cd-coolify.yaml` | Push → `main` (paths web)    | Aciona webhook Coolify → notifica Discord                                                    |
| `pr-review.yaml`                  | PR → `main` (`pull_request_target`) | Aguarda os CIs aplicáveis, chama o agente `pr-reviewer` do Hermes e publica resumo e apontamentos inline; executa somente código do base confiável |
| `release-e2e-testing.yaml`        | PR de `release/vX.Y.Z` → `production` | Verifica staging e Hermes e testa os `RP-*` afetados de cada milestone com o agente `e2e-tester` do Hermes |
| `release.yaml`             | Merge do PR de release       | Confirma o `Hermes release E2E testing`, cria a tag e publica a GitHub Release               |

### Workflows E2E do GitHub Actions

O `release-e2e-testing.yaml` (workflow `Hermes release E2E testing`) é executado para
PRs de release de uma branch `release/vX.Y.Z` para `production`. O fluxo:

1. prova que o head da release pertence ao `main` e identifica os PRDs, milestones
   e `RP-*` afetados pelo PR;
2. verifica a disponibilidade da Web App de staging existente e do Hermes;
3. chama o agente `e2e-tester` do Hermes para cada milestone, com no máximo duas
   execuções simultâneas;
4. o agente planeja os casos de teste a partir do PRD e os executa no staging com o
   navegador Chromium do Hermes;
5. publica uma conclusão consolidada no PR e os resultados como artifacts do Actions.

O workflow `release.yaml` verifica a execução E2E correspondente antes de
criar a tag e publicar a GitHub Release. A publicação da release dispara o
deploy da Web App de produção via workflow de CD.

Os resultados textuais da validação são publicados no PR e guardados como artifacts do
Actions por 14 dias. As evidências são fatos observados, em texto: o Hermes não entrega
screenshots nem traces ao workflow.

Os scripts do caller (`scripts/prepare-release-e2e-manifest.mjs`,
`scripts/run-hermes-e2e-tester.mjs` e `scripts/publish-release-e2e-conclusion.mjs`) usam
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

O `release-e2e-testing.yaml` é acionado quando o PR é aberto, atualizado,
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
- verifica a saúde do staging e do Hermes (`GET /health`);
- publica o manifesto como artefato por 14 dias.

Se todos os PRs incluídos estiverem explicitamente classificados como
`Não aplicável`, a disponibilidade do staging ainda é validada, mas nenhuma
chamada ao Hermes é feita.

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
3. executa os casos em sequência no navegador Chromium do Hermes, mantendo a navegação
   na origem do staging (instrução do `SOUL.md`; o Hermes não trava a origem); casos
   `explorer` entram pelo cofre de credenciais, que só preenche a senha na origem do
   staging e não a expõe ao modelo;
4. devolve, como JSON em texto, veredito por caso e por requisito (`passou`,
   `não_aplicável`, `falhou`, `bloqueado`), evidências, categoria de causa e sugestão
   de correção, em pt-BR;
5. recebe uma solicitação de cancelamento (`POST /p/e2e-tester/v1/runs/:runId/stop`)
   se o job terminar antes de a execução chegar a um estado terminal.

O caller consulta o run a cada 10 segundos por até 80 minutos e então o cancela, e
valida a saída contra o manifesto (JSON, schema, cobertura exata dos requisitos,
`head_sha` e milestone). Qualquer falha gera um
`result.json` `bloqueado` com o motivo. O job termina com sucesso quando o milestone
passa o gate da release: `passou`, `não_aplicável` ou `bloqueado` com ao menos um
requisito `passou`. Um requisito `bloqueado` (o executor não conseguiu exercitá-lo)
não reprova a release, mas não conta como verificado; um milestone sem nenhum
requisito verificado, como o `result.json` de erro do sistema, continua reprovando.

#### 3. Conclusão do E2E

O job `conclusion` (`if: always()` condicionado à prova de ancestralidade)
consolida os resultados da matriz em um comentário no PR com o marcador
`<!-- crew-release-e2e-conclusion -->` (nome mantido para atualizar comentários
anteriores à troca pelo Hermes), incluindo o SHA-alvo, o ambiente, a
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
4. procura a execução mais recente de `Hermes release E2E testing` para o SHA e
   PR exatos e exige status `completed` com conclusão `success`;
5. cria ou valida uma tag anotada `vX.Y.Z` apontando para o commit de merge;
6. cria ou valida a GitHub Release correspondente, usando o corpo do PR como
   release notes;
7. publica no PR os links para a tag, a GitHub Release e os deploys.

Quando o `release.yaml` (`Create release`) conclui com sucesso, o
`server-app-production-cd.yml` faz checkout de `production`, exige uma tag `v*` nesse
commit, migra o banco e implanta o Server; só se ele concluir com sucesso o
`web-app-production-cd.yaml` implanta a Web no mesmo commit, que recebe do Server por
artifact. Uma falha na validação da release ou no Server interrompe a cadeia antes da
Web. A GitHub Release não dispara deploys, porque é criada com o `GITHUB_TOKEN`, cujos
eventos não iniciam outros workflows. As aplicações de produção do
Server e da Web no Coolify devem construir a branch `production`, porque cada
deploy confere que o Coolify construiu o commit da release. Merges em `main` não
chegam à produção. O deploy da Web App pode ser acompanhado pelos
workflows do GitHub Actions e pelo painel do Coolify.

### GitHub Secrets necessários

| Secret                          | Uso                                                                |
| ------------------------------- | ------------------------------------------------------------------ |
| `COOLIFY_API_TOKEN`             | Autenticação na API do Coolify                                     |
| `COOLIFY_WEBHOOK_SERVER_PROD`   | Webhook do serviço stardust-server                                 |
| `COOLIFY_WEBHOOK_WEB_PROD`      | Webhook do serviço stardust-web                                    |
| `COOLIFY_WEBHOOK_WEB_STG`       | Webhook do CD normal de `stardust-web-staging` (não usado pelo release E2E) |
| `COOLIFY_WEBHOOK_SERVER_STG`    | Webhook do CD do `stardust-server-staging` (environment `staging`) |
| `SERVER_TEST_ENV`               | Conteúdo do `.env.testing` do server (para CI)                     |
| `WEB_DEV_ENV`                   | Conteúdo do `.env` de dev do web (para CI)                         |
| `WEB_TEST_ENV`                  | Conteúdo do `.env.test` do web (para CI)                           |
| `DISCORD_WEBHOOK_URL`           | Notificações de deploy no Discord                                  |
| `DATABASE_URL` (environment `staging`) | Conexão do projeto Supabase de staging (`rxffdkvohnabhaicsakw`) usada por migrations e seed |
| `DATABASE_URL` (environment `production`) | Conexão do projeto Supabase de produção (`oofacaphsxarurlefvbz`) usada pelo `db:preflight` e pelas migrations do `Server app CD`. Não existe `DATABASE_URL` no nível do repositório: cada workflow lê o do seu environment |
| `S3_ACCOUNT_ID`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (environment `staging`) | Credenciais do R2 de staging, usadas só por `scripts/seed-staging-assets.mjs`; o bucket (`stardust-bucket-staging`) é fixado no script |
| `CDN_URL` (variável do environment `staging`) | URL pública (HTTPS) do CDN de staging, usada pelo `scripts/seed-staging-assets.mjs` para confirmar a leitura pública de cada arquivo enviado. O environment `production` tem a sua `CDN_URL`, ainda sem workflow que a leia |
| `EXPLORER_USER_PASSWORD`, `ADMIN_USER_PASSWORD` (environment `staging`) | Senhas das duas contas de demonstração do seed de staging |
| `HERMES_API_URL`               | URL base HTTPS da API do Hermes (`https://hermes-api.stardust-app.com.br`), sem o path do agente |
| `HERMES_API_KEY`               | Chave do agente `pr-reviewer` na API do Hermes (o `API_SERVER_KEY` de `/opt/data/profiles/pr-reviewer/.env`, não a chave do Coolify) |
| `HERMES_E2E_TESTER_API_KEY`    | Chave do agente `e2e-tester` na API do Hermes (o `API_SERVER_KEY` de `/opt/data/profiles/e2e-tester/.env`) |

A senha da conta Explorer de staging fica no cofre do agente `e2e-tester` do Hermes,
com o mesmo valor do secret `EXPLORER_USER_PASSWORD` do environment `staging` lido
pelo seed; ao trocar um, troque o outro.

Remoção pendente, a fazer depois do merge: os secrets do Crew (`CREW_API_URL`,
`PR_REVIEWER_API_KEY`, `E2E_TESTER_API_KEY` e `COOLIFY_WEBHOOK_CREW_PROD`) e os do E2E
anterior ao Crew (URL da API, chave do perfil e as duas credenciais da GitHub App de
publicação) ainda precisam ser removidos do GitHub, e a aplicação Crew e seu
PostgreSQL, do Coolify.

### Server de staging

O Server de staging roda com `MODE=production` (o schema de `apps/server/src/constants/env.ts` só aceita `development`, `production` e `test`) e com `STARDUST_ENVIRONMENT=staging` (regras de staging do Backoffice CLI) e `PRODUCTION_INTEGRATIONS_OPTIONAL=true`, que dispensa `SENTRY_DSN`, `POSTHOG_*` e `DROPBOX_*`: sem eles o Server só registra um aviso ou ignora o envio. A flag nunca deve ser definida em produção; `TRUSTED_PROXY_CIDRS`, `S3_*` e as demais variáveis obrigatórias continuam exigidas.

O workflow `server-app-staging-cd.yml` (`Server app staging CD`) roda no environment `staging` a cada push em `main` que toque `apps/server/**`, `packages/core/**`, `packages/validation/**`, o próprio workflow ou `scripts/seed-staging-assets.mjs`, e manualmente: sem `initial_cutover`, a execução manual é um redeploy normal, igual ao de um push; com `initial_cutover`, usado uma única vez, em um banco legado adota o baseline `legacy` e aplica as migrations na fase `adopted`. Um banco vazio (sem objetos de aplicação e sem ledger, como o de um projeto Supabase novo) é detectado por `db:preflight --phase empty` e recebe as migrations do zero, sem adoção, tanto em push quanto em `initial_cutover`; o projeto novo precisa ter as extensões `pgaudit` (schema `extensions`) e `unaccent` (schema `public`) instaladas antes (o `vector` não é mais exigido; um banco legado que o tenha deve removê-lo com `DROP EXTENSION vector` antes da adoção). O projeto de staging é o ambiente `dev` dos scripts de banco (`--environment dev`). Pushes e execuções manuais sem `initial_cutover` exigem o estado `server-owned`. A ordem dos passos é:

1. `db:preflight --phase empty` (detecta banco vazio); se não estiver vazio, `db:preflight` (`server-owned`; no `initial_cutover`, `legacy` seguido de `db:adopt`);
2. `db:migrate`;
3. `db:preflight` (`server-owned`);
4. `node scripts/seed-staging-assets.mjs`: envia as dez imagens `images/planets/planet-<id>-image.webp`, os três vídeos do catálogo (`videos/planets/` e `videos/galaxies/`) as Lotties das galáxias (`lotties/galaxies/<animation>`) e as Lotties das histórias (`lotties/story/<arquivo>`, uma por arquivo distinto de bloco `lottie` ou de cena `lottie` de questão do catálogo) ao R2 de staging, com `Content-Type: image/webp`, `video/mp4` ou `application/json` e `CacheControl: no-cache`, confirma a leitura pública de cada uma em `CDN_URL` e nunca lista, apaga nem altera policy de nenhum objeto; escreve sempre em `stardust-bucket-staging`, fixado no script e não lido do ambiente; recusa antes de qualquer chamada ao R2 se faltarem credenciais ou se `MODE=production`;
5. `pnpm --filter @stardust/server run db:seed:staging`: recarrega o catálogo, as contas de demonstração e o progresso do Explorer de staging (trilha parcial em `logica-de-programacao` e `galaxia-de-teste` com todas as estrelas concluídas, para o E2E de release) só no projeto de staging, com as senhas de `EXPLORER_USER_PASSWORD` e `ADMIN_USER_PASSWORD`; recusa produção ou outro projeto antes de qualquer escrita;
6. webhook do Coolify (`COOLIFY_WEBHOOK_SERVER_STG`), espera do deploy, conferência do SHA implantado e health `2xx` em `https://server-staging.stardust-app.com.br/health`. O `/health` do Server responde `503` quando qualquer dependência (Postgres, Redis, Inngest, Supabase Auth ou R2) está `DOWN`, então esse passo falha enquanto uma delas estiver fora; o `/live` só confirma que o processo está de pé.

O grupo de concorrência `stardust-web-staging` é compartilhado com o CD da Web e com o E2E de release, sem cancelamento, para que o seed nunca recarregue o banco durante o E2E. Nenhum passo toca produção.

---

## Dockerfiles

### Dockerfile.server

Multi-stage: `builder` (turbo prune) → `installer` (pnpm install + build) → `runner` (Node.js 22 Alpine). Variáveis de ambiente injetadas pelo Coolify em runtime via `process.env`. Não usa arquivo `.env`.

### Dockerfile.web

Multi-stage: `builder` (turbo prune) → `installer` (pnpm install + Next.js build com `output: 'standalone'`) → `runner` (Node.js 22 Alpine). Variáveis `NEXT_PUBLIC_*` e `MODE` precisam estar disponíveis em tempo de build (no Coolify, com Buildtime ligado). O `turbo.json` declara `MODE` em `env` da tarefa `build`: sem isso o Turbo remove a variável do build e `appModeSchema` assume `development`, o que faz o Web exigir um `NEXT_PUBLIC_CDN_URL` local e abortar o build.

O health check da Web é `GET /api/health`, que fica fora do middleware de autenticação. A rota consulta o `/health` do Server (`NEXT_PUBLIC_STARDUST_SERVER_URL`) com timeout de 5 s e responde `200` só quando ele responde `2xx`; caso contrário, responde `503`. O resultado do Server fica em cache por 5 s em cada instância da Web, e requisições simultâneas compartilham a mesma consulta, para que chamadas repetidas à rota pública não multipliquem a carga no `/health` do Server. A Web depende do Server, então ela só é considerada saudável quando o Server também está. A variable `WEB_PROD_HEALTH_URL` do environment `Production` deve apontar para essa rota.

### Dockerfile.backoffice

Multi-stage: `builder` (turbo prune) → `installer` (pnpm install + Vite build) → `runner` (Nginx Alpine servindo arquivos estáticos). Config do Nginx com `try_files` para fallback SPA.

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

As migrations `0006`–`0008` (fatos de progresso, catálogo de dez planetas e remoção das tabelas de desbloqueio) zeram o progresso da trilha e removem tabelas. Elas chegam à produção no release conjunto com a Web, e o merge desse PR de release exige antes um backup verificado do banco de produção. O Server de staging valida o mesmo caminho antes.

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

#### Passo de release: animações das histórias

A Web carrega as animações dos blocos `lottie` das histórias e das cenas das questões de execução de blocos de `lotties/story/` no storage. Um Server ou uma Web que não conhece o tipo `lottie` lança erro ao ler a história, por isso conteúdo com `lottie` só entra em um ambiente depois que o Server **e** a Web desse ambiente publicam o suporte. Em produção, envie antes cada arquivo (de `packages/studio/public/projects/story/<arquivo sem .json>/lottie.json`) para `lotties/story/` no R2, com `Content-Type: application/json` e leitura pública. Voltar o Server ou a Web a uma versão sem o suporte exige retirar antes os blocos `lottie` do conteúdo.

Staging é a exceção aceita: o CD do Server envia o arquivo e recarrega o catálogo antes de publicar o Server, e a Web sai por outro workflow. Do seed até os dois estarem no ar, a história `logica-de-programacao` de staging falha; o E2E de release só deve rodar depois disso. Mudanças apenas em `packages/studio/**` não disparam o CD do Server: para trocar só o arquivo, execute o workflow manualmente.

---

## Dependências da Web

- `blockly` 13 (`apps/web`): editor dos exemplos e das questões de programação em blocos da lição. Usado só no cliente e carregado apenas quando a história tem blocos; a geração de Delégua e a avaliação ficam no Core.

## Dependências da ferramenta de linha de comando

- `axios` 1 (`apps/backoffice-cli`): pedidos HTTP ao Server, a mesma biblioteca usada pelo Server e pelo Studio. Não segue redirecionamentos nem usa o proxy do ambiente.
- `commander` 14 (`apps/backoffice-cli`): leitura de comandos e opções e geração da ajuda. O pacote instalável é um único arquivo, com todas as dependências embutidas, e não é publicado em nenhum registro nem entra em imagem de deploy. Instalação: `pnpm run install:backoffice-cli`.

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
