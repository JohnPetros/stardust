# Tooling

Execute os comandos a partir da raiz para aproveitar o Turbo e o cache. Durante
a implementação, use `--filter` ou `-w` para limitar o feedback ao workspace
alterado; antes do PR, valide o escopo integrado.

Os scripts auxiliares do projeto são módulos ES e devem ser executados com
Node.js:

```bash
node ./scripts/setup-project.mjs
node ./scripts/create-worktree.mjs feature/exemplo
node ./scripts/sync-agents.mjs
```

O script `setup-project.mjs` configura as skills, os comandos e a configuração
MCP do projeto. As skills de terceiros são restauradas de `skills-lock.json`
por `install-skills.mjs` (`pnpm dlx skills@1.8.1 install --frozen-lockfile`); para
adicionar ou remover uma skill, use `pnpm dlx skills add` ou `remove`, que
atualizam o lock. O lock fixa a origem e o `computedHash` do conteúdo de cada
skill, e o modo `--frozen-lockfile` recalcula esse hash e falha quando o conteúdo
baixado difere; por isso a versão da CLI fica fixada no script. Revise toda
alteração de `skills-lock.json` no PR como uma mudança de dependência. Os scripts de exportação de ambiente imprimem atribuições para
o shell atual; carregue-as com `eval`:

```bash
eval "$(node ./scripts/export-backoffice-app-e2e-env.mjs)"
eval "$(node ./scripts/export-web-app-e2e-env.mjs)"
```

## Scripts de qualidade

| Script                               | Ferramenta              | Comportamento                                                                                      |
| ------------------------------------ | ----------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm run format`                    | Biome                   | formata e escreve arquivos                                                                         |
| `pnpm run check:changed`             | Node.js                 | verifica só o que mudou desde o ponto em que o branch saiu de `origin/main`                        |
| `pnpm run check:code`                | Biome                   | lint/check read-only                                                                               |
| `pnpm run check:types`               | TypeScript              | typecheck sem emissão                                                                              |
| `pnpm run check:architecture`        | dependency-cruiser      | valida dependências entre camadas/apps                                                             |
| `pnpm run check:complexity`          | CodeMultiVitals         | falha quando a mudança leva uma função acima de um limite de erro ou piora uma que já estava acima |
| `pnpm run test:unit`                 | Jest/Vitest             | executa testes unitários por workspace                                                             |
| `pnpm run test:integration`          | Jest/Playwright         | executa as integrações declaradas pelos workspaces                                                 |
| `pnpm run check:spec-implementation` | Node.js                 | valida o mapa `Path \| Change \| ...` da Spec contra Git e filesystem e valida o `plan.md` da Spec |
| `pnpm run check:web-quality`         | Lighthouse + Playwright | gera o build da Web, serve, mede e exige o mínimo de cada métrica                                  |

Exemplos de ciclo curto:

```bash
pnpm run format --filter=@stardust/core
pnpm run check:code --filter=@stardust/core
pnpm run check:types --filter=@stardust/core
pnpm --filter @stardust/core run test:unit <arquivos-de-teste>
```

## Execução local escopada

Esta seção é a fonte das verificações aplicáveis a uma mudança: as Specs e os workflows de
implementação derivam dela quais checks rodar, quando e em que forma de comando.

As suítes completas não são o padrão local. Execute só as verificações que o escopo da
alteração exige: o comportamento da Spec, as fronteiras de produção alteradas e os
consumidores diretamente afetados. O comando da seção
[Verificação do que mudou](#verificação-do-que-mudou) aplica a parte automática
dessa seleção. Determine o impacto pelo diff e pelas dependências
reais, não por arquivos de nome parecido nem pelo fato de um app ter sido tocado. Uma
mudança de apresentação na Web não exige testes do Server; uma mudança no Server sem
efeito observável no navegador não exige testes de browser. Contratos compartilhados
acrescentam os testes dos consumidores realmente afetados, não todos os módulos.

| Verificação                 | Durante a implementação                                                                                                                                                                                                              | Verificação integrada                                                                                                                                                                                                                 | Após correção                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Unit/componente             | Rode os arquivos de teste afetados conforme o comportamento ficar coerente.                                                                                                                                                          | Confirme os resultados do comportamento no escopo e dos consumidores afetados.                                                                                                                                                        | Rerrode os arquivos que falharam ou foram invalidados.              |
| Integração do Server        | Escreva as asserções de fronteira; use feedback unit e estático durante a construção.                                                                                                                                                | Agrupe os arquivos de controller, rota ou migration afetados depois da integração, com fixtures descartáveis.                                                                                                                         | Rerrode a seleção afetada em sequência.                             |
| Integração Web (Playwright) | Escreva os cenários de rota ou jornada afetados; use feedback de componente e estático durante a construção.                                                                                                                         | Rode somente os arquivos de cenário afetados.                                                                                                                                                                                         | Rerrode os cenários afetados.                                       |
| Tipos                       | Verifique depois de mudar tipos públicos, schemas, assinaturas ou consumidores.                                                                                                                                                      | Rode o typecheck dos workspaces afetados e dos consumidores, com a configuração real.                                                                                                                                                 | Rerrode os projetos produtor e consumidor impactados.               |
| Lint                        | `check:code` no workspace alterado, sem escrita.                                                                                                                                                                                     | Confirme o lint do escopo.                                                                                                                                                                                                            | Reverifique os paths editados.                                      |
| Complexidade                | `pnpm --filter @stardust/<workspace> run check:complexity` quando a lógica alterada puder aumentar a complexidade e sempre que criar ou extrair um arquivo de código novo, inclusive Views (limite de erro de 70 linhas por função). | Rode `check:complexity` em cada workspace afetado antes de publicar: ele compara a mudança com o merge base de `origin/main`. Registre o resultado, os avisos novos e os limites.                                                     | Reverifique a lógica alterada; nunca relaxe os limites para passar. |
| Arquitetura e build         | `check:architecture` quando dependências, exports ou composição mudarem.                                                                                                                                                             | Rode os gates exigidos; o build ocorre na verificação integrada, não a cada edição.                                                                                                                                                   | Rerrode os gates cujas entradas ou afirmações mudaram.              |
| Qualidade web               | Quando a mudança alterar a composição, os assets ou o carregamento de uma rota de página da Web, inclua ou mantenha a rota em `scripts/web-quality.config.json`, com os mínimos de cada preset.                                      | Com o Server local em execução, rode `pnpm run check:web-quality --route <nome>` (faz build e serve); rotas com `auth: true` usam `--seed`. Se a rota já existia, meça-a antes da mudança para separar regressão de dívida anterior. | Rerrode a rota afetada.                                             |

A integração é um checkpoint, não um ritual por edição. Agrupe as seleções relacionadas
do Server para reaproveitar o setup das fixtures e serialize os comandos que usam
containers, para que processos independentes não disputem portas e serviços. Checks
read-only independentes podem rodar em paralelo quando não competem por recursos; geração,
builds dependentes e a validação das suas saídas permanecem sequenciais.

Use estas formas de comando com caminhos de arquivo verificados no código. Os caminhos são
relativos ao workspace. Filtros por nome exigem nomes verificados no código; evite globs
amplos ou buscas por palavra-chave que incluam testes alheios.

| Fronteira                            | Diretório | Forma do comando                                                                                                                  |
| ------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Unit (Core, Server e demais apps)    | Raiz      | `pnpm --filter @stardust/<workspace> run test:unit -- <arquivos-de-teste>`                                                        |
| Rotas Hono do Server                 | Raiz      | `pnpm --filter @stardust/server run test:hono <arquivos-de-teste>`, depois de `pnpm --filter @stardust/server run db:test`        |
| Integração do Server (todas)         | Raiz      | `pnpm --filter @stardust/server run test:integration <arquivos-de-teste>`, depois de `pnpm --filter @stardust/server run db:test` |
| Integração da Web                    | Raiz      | `pnpm --filter @stardust/web run test:integration <arquivos-de-teste>`                                                            |

Os scripts completos (`test:unit`, `test:integration`, `test:coverage` e `check:coverage`)
são comandos disponíveis, não um checklist local obrigatório. Amplie a seleção só quando o
impacto demonstrado abranger a suíte, por exemplo tokens e componentes compartilhados da
Web, contratos do Core, composição global do Server, ou rota, sessão e layout raiz com
várias jornadas, ou quando o usuário pedir a medição. Registre a dependência e o motivo.

O CI executa de forma independente, para cada PR, os jobs de arquitetura, lint, complexidade,
tipos, testes com cobertura e ratchet, integração e build de cada app ou pacote, e é a prova
das suítes completas. Os testes locais escopados e o ratchet de cobertura não o substituem.
Uma seleção vazia ou ignorada não passa só porque o comando terminou com sucesso: confirme a
contagem de testes e o resultado. Registre no `evaluation.md` os arquivos e cenários, os
comandos executados, as contagens, o resultado e o candidato avaliado, mantendo separados
os resultados de unit, integração do Server e integração da Web.

Os limites do dependency-cruiser ficam em `.dependency-cruiser.cjs`. Altere essa
configuração somente para representar limites legítimos, nunca para ocultar uma
regressão.

## Verificação do que mudou

`pnpm run check:changed` reúne em um comando as verificações locais desta seção
para o que mudou desde o ponto em que o branch saiu de `origin/main`, incluindo
alterações não commitadas e arquivos não rastreados. Ele não roda uma suíte
inteira nem substitui o CI.

```bash
git fetch origin
pnpm run check:changed --dry-run
pnpm run check:changed
```

| Verificação                    | O que entra                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Lint                           | Arquivos alterados dentro dos caminhos do `check:code` de cada workspace.                                                 |
| Complexidade                   | Gate sobre a mudança, quando há código alterado em um workspace com o gate.                                               |
| Tipos                          | Workspaces alterados e, quando muda algo além de testes, os consumidores.                                                 |
| Arquitetura                    | `check:architecture` da raiz para Core, Server, Web, Backoffice e Backoffice CLI.                                         |
| Integridade e scripts          | `check:test-integrity` quando um teste muda, e o teste de mesmo nome de cada script alterado.                             |
| Testes                         | Testes alterados, os de mesmo nome e os que importam os arquivos alterados (Jest). No LSP, só os dois primeiros.          |
| Cobertura das linhas alteradas | Core, Server e Web, medida sobre os testes selecionados.                                                                  |
| Playwright                     | Apenas os cenários alterados ou informados.                                                                               |
| Mutação                        | Casos de uso do Core alterados, e todos os do módulo quando um teste deles muda.                                          |

Opções:

- `--base <ref>` troca o ponto de comparação;
- `--tests <arquivos>` acrescenta testes, com caminhos relativos à raiz;
- `--integration` inclui os testes de integração do Server;
- `--dry-run` lista as verificações e os testes selecionados sem executá-los.

Limites da seleção:

- quando mais de **40** arquivos de teste importam as mudanças de um workspace,
  rodam só os alterados, os de mesmo nome e os informados. Sem `--tests` para o
  workspace, a execução fica incompleta; com `--tests`, a cobertura é medida
  sobre essa seleção;
- os testes dos consumidores de um pacote não são selecionados; informe os
  afetados com `--tests`;
- os testes de integração do Server limpam o banco local. Eles só rodam com
  `--integration` e Docker ativo, depois de `db:test`, em série e junto dos
  unitários. A cobertura local do Server conta apenas os testes selecionados,
  enquanto o CI soma toda a integração;
- testes de scripts que exigem banco não rodam;
- quando o pacote LSP muda ou não tem build, ele é compilado antes dos testes dos
  apps.

```bash
pnpm --filter @stardust/server run db:test
pnpm run check:changed --integration --tests apps/server/src/tests/hono/routes/auth/SignInRoute.test.ts
```

O resumo marca cada verificação como `PASS`, `FAIL`, `SKIPPED` ou `REVIEW`. A
mutação termina em `REVIEW`, porque o gate compara dois lados: confira os scores
por arquivo com o [Gate de mutação](#gate-de-mutação). O código de saída é `1`
quando algo falha, `2` quando alguma verificação foi pulada e `0` nos demais
casos. Uma verificação pulada não conta como aprovada, e as notas impressas ao
final indicam o que ainda precisa ser escolhido manualmente.

## Gate de complexidade

O CodeMultiVitals é fixado no `package.json` da raiz e no lockfile.
`.code-multivitals.json` define os limites de aviso e de erro para complexidade
ciclomática, complexidade cognitiva, tamanho de função, profundidade de
aninhamento e volume de Halstead; um valor acima do limite atinge aquele nível.
`scripts/check-complexity.mjs` mede o código de produção com o analisador do
CodeMultiVitals, excluindo testes, `routeTree.gen.ts` e os tipos gerados do
Supabase.

O gate julga a mudança, não a base inteira. Ele mede cada arquivo alterado no
branch de destino e na mudança, na mesma execução, sem baseline versionado. As
funções são pareadas por arquivo e nome, nunca por número de linha, e a detecção
de rename do Git acompanha arquivos movidos. Cada métrica é então comparada:

| Função e métrica no branch de destino                                         | Resultado bloqueante                     |
| ----------------------------------------------------------------------------- | ---------------------------------------- |
| Função nova                                                                   | Qualquer métrica acima do limite de erro |
| Métrica no limite de erro ou abaixo dele                                      | Passa a ficar acima do limite de erro    |
| Complexidade ciclomática, cognitiva ou aninhamento já acima do limite de erro | Qualquer aumento                         |
| Tamanho de função ou volume de Halstead já acima do limite de erro            | Aumento maior que 10%                    |

Avisos não bloqueiam: a saída lista as métricas que passaram a ficar em nível de
aviso. O índice de manutenibilidade e a detecção de clones não fazem parte do
gate. Complexidade ciclomática e tamanho de função incluem as funções aninhadas,
então um novo handler com desvio dentro de um hook ou componente React também
aumenta a complexidade da função externa.

Atualize `origin` com `git fetch origin` e rode o gate em todos os workspaces ou
em um só:

```bash
pnpm run check:complexity
pnpm --filter @stardust/core run check:complexity
pnpm --filter @stardust/core run check:complexity --base <git-ref> --head <git-ref>
```

Sem `--head`, a comparação é entre a árvore de trabalho, incluindo arquivos não
rastreados, e o ponto em que o branch saiu de `origin/main`. Use `--base` para
comparar com outro branch. Um código de saída diferente de zero é um check
reprovado, nunca uma limitação aceita. Corrija os resultados bloqueantes
refatorando; nunca relaxe os limites para passar.

Limites da comparação:

- uma função renomeada ou movida para outro arquivo conta como nova;
- um arquivo cujo rename o Git não reconhece conta como novo; renomeie arquivos
  versionados com `git mv`;
- métricas de tamanho ainda podem crescer até 10% a cada PR, sem teto cumulativo;
- funções com o mesmo nome em um arquivo são pareadas pelas medidas mais
  próximas;
- o analisador lê todo arquivo como TSX e o gate falha em um arquivo alterado que
  não consiga ler, como uma arrow genérica `<T>() => {}` em `.ts`; escreva
  `<T,>() => {}`.

No CI, Core, Server, Web, Backoffice e Backoffice CLI têm o job `check-code-complexity`, e o
workflow `Packages complexity CI` roda o mesmo job para `email`, `lsp` e
`validation`. Cada job roda os testes do checker, executa o gate contra o branch
de destino (`--base HEAD^1`) e grava o resultado no resumo do job. Quando há
resultado bloqueante, aviso novo ou uma mudança que não pôde ser medida, o job
também comenta no PR com `scripts/comment-complexity-report.mjs`. Cada workspace
mantém um único comentário, atualizado nas execuções seguintes, inclusive para
`PASS`. Um PR sem nada a reportar não recebe comentário, e PRs de forks não são
comentados. `--output <path>` grava o relatório publicado no comentário.

## Gates de cobertura

A cobertura tem dois gates no CI: os pisos por workspace e a cobertura das linhas
alteradas.

### Pisos por workspace

`coverage-baseline.json` guarda o piso de linhas, statements, funções e branches
de Core, Server, Backoffice, Backoffice CLI e Web. `pnpm run check:coverage <workspace>` falha
quando qualquer métrica fica abaixo dele. Os pisos ficam cerca de um ponto abaixo
dos últimos resultados do CI, para absorver pequenas variações. Eleve-os quando os
resultados subirem e nunca os reduza para uma mudança passar. O Backoffice mantém
o piso anterior onde um ponto de margem o reduziria.

O Core e a Web já relatavam os arquivos de produção que nenhum teste importa. O
Server também os inclui, para que um arquivo sem teste apareça com `0%`. Ficam
fora do relatório do Server os testes, fakers, declarações, barrels `index.ts`,
pastas `types/`, `database/drizzle/DatabaseAccess.ts` e o seed de
desenvolvimento (`database/seed.ts` e `database/seeders/`). O provider V8 do
Server conta como não cobertas todas as linhas de um arquivo que nenhum teste
carrega, inclusive comentários, e todas as linhas de um arquivo só de tipos:
mantenha tipos puros em pastas `types/`. O adapter legado `database/supabase`
continua medido.

### Cobertura das linhas alteradas

Em PRs, os jobs de testes de Core, Server e Web também exigem a cobertura das
linhas alteradas. `scripts/check-changed-coverage.mjs` cruza o relatório LCOV do
workspace com as linhas que o PR adiciona ou modifica em `src/` e exige ao menos
**80% das linhas executáveis** e **70% das branches** nessas linhas. Arquivos
excluídos do relatório não são medidos, e uma mudança sem linhas executáveis
passa. Backoffice e os demais pacotes não têm esse gate.

A cobertura da Web vem apenas do Jest: cenários Playwright não contam. No Server
ela combina testes unitários e de integração, a partir do relatório consolidado
por `test:coverage:merge`.

Cada job de testes grava no resumo as métricas, os pisos e as linhas sem
cobertura e envia o resumo e o LCOV como artifact por 14 dias. O comentário de
cada workspace no PR é publicado pelo job `coverage-comment`, com
`scripts/comment-coverage-report.mjs`: só esse job tem `pull-requests: write` e
ele não instala dependências. PRs de forks não são comentados.

Para reproduzir o gate depois de gerar a cobertura de um workspace:

```bash
node scripts/check-changed-coverage.mjs core packages/core/coverage/lcov.info --base "$(git merge-base origin/main HEAD)" --working-tree
```

`--working-tree` também mede linhas não commitadas e arquivos não rastreados.
Cobertura complementa as asserções de comportamento; sozinha, não prova
aceitação, autorização, falhas ou persistência.

## Gate de mutação

Em PRs que tocam o Core, o workflow `Core mutation CI` roda testes de mutação com
o Stryker e o runner do Jest. O Stryker introduz pequenos defeitos no código e
roda os testes relacionados; um defeito que nenhum teste detecta mostra uma
asserção fraca ou ausente. Os alvos são apenas os casos de uso,
`packages/core/src/<módulo>/use-cases/*.ts`, sem o `index.ts`. Web, Server e os
demais pacotes não têm esse gate. O Core declara o `jest-environment-node` na
mesma versão do seu Jest, porque o runner do Stryker o carrega a partir do pacote.

Os testes de casos de uso devem fixar os valores dos quais o resultado depende.
Um valor aleatório do faker faz o score variar entre execuções.

O score divide os mutantes detectados (`Killed` e `Timeout`) por todos, exceto
`Ignored`, `RuntimeError` e `CompileError`. Mutantes sem cobertura contam contra
o score.

| Caso                                              | Exigência                                           |
| ------------------------------------------------- | --------------------------------------------------- |
| Módulo                                            | Ao menos **70%**; já abaixo disso, não pode cair    |
| Arquivo novo                                      | Ao menos **70%**                                    |
| Arquivo alterado que estava com 70% ou mais       | Ao menos **70%**                                    |
| Arquivo alterado que estava abaixo de 70%         | Não pode cair, ou deve atingir 70%                  |
| Arquivo não alterado                              | Não pode cair                                       |

Os scores são comparados com o branch de destino, sem arredondamento. Um arquivo
sem mutantes passa. Um relatório ou arquivo ausente reprova. Renomear um caso de
uso conta como arquivo novo.

O CI mede o branch de destino e o merge do PR em quatro partes cada. O branch de
destino usa os próprios fontes, testes, configuração do Jest e dependências, e
recebe apenas as versões do PR para o Stryker e o `jest-environment-node`, além do
harness (`stryker.config.mjs`, `scripts/test-mutation.mjs` e
`scripts/mutation-targets.mjs`). O job `Mutation score` aplica o gate com
`scripts/check-mutation-score.mjs`, grava o resultado no resumo e envia a tabela
por arquivo no artifact `core-mutation-score`. O job `mutation-comment`, o único
com `pull-requests: write`, publica no PR a tabela por módulo e os arquivos
reprovados. PRs de forks não são comentados.

Para rodar localmente:

```bash
pnpm --filter @stardust/core run test:mutation --files src/ranking/use-cases/GetRankingUseCase.ts
```

Sem argumentos, o comando seleciona os casos de uso alterados desde o ponto em
que o branch saiu de `origin/main` e todos os do módulo quando um teste de caso de
uso muda. Mudanças em configuração compartilhada exigem `--files` ou `--all`, e
`--base <ref>` troca o ponto de comparação. `--shard N/M` requer `--all` e
`--dry-run` apenas lista o escopo. Uma seleção vazia falha. Os relatórios HTML e
JSON ficam em `packages/core/reports/mutation/`. O comando local não aplica o
gate, que compara os dois lados.

Aguarde toda asserção assíncrona com `await`. Sem ele, o mutante derruba o
processo do Jest, vira `RuntimeError` e fica fora do score.

## Scripts por workspace

As descrições abaixo refletem os scripts declarados nos `package.json` atuais.
Use `pnpm --filter <workspace> run <script>` para executar um script de um workspace a
partir da raiz.

### Raiz (`stardust`)

| Script                      | Descrição                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `setup`                     | Executa `scripts/setup-project.mjs` para configurar skills, comandos e MCP.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `prepare`                   | Inicializa os hooks do Husky após a instalação das dependências.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `dev`                       | Inicia os processos de desenvolvimento definidos pelos workspaces via Turbo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `prod`                      | Inicia os processos de produção definidos pelos workspaces via Turbo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `build`                     | Compila os workspaces e substitui imports de pacotes pelos caminhos de build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `build:server`              | Compila o Server sem cache e substitui os imports de pacotes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `build:backoffice`          | Compila apenas o Backoffice.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `install:backoffice-cli`    | Compila a ferramenta `stardust` e a instala fora do repositório com `npm install --global`; `--pack-only <pasta>` só gera o pacote. Ver `apps/backoffice-cli`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `dev:backoffice`            | Inicia o painel administrativo em `http://localhost:8000`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `dev:studio`                | Inicia o editor local de animações, preferindo a porta `3030`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `build:studio`              | Compila o player de animações do pacote `@stardust/studio`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `build:web`                 | Compila apenas a Web App.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `build:core`                | Compila apenas o pacote Core.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `format`                    | Formata os arquivos dos workspaces via Turbo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `check:code`                | Executa as verificações Biome dos workspaces via Turbo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `check:types`               | Executa os typechecks dos workspaces via Turbo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `check:architecture`        | Verifica as dependências entre camadas com dependency-cruiser.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `check:complexity`          | Compara a complexidade das funções alteradas com o branch de destino, sem baseline versionado.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `check:changed`             | Roda as verificações locais do que mudou desde o ponto em que o branch saiu de `origin/main`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `test`                      | Alias para `test:unit`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `test:unit`                 | Executa os testes unitários dos workspaces via Turbo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `test:coverage`             | Executa cobertura dos workspaces com ratchet habilitado.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `check:coverage`            | Compara os relatórios de cobertura com `coverage-baseline.json` e falha quando um baseline diminui.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `check:test-integrity`      | Falha quando testes são enfraquecidos ou código testável alterado não tem teste correspondente.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `check:spec-implementation` | Valida o mapa canônico de paths da Spec contra o diff Git e o filesystem e, quando existe, o `plan.md` da Spec. `--plan-only` valida só o Plan contra a Spec (sem exigir paths entregues); `--require-plan` exige o Plan com todas as linhas `completed` e lê a chave `plan:` do `evaluation.md` irmão: `plan: <path>` exige o Plan, `plan: none` é o opt-out explícito de entregas anteriores ao Plan e a ausência da chave é erro; sem `evaluation.md`, o Plan continua exigido.                                                                                                                                                                                               |
| `check:web-quality`         | Gera o build de produção da Web e dos pacotes de que ela depende, serve a saída `standalone` em `http://localhost:3000`, mede com Lighthouse (mediana de 3 execuções por rota e preset) as rotas de `scripts/web-quality.config.json`, falha quando uma métrica não atinge o mínimo declarado — pontuações de categoria (`min`) e LCP, TBT e CLS (`max`) — e encerra apenas os processos que iniciou. Sai com `0` quando passa, `1` quando uma métrica falha e `2` em erro de execução. Detalhes em [Qualidade web local](#qualidade-web-local).                                                                                                                                 |
| `test:spec-implementation`  | Executa os testes do checker de conformidade de Spec.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `test:scripts`              | Executa os testes de todos os scripts auxiliares em `scripts/tests/`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `test:integration`          | Executa os testes de integração declarados pelos workspaces via Turbo.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `test:server`               | Executa os testes unitários do `@stardust/server`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `test:backoffice`           | Executa os testes unitários do `@stardust/backoffice`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `test:web`                  | Executa os testes unitários do `@stardust/web`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `test:core`                 | Executa os testes unitários do `@stardust/core`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

`check:test-integrity` exige um teste alterado no mesmo workspace somente para
source executável em alvos testáveis: controllers, jobs, use-cases, objetos de
domínio (`entities`, `structures`, `aggregates`), hooks, views/widgets, rotas
Web (`app/page`, `app/layout`, `app/route`), rotas Server (`tests/hono/routes`),
RPC actions, AI tools e commands da linha de comando.
Barrels (`index.*`), services/repositories genéricos, constantes, interfaces,
tipos e código gerado, fixtures, mocks e a própria infraestrutura de testes
ficam fora desse pareamento; o resultado JSON lista esses caminhos em
`excludedSourcePaths`. Arquivos de teste permitidos ficam em `scripts/tests/**`
ou no diretório `tests/` da própria camada: objetos de domínio
(`domain/entities|structures|aggregates`), use-cases, controllers REST,
jobs, hooks, widgets/views, páginas/rotas Web, rotas Server, RPC actions, AI
tools e commands. Na ferramenta de linha de comando, só valem
`apps/backoffice-cli/src/cli/commands/**/tests/` e as pastas `tests/` de
`cli/commander`, `rest/services`, `storage` e `terminal`. Testes colocalizados de views e hooks de `contexts`
(`ui/**/contexts/**/tests`) também são locais permitidos; testes dedicados de
constantes, providers, fixtures e clients (objetos `*Client`) continuam rejeitados. Um teste fora desses
locais aparece em `forbiddenTestPaths` e falha o CI.

### `apps/server`

| Script                | Descrição                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------- |
| `dev`                 | Inicia a API em modo watch com `.env.local`.                                                               |
| `lint`                | Executa o lint de `src` com nível de diagnóstico de erro.                                                  |
| `format`              | Formata `src` e grava as alterações.                                                                       |
| `check:code`          | Verifica `src` com Biome, sem aplicar correções.                                                           |
| `check:types`         | Executa o TypeScript sem emitir arquivos.                                                                  |
| `check:complexity`    | Verifica a complexidade do código alterado em `apps/server`.                                               |
| `check:architecture`  | Verifica as dependências arquiteturais do Server com dependency-cruiser.                                   |
| `check:updates`       | Lista atualizações de dependências com `ncu`.                                                              |
| `build`               | Compila o Server com tsup.                                                                                 |
| `prod`                | Inicia o build do Server usando `.env`.                                                                    |
| `db:test`             | Inicia os serviços Supabase necessários e reinicia o banco local de testes.                                |
| `db:migrate`          | Aplica as migrations Drizzle com `tsx scripts/migrate-database.ts`, inclusive as posteriores à transição.  |
| `db:preflight`        | Verifica o estado de transição ou, com migrations posteriores, o prefixo e o journal completo no ledger.   |
| `db:pull`             | Baixa os schemas Auth, Public, Storage e Realtime.                                                         |
| `db:push`             | Aplica migrations ao projeto Supabase vinculado.                                                           |
| `db:revert`           | Marca uma migration como revertida; o ID da migration é argumento posicional.                              |
| `update`              | Atualiza uma dependência específica com `ncu`; o nome da dependência é argumento posicional.               |
| `test:unit`           | Executa o projeto Jest `unit` do Server (controllers, jobs, tools e demais testes sem serviço externo).    |
| `test:coverage`       | Executa os testes unitários do Server com relatório JSON de cobertura.                                     |
| `test:coverage:merge` | Consolida a cobertura unitária e dos seis shards de integração do Server em resumo e LCOV antes dos gates. |
| `test:hono`           | Executa o projeto Jest `hono` do Server (testes de rotas HTTP; exige Supabase local).                      |
| `test:inngest`        | Executa o projeto Jest `inngest` do Server (exige Supabase local e o Inngest Dev Server).                  |
| `test:integration`    | Executa os projetos `hono` e `inngest` do Server.                                                          |

Exemplos de comandos de banco:

```bash
pnpm --filter @stardust/server run db:migrate
pnpm --filter @stardust/server run db:revert 20240101000000
pnpm --filter @stardust/server run update nome-do-pacote
```

Os comandos `db:push` e `db:revert` alteram estado externo ou o
histórico de migrations. Confirme o projeto e os parâmetros antes de executá-
los.

### `apps/backoffice`

| Script               | Descrição                                                                    |
| -------------------- | ---------------------------------------------------------------------------- |
| `dev`                | Inicia o servidor de desenvolvimento do Backoffice na porta `8000`.          |
| `build`              | Gera o build do Backoffice com React Router.                                 |
| `start`              | Serve o arquivo estático do Backoffice a partir de `build/client`.           |
| `lint`               | Executa o lint de `src` com nível de diagnóstico de erro.                    |
| `format`             | Formata `src` e grava as alterações.                                         |
| `check:code`         | Verifica `src` com Biome, sem aplicar correções.                             |
| `check:types`        | Gera os tipos do React Router e executa o TypeScript.                        |
| `check:complexity`   | Verifica a complexidade do código alterado em `apps/backoffice`.             |
| `check:architecture` | Verifica as dependências arquiteturais do Backoffice com dependency-cruiser. |
| `test:unit`          | Executa os testes unitários do Backoffice.                                   |
| `test:coverage`      | Executa os testes unitários do Backoffice com relatório JSON de cobertura.   |
| `test:unit:watch`    | Executa os testes unitários do Backoffice em modo watch.                     |

### `apps/backoffice-cli`

Ferramenta de linha de comando `stardust` para administradores. O uso está no
`README.md` do app.

| Script               | Descrição                                                                   |
| -------------------- | --------------------------------------------------------------------------- |
| `build`              | Gera um único arquivo CommonJS em `build`, com as dependências embutidas.   |
| `format`             | Formata `src` e grava as alterações.                                        |
| `lint`               | Executa o lint de `src` com nível de diagnóstico de erro.                   |
| `check:code`         | Verifica `src` com Biome, sem aplicar correções.                            |
| `check:types`        | Executa o TypeScript sem emitir arquivos.                                   |
| `check:complexity`   | Verifica a complexidade do código alterado em `apps/backoffice-cli`.        |
| `check:architecture` | Verifica as dependências arquiteturais da ferramenta com dependency-cruiser. |
| `test:unit`          | Executa os testes da ferramenta.                                            |
| `test:coverage`      | Executa os testes com relatório JSON de cobertura.                          |

A instalação não usa `sudo`: sem permissão na pasta global do npm
(`npm config get prefix`), ela informa a falha. Instale de novo para atualizar.
A ferramenta não pode importar outros apps, o banco nem o Supabase
(`.dependency-cruiser.cjs`).

Os testes dos commands ficam em `src/cli/commands/**/tests/`, e os das demais peças
nas pastas `tests/` de `src/cli/commander`, `src/rest/services`, `src/storage` e
`src/terminal`. São os únicos locais aceitos por `check:test-integrity` no app.

### `apps/web`

| Script                     | Descrição                                                                 |
| -------------------------- | ------------------------------------------------------------------------- |
| `dev`                      | Inicia a Web App em desenvolvimento na porta `3000`.                      |
| `build`                    | Gera o build de produção da Web App com Next.js.                          |
| `start`                    | Inicia o build standalone usando a porta definida em `PORT`.              |
| `check:code`               | Verifica `src` e `tests` com Biome, sem aplicar correções.                |
| `check:types`              | Executa o TypeScript sem emitir arquivos.                                 |
| `check:complexity`         | Verifica a complexidade do código alterado em `apps/web`.                 |
| `check:architecture`       | Verifica as dependências arquiteturais da Web App com dependency-cruiser. |
| `lint`                     | Executa o lint de `src` com nível de diagnóstico de erro.                 |
| `format`                   | Formata `src` e grava as alterações.                                      |
| `test:unit`                | Executa os projetos Jest `widgets`, `handlers` e `app`.                   |
| `test:widgets`             | Executa o projeto Jest `widgets` (hooks e views de `src/ui`).             |
| `test:handlers`            | Executa o projeto Jest `handlers` (actions e controllers).                |
| `test:app`                 | Executa o projeto Jest `app` (páginas, slots e rotas).                    |
| `test:coverage`            | Executa os testes unitários da Web App com relatório JSON de cobertura.   |
| `test:unit:watch`          | Executa os testes unitários da Web App em modo watch.                     |
| `test:integration`         | Executa os testes Playwright de `apps/web/tests`.                         |
| `test:integration:ui`      | Abre a interface do Playwright para os testes de integração.              |
| `test:integration:debug`   | Executa os testes Playwright em modo de depuração.                        |
| `test:integration:install` | Instala o navegador Chromium usado pela integração.                       |

### `packages/core`

| Script               | Descrição                                                              |
| -------------------- | ---------------------------------------------------------------------- |
| `build`              | Compila o pacote Core com tsup.                                        |
| `check:types`        | Executa o TypeScript sem emitir arquivos.                              |
| `check:code`         | Verifica `src` com Biome, sem aplicar correções.                       |
| `check:complexity`   | Verifica a complexidade do código alterado em `packages/core`.         |
| `check:architecture` | Verifica as dependências arquiteturais do Core com dependency-cruiser. |
| `lint`               | Executa o lint de `src` com nível de diagnóstico de erro.              |
| `format`             | Formata `src` e grava as alterações.                                   |
| `test:unit`          | Executa os testes unitários do Core.                                   |
| `test:coverage`      | Executa os testes unitários do Core com relatório JSON de cobertura.   |
| `test:mutation`      | Roda testes de mutação nos casos de uso do Core (ver "Gate de mutação"). |

### `packages/email`

| Script             | Descrição                                                 |
| ------------------ | --------------------------------------------------------- |
| `dev`              | Inicia o editor de emails na porta `3001`.                |
| `build`            | Exporta os templates de email para `build`.               |
| `format`           | Formata os templates e partials.                          |
| `check:code`       | Verifica templates e partials com Biome.                  |
| `check:types`      | Executa o TypeScript sem emitir arquivos.                 |
| `check:complexity` | Verifica a complexidade dos templates de email alterados. |

### `packages/studio`

Ferramenta local de autoria de animações Lottie, independente do painel
administrativo em `apps/backoffice`. Use `pnpm run dev:studio` na raiz.
O Vite prefere a porta `3030` e informa outra porta se ela estiver ocupada.
Não exige Server, Supabase, credenciais ou variáveis de ambiente.

| Script        | Efeito                                                         |
| ------------- | -------------------------------------------------------------- |
| `dev`         | Inicia o editor Vite e o backend local de arquivos.            |
| `build`       | Verifica tipos e gera o player estático em `dist`.             |
| `preview`     | Serve o build estático, sem endpoints de edição.               |
| `check:code`  | Verifica UI, plugin e scripts com Biome.                       |
| `check:types` | Executa TypeScript sem emissão.                                |
| `format`      | Formata o código com Biome.                                    |
| `postinstall` | Copia o CanvasKit WASM para `public`, sem versionar o binário. |

O `pnpm run dev` geral não inicia esta ferramenta. `pnpm run build:studio`
gera seu build pela raiz. Os checks gerais de código e tipos incluem o pacote
via Turbo. O smoke manual abre uma cena, valida playback, controles e gravação
em `lottie.json`; não usa o fluxo autenticado do Backoffice administrativo.

### `packages/motion-studio`

Ferramenta local de produção de vídeos com o HyperFrames (`hyperframes`, fixado em
`0.10.2`). Cada vídeo é um projeto em `projects/<projeto>/` (`index.html`,
`hyperframes.json`, `meta.json` e `assets/`). Os scripts recebem o diretório do projeto,
relativo ao pacote, por exemplo
`pnpm --filter @stardust/motion-studio run render projects/stardust-planet-aurora-opening`.

Os assets comuns a todos os vídeos (style frame, foguete, poses do recruta e do Panda,
referência da Faísca)
ficam em `shared/` e só são editados ali. Como o HyperFrames só serve arquivos de dentro
do projeto, `scripts/sync-shared.mjs` copia `shared/` para `assets/shared/` de cada
projeto; a cópia é ignorada pelo Git e refeita pelos scripts `new`, `preview`, `open`,
`snapshot`, `check:project` e `render`.

O app desktop mantém a própria cópia de cada projeto na sua Studio home
(`C:\Users\<usuário>\.hyperframes-studio\<projeto>` no Windows), separada de
`projects/<projeto>/`. `studio:pull` traz as edições feitas no app para o repositório e
`studio:push` leva as do repositório para o app. Sem `--apply`, os dois só listam arquivos
novos, alterados e removidos; com `--apply`, o destino vira espelho da origem. Caches,
renders e artefatos do HyperFrames nunca são sincronizados, e o pull não traz
`assets/shared/`, cuja origem é `shared/`.

Requer Node.js `>=22.19.0`. O `.node-version` da raiz fixa o Node 26 só para o ambiente
local; o CI usa Node 24 e as imagens de Server, Web e Backoffice usam Node 22.
A renderização local também requer FFmpeg, FFprobe e
Chrome; `doctor` verifica todos. Não exige Server, Supabase, credenciais ou variáveis de
ambiente.

| Script          | Efeito                                                                     |
| --------------- | -------------------------------------------------------------------------- |
| `new <nome>`    | Cria um projeto em `projects/<nome>/` sem instalar skills de agente.       |
| `sync:shared`   | Copia `shared/` para `assets/shared/` de todos os projetos.                |
| `studio:pull`   | Lista (ou, com `--apply`, copia) as edições do app desktop para o projeto. |
| `studio:push`   | Lista (ou, com `--apply`, copia) o projeto para a cópia do app desktop.    |
| `preview <dir>` | Abre o Studio no navegador para revisar o projeto (porta `3002`).          |
| `open <dir>`    | Abre o projeto no app desktop do HyperFrames; encerra um `preview` ativo.  |
| `check:project` | Executa lint, runtime, layout, movimento e contraste do projeto.           |
| `snapshot`      | Gera quadros PNG em instantes escolhidos (`--at 1,3,5`).                   |
| `render <dir>`  | Renderiza o projeto em MP4 (ou outro formato) em `renders/`.               |
| `doctor`        | Verifica Node, FFmpeg, FFprobe, Chrome e dependências opcionais.           |

`renders/`, `.hyperframes/` e `snapshots/` ficam fora do Git; os vídeos renderizados
são hospedados fora do repositório. O áudio de um projeto pode ser sintetizado por um
script versionado, como `scripts/generate-stardust-planet-aurora-opening-audio.sh`, para evitar licenças de
terceiros. O pacote não define `check:code` nem `check:types`, então não entra nas
verificações gerais do Turbo. Os testes de `scripts/sync-studio.mjs` ficam em
`scripts/tests/motion-studio-sync-studio.test.mjs`, na raiz, e rodam com `pnpm run test:scripts`.

### `packages/lsp`

| Script             | Descrição                                                     |
| ------------------ | ------------------------------------------------------------- |
| `build`            | Compila o pacote LSP com tsup.                                |
| `check:types`      | Executa o TypeScript sem emitir arquivos.                     |
| `check:code`       | Verifica `src` com Biome, sem aplicar correções.              |
| `check:complexity` | Verifica a complexidade do código alterado em `packages/lsp`. |
| `lint`             | Executa o lint dos arquivos TypeScript de `src`.              |
| `format`           | Formata os arquivos TypeScript de `src`.                      |
| `test:unit`        | Executa os testes Node do LSP com o carregador tsx.           |

### `packages/validation`

| Script             | Descrição                                                            |
| ------------------ | -------------------------------------------------------------------- |
| `build`            | Compila o pacote Validation com tsup.                                |
| `check:types`      | Executa o TypeScript sem emitir arquivos.                            |
| `check:code`       | Verifica `src` com Biome, sem aplicar correções.                     |
| `check:complexity` | Verifica a complexidade do código alterado em `packages/validation`. |
| `lint`             | Executa o lint de `src` com nível de diagnóstico de erro.            |
| `format`           | Formata `src` e grava as alterações.                                 |

## Qualidade web local

```bash
eval "$(node scripts/export-web-app-e2e-env.mjs --seed)"
pnpm run check:web-quality --route galaxies
```

A porta `3000` precisa estar livre: com outra aplicação nela, o script falha
sem encerrá-la. O build grava em `apps/web/.next`. Para medir uma aplicação que
já está em execução, use `--base <url>`; nesse caso não há build nem servidor, e
contra o servidor de desenvolvimento o script avisa que os números não valem.
`--route <nome>` (repetível), `--runs <n>`, `--config <caminho>` e
`--json <caminho>` ajustam a execução nos dois modos.

As variáveis do build vêm do shell e dos arquivos `apps/web/.env*`. As que
faltarem recebem os valores da stack local:

| Variável                          | Padrão                                        |
| --------------------------------- | --------------------------------------------- |
| `MODE`                            | `development`                                 |
| `NEXT_PUBLIC_STARDUST_WEB_URL`    | `http://localhost:3000`                       |
| `NEXT_PUBLIC_STARDUST_SERVER_URL` | `http://localhost:3334`                       |
| `NEXT_PUBLIC_CDN_URL`             | `http://127.0.0.1:9000/stardust-bucket-local` |
| `NEXT_PUBLIC_DISCORD_CHANNEL_URL` | `https://discord.com`                         |

As páginas do build, inclusive as públicas, dependem do Server local (porta
`3334`) e dos serviços dele (ver [Supabase local](#supabase-local)), com o banco
semeado (`db:seed`) e o MinIO com os assets (`storage:seed`). Tudo isso precisa
estar em execução antes do comando: o script confere se o Server responde antes
de começar o build e não sobe nem encerra esses serviços. Rotas com `auth: true`
entram com `WEB_APP_E2E_EMAIL` e `WEB_APP_E2E_PASSWORD`.

## Seed local por módulo

O seed é independente de `db:test` e usa um snapshot versionado do conteúdo do
Supabase staging anterior (`rveubqzvfbqbcpmuevnm`, conta antiga), exportado em 2026-10-10. Não acessa
staging durante a execução. O entry point é
`apps/server/src/database/seed.ts`; cada domínio possui seu seeder em
`apps/server/src/database/seeders/<Domínio>Seeder.ts`, com `clear()` e `run(seed)`.

Prepare o stack e aplique as migrations com `pnpm --filter @stardust/server run db:test`.
As contas locais são fixtures públicas fixas definidas em
`apps/server/src/database/seeders/seed-accounts.json`: `stardust.app.team+explorer@gmail.com`
e `stardust.app.team+admin@gmail.com`. Seus IDs terminam em `0001` e `0002`, respectivamente.
O seed não usa `WEB_APP_E2E_*` ou `BACKOFFICE_APP_E2E_*`. Inclua o UUID completo do
Backoffice (`00000000-0000-4000-8000-000000000002`) em `GOD_ACCOUNT_IDS` da raiz e do
Server local. Para o Playwright manual, carregue o exportador correspondente com
`--seed`; sem essa opção ele mantém o suporte às credenciais privadas da raiz.

```bash
# Valida configuração e snapshot sem conectar ao banco
pnpm --filter @stardust/server run db:seed --check

# Substitui dados da aplicação e usuários Auth locais
pnpm --filter @stardust/server run db:seed
```

O comando exporta a conexão local a partir do `.env.local` raiz com
`scripts/export-local-database-env.mjs` e carrega as credenciais apenas no
processo. Recusa hosts remotos, outros bancos, parâmetros de conexão que
redirecionem o destino e modo de produção. Limpeza e inserção acontecem numa
única transação, com lock para serializar execuções concorrentes. Uma falha
reverte também o reset de Auth; o pool fecha ao concluir ou falhar.

### Seed de staging

`pnpm --filter @stardust/server run db:seed:staging` (`seed.ts --environment staging`)
carrega o mesmo catálogo versionado e as contas de demonstração no projeto de staging
(`rxffdkvohnabhaicsakw`), sem ler o `.env.local`: `DATABASE_URL`, `EXPLORER_USER_PASSWORD`
e `ADMIN_USER_PASSWORD` vêm só de variáveis de ambiente (no CD, de secrets do
environment `staging`). A guarda recusa, antes de qualquer escrita, a ausência das
senhas, os projetos de produção (`oofacaphsxarurlefvbz` e o antigo `aukqejqsiqsqowafpppb`) ou qualquer outro projeto e `MODE=production`;
`--environment local` (o padrão de `db:seed`) mantém a guarda de loopback e as senhas
do fixture.

Só o seed de staging dá progresso ao Explorer, para que o E2E de release encontre todos
os estados da trilha (o seed local mantém um Explorer sem progresso): a galáxia
`galaxia-de-teste` fica com todas as estrelas concluídas (o encerramento da trilha só aparece na
primeira galáxia e exige `hasCompletedSpace`, que o seed não define) e, em `logica-de-programacao`, o
primeiro planeta fica concluído e uma estrela do segundo também (próxima estrela
disponível); as demais estrelas e planetas ficam bloqueados. O progresso é derivado do
catálogo (`buildStagingExplorerProgress` em `seeders/seed-data.ts`) e o
`--environment staging --check` informa as contagens, sem alterar o banco. Como o CD de
staging recarrega o seed, o progresso volta a esse estado a cada deploy. O agente
`e2e-tester` do Hermes recebe esse progresso, e o escopo do encerramento da trilha (só na
primeira galáxia), descritos em `documentation/hermes/e2e-tester-soul.md`; ao mudar o
seed, atualize esse texto e o `SOUL.md` do agente no VPS. Não rode localmente contra staging: o comando existe para o workflow
`Server app staging CD`.

`node scripts/seed-staging-assets.mjs` envia ao R2 de staging as dez imagens
`images/planets/planet-<id>-image.webp` referenciadas por `seed-catalog.json`
(`Content-Type: image/webp`, `CacheControl: no-cache`, endpoint
`https://<S3_ACCOUNT_ID>.r2.cloudflarestorage.com`) e os três vídeos do catálogo
(`videos/planets/planet-aurora-presentation.mp4`,
`videos/planets/planet-provisional-presentation.mp4` e
`videos/galaxies/galaxy-provisional-closing.mp4`, `Content-Type: video/mp4`) e uma Lottie por
animação distinta de galáxia do catálogo (`lotties/galaxies/<animation>`, `Content-Type:
application/json`, lida de `packages/studio/public/projects/galaxies/<animation sem .json>/lottie.json`,
a pasta é a do nome da animação, não a do slug, então galáxias que compartilham uma animação enviam um só arquivo), e uma
Lottie por arquivo distinto de bloco `lottie` ou de cena `lottie` de questão das histórias (`lotties/story/<arquivo>`, `application/json`, lida de
`packages/studio/public/projects/story/<arquivo sem .json>/lottie.json`), e
confirma a leitura pública de cada arquivo em `CDN_URL`. Escreve sempre no bucket
`stardust-bucket-staging`, fixado no script como `STAGING_ASSETS_BUCKET` e não lido do ambiente, de modo que
nenhuma configuração aponta o envio para um bucket de produção. Lê `S3_ACCOUNT_ID`, `S3_ACCESS_KEY_ID`,
`S3_SECRET_ACCESS_KEY` (secrets) e `CDN_URL` (variável do environment `staging`). Recusa, antes de qualquer chamada ao R2,
credenciais ausentes, `MODE=production`, catálogo, imagem ou vídeo ausente, vídeo que
não seja MP4, catálogo sem galáxias ou sem estrelas e Lottie de galáxia ou de história ausente, com nome inválido, JSON
inválido ou sem `layers`. Um catálogo sem nenhum bloco `lottie` é aceito. Nunca lista,
apaga nem altera policy, e não imprime credenciais. O teste, sem rede, é
`node --test scripts/tests/seed-staging-assets.test.mjs`. Produção não tem script:
o envio das dez imagens, dos três vídeos e das Lotties de galáxia e de história ao R2 de produção são passos manuais do release
(`documentation/infrastructure.md`).

O snapshot contém 55 avatares, 10 foguetes, 2 insígnias, 6 tiers, 17 conquistas,
8 planetas, 39 estrelas, 27 desafios públicos ou associados a estrelas,
60 vínculos de categorias, 10 categorias e 10 guias. Textos, histórias e questões
embutidos nas estrelas são aplicados pelo `LessonSeeder`; a tabela de questões
separada está vazia em staging. Autoria dos desafios é substituída pela conta
Backoffice local. Não são exportados usuários, emails, sessões, hashes de senha,
API keys, desafios privados sem estrela nem histórico de atividade de staging.
Roadmaps de staging não fazem parte do schema local atual e não são importados.

As duas contas locais recebem perfil, itens iniciais e primeira estrela
desbloqueada. Ranking, nota, snippet, comentário, conversa e feedback são
ficcionais. O seed não publica eventos, envia mensagens nem gera arquivos;
nomes e referências de imagens/áudios do catálogo são preservados, mas seus
arquivos não são copiados pelo comando de banco. Os seeders persistem diretamente
no PostgreSQL na borda administrativa; não adicionam métodos de reset aos ports
do Core nem se tornam dependências das rotas ou dos jobs.

As imagens dos planetas, conquistas, avatares, tiers e foguetes estão versionadas em
`seeders/assets/images/planets/`, `seeders/assets/images/achievements/` e
`seeders/assets/images/avatars/`, `seeders/assets/images/rankings/` e
`seeders/assets/images/rockets/`.
Execute `pnpm --filter @stardust/server run storage:seed` depois de preparar o MinIO
local. O comando usa o `.env.local` da raiz, exige endpoint HTTP em
`127.0.0.1`, preserva os nomes do catálogo e publica 115 imagens (`.svg`, `.jpg`
e `.webp`), incluindo as que não são referenciadas pelo catálogo. Confirma por HTTP anônimo os 102 arquivos
referenciados pelos dez planetas, pelas 17 conquistas, pelos 55 avatares, pelos seis tiers e pelos 10 foguetes. Não altera o banco; pode ser executado novamente para atualizar os
arquivos. Remove do bucket os objetos em `images/planets/`, `images/achievements/`,
`images/avatars/`, `images/rankings/`, `images/rockets/`, `lotties/galaxies/`, `lotties/story/`,
`videos/planets/` e `videos/galaxies/` que não
existem mais no repositório; outras pastas, como uploads, não são tocadas. A policy existente é preservada e recebe permissão de leitura pública
somente para `images/planets/*`, `images/achievements/*`, `images/avatars/*`, `images/rankings/*`, `images/rockets/*`, `lotties/galaxies/*`, `lotties/story/*`, `videos/planets/*` e `videos/galaxies/*`. Uploads e outras pastas não recebem permissões.

O mesmo comando envia, para cada galáxia do catálogo, a cena
`packages/studio/public/projects/galaxies/<slug>/lottie.json` como
`lotties/galaxies/<animation>` com `Content-Type: application/json`, exigindo JSON com
`layers`, e confirma a leitura anônima de cada arquivo. As cenas são editadas e
visualizadas com `pnpm run dev:studio`.

Da mesma forma, cada arquivo distinto de bloco `lottie` ou de cena `lottie` de questão das histórias do catálogo é enviado de
`packages/studio/public/projects/story/<arquivo sem .json>/lottie.json` para `lotties/story/<arquivo>`.

O comando envia ainda os vídeos do catálogo, versionados em
`apps/server/src/database/seeders/assets/videos/`, como `video/mp4`:
`planets/planet-aurora-presentation.mp4` vai para a chave de mesmo nome em `videos/planets/`,
e `provisional.mp4` vai para `videos/planets/planet-provisional-presentation.mp4` e
`videos/galaxies/galaxy-provisional-closing.mp4`. Um vídeo ausente ou que não seja MP4
interrompe o comando antes de qualquer envio.
Configure `NEXT_PUBLIC_CDN_URL` na Web e `VITE_CDN_URL` no Backoffice com a URL
impressa pelo comando (`http://127.0.0.1:<MINIO_API_PORT>/<MINIO_BUCKET>`).
Os avatares preservam os nomes `.jpg` do catálogo; o Content-Type corresponde
aos bytes originais (JPEG, AVIF ou WebP). As imagens principais dos oito planetas da
trilha são `planet-<id>-image.webp` (512 × 512, fundo transparente); os ícones e o
planeta de teste continuam em SVG. A verificação HTTP compara os bytes
recebidos com o arquivo versionado. Arquivos de outros itens ainda precisam ser
fornecidos.

Para atualizar o snapshot em `seeders/data/seed-catalog.json`, exporte somente
as tabelas de catálogo listadas em `seed-data.ts` por consultas read-only no
Supabase Dev. Filtre desafios por `is_public OR star_id IS NOT NULL`, mantenha
apenas vínculos dos desafios incluídos e substitua `user_id` por
`00000000-0000-4000-8000-000000000002` antes de salvar. Atualize `exportedAt`,
revise conteúdo e referências e execute as validações locais. Nunca versione
um dump de Auth ou de tabelas pessoais.

```bash
node --test scripts/tests/seed-database.test.mjs scripts/tests/seed-staging-assets.test.mjs

# Validação explícita e destrutiva, exclusivamente no banco local
eval "$(node scripts/export-local-database-env.mjs)"
STARDUST_LOCAL_SEED_TEST=1 node --env-file=.env.local --test scripts/tests/seed-database.integration.test.mjs
```

A integração recria o seed duas vezes, autentica as contas pelo GoTrue local,
verifica seus perfis e força uma falha de inserção para confirmar rollback.
Sem `STARDUST_LOCAL_SEED_TEST=1`, esse teste não altera o banco.

### Migrations posteriores à transição

O estado `server-owned` admite ledger com mais de três linhas, desde que as três
primeiras sejam exatamente as migrations da transição (`0000_baseline`,
`0001_application_objects` e `0002_server_owned_access`). Com exatamente três
linhas, `db:preflight --phase server-owned` mantém a comparação exata com o manifest
legado; com mais linhas, confirma o prefixo idêntico, que todas as entradas do
`meta/_journal.json` estão no ledger com o mesmo hash e `created_at` e que não há
caminho de acesso externo (`auditExternalExposure`). O journal aceita entradas após
as três da transição desde que tenham `idx` sequencial, `when` crescente e
`breakpoints`; qualquer outro desvio falha com `Unexpected migration journal`.
Os estados `legacy` e `adopted` não mudam.

Antes de migrar, os workflows de CD usam `--allow-pending` (só com
`--phase server-owned`): um banco atrás do journal é aceito quando a transição está
completa e o que já foi aplicado é idêntico ao journal. Sem a flag, a verificação exige
todas as entradas aplicadas, como no preflight posterior à migração.

`db:migrate --phase server-owned` aplica as migrations pendentes sob a mesma sessão e o
mesmo advisory lock e revalida o estado ao final. O rollback de acesso
(`--rollback`) recusa ledgers com mais de três linhas.

```bash
pnpm --filter @stardust/server run db:preflight --phase server-owned --allow-pending
pnpm --filter @stardust/server run db:migrate --phase server-owned
pnpm --filter @stardust/server run db:preflight --phase server-owned
```

O teste de integração das migrations de galáxias é opt-in e só roda no banco local
loopback já migrado. Ele executa tudo em uma transação sempre encerrada com
`ROLLBACK`; sem a variável, não altera o banco.

```bash
eval "$(node scripts/export-local-database-env.mjs)"
STARDUST_LOCAL_MIGRATION_TEST=1 node --env-file=.env.local --test scripts/tests/galaxies-migration.integration.test.mjs
```

## Supabase local

O root Docker Compose é a única origem do Supabase local. Configure as
variáveis locais no `.env.local` da raiz e mantenha esse arquivo ignorado pelo
Git. Passe-o ao Compose com `--env-file`; não carregue o arquivo com `source`.
Os valores nunca devem ser copiados para comandos versionados, documentação ou
logs.

Suba os serviços persistentes e aguarde os health checks. Em seguida, execute
o inicializador one-shot do MinIO; ele cria o bucket local de forma idempotente:

```bash
docker compose --env-file .env.local up -d --wait \
  inngest redis supabase-postgres supabase-mailpit supabase-templates minio \
  supabase-auth supabase-rest supabase-realtime supabase-kong
docker compose --env-file .env.local run --rm minio-init
```

`supabase-role-init` é iniciado como dependência do Auth, PostgREST e Realtime.
Ele prepara as roles locais, inclusive quando `docker/volumes/postgres/` já
contém dados. Para limpar o Auth e o schema público e reaplicar as migrations
versionadas, execute o reset one-shot; ele não aplica seed:

```bash
docker compose --env-file .env.local --profile test run --rm supabase-db-reset
```

O fluxo de integração do Server prepara o mesmo stack e reseta o banco antes
da suíte:

```bash
pnpm --filter @stardust/server run db:test
pnpm --filter @stardust/server run test:integration
```

Os projetos Jest do Server separam os testes por tipo: `unit` (controllers, jobs e
tools, sem serviço externo), `hono` (rotas HTTP) e `inngest` (Inngest Functions
executadas por um Inngest Dev Server real). `test:integration` executa `hono` e
`inngest`; use `test:hono` ou `test:inngest` para um deles. O projeto `inngest`
exige o container `inngest` do `docker-compose.yml`, que chama o Server de volta em
`host.docker.internal:3334`. Pare o Server local antes de executá-lo, porque a
fixture ocupa essa porta fixa.

As portas host padrão são Kong `54321`, PostgreSQL `54322`, Mailpit HTTP
`54324`/SMTP `54325`, Redis `6379` e MinIO API `9000`/console `9001`, sempre
publicadas em loopback. Quando outro stack ocupar esses ports, configure no
`.env.local` raiz `SUPABASE_API_PORT`, `SUPABASE_DATABASE_PORT`,
`SUPABASE_MAILPIT_HTTP_PORT`, `SUPABASE_MAILPIT_SMTP_PORT`, `REDIS_PORT`,
`MINIO_API_PORT` e `MINIO_CONSOLE_PORT`. Os apps devem usar as mesmas portas
nas URLs de `.env.local`; `apps/server/.env.testing` deve apontar para a API e
PostgreSQL da stack de teste. Os valores padrão continuam válidos quando os
overrides forem omitidos. Os guards aceitam qualquer porta somente em loopback
e com o protocolo local esperado. O bucket MinIO usa o nome configurável
localmente, com `stardust-bucket-local` como padrão. Não coloque os valores de
acesso do MinIO no Git.

GoTrue envia mensagens para o Mailpit e carrega os templates versionados de
cadastro e recuperação pelo serviço interno `supabase-templates`. O serviço
não publica uma porta no host. Para OAuth Google e GitHub, mantenha IDs e
secrets somente no `.env.local` da raiz e registre nos provedores o callback
local `http://127.0.0.1:<SUPABASE_API_PORT>/auth/v1/callback` (porta padrão
`54321`).

O Web App não consome mais `postgres_changes` do Realtime local: o sucesso do
Sign-up e das confirmações vem de polling REST (`PollingProfileChannel`). O
tenant do Realtime, a publicação `supabase_realtime` de `public.users` e o
`SELECT` para `anon`/`authenticated` permanecem somente até o follow-up de
infraestrutura que os remove. Se `/profile` retornar 500 com `Can't resolve 'apexcharts'`, reinstale as dependências na raiz.

`docker compose --env-file .env.local down` preserva os dados locais de
PostgreSQL e MinIO em `docker/volumes/`. Redis, Auth, PostgREST, Realtime,
Mailpit, Inngest, Kong e templates são descartáveis.

## Testes de integração

Os testes de integração da Web App usam Playwright, o ambiente
`apps/web/.env.testing` e o servidor de testes iniciado pela configuração da
suíte. Não aponte esse fluxo para produção nem use as credenciais reais do
Backoffice:

```bash
pnpm --filter @stardust/web run test:integration:install
pnpm --filter @stardust/web run test:integration
pnpm --filter @stardust/web run test:integration:debug
```

Para uma inspeção manual autenticada, inicie a API e a Web App em terminais
separados, carregue o ambiente local com o script correspondente e valide uma
rota protegida além da tela de login. Credenciais devem permanecer em
`.env.local` e nunca ser registradas no repositório ou nos logs.

## Ordem recomendada

1. `format`, `check:code`, `check:types` e `test:unit` durante o ciclo curto.
2. `check:architecture` quando a estrutura/imports estabilizarem.
3. `test:integration` para mudanças de integração ou antes da conclusão quando
   declarado na Spec.
4. Validação manual no navegador para mudanças de frontend, UI ou rotas
   client-side.
5. Preflight local com todos os sensores aplicáveis antes do PR.
6. Checks no CI, incluindo `check:architecture`, integração e os checks
   aplicáveis do preflight.
7. Build no CI, depois dos checks aplicáveis.

Os checks do PR são a composição dos checks normais. A cobertura segue os gates
descritos em [Gates de cobertura](#gates-de-cobertura).

No Server, o ratchet considera a cobertura conjunta dos testes unitários e dos
seis shards de integração, incluindo os adapters Drizzle exercitados pelas
rotas reais. Prepare o stack local, execute `test:integration:ci` e
`test:coverage` no workspace `@stardust/server`, depois `test:coverage:merge` e
`pnpm run check:coverage @stardust/server`. Nesse fluxo local, a consolidação
exige os sete relatórios completos (um unitário e seis de integração); um
relatório unitário isolado não aprova esse ratchet.
No CI do Server, cada um dos seis shards de integração roda em um job próprio
(`Integration tests (shard N/6)`), com stack local isolado, e envia seu relatório
como artifact. Os testes unitários também são divididos, em dois shards
(`Unit tests (shard N/2)`), e os testes de `scripts/tests` rodam somente no
primeiro. O job `Tests` baixa os oito relatórios, consolida com
`test:coverage:merge --unit-shards=2` e verifica o ratchet. O setup do stack
fica na action `.github/actions/prepare-server-stack`.
O CI do Server executa Node 24 para a coleta V8; a execução em Node 22 revelou
um abort nativo no inspector durante a instrumentação de cobertura. O caller de
revisão do Hermes aguarda até 45 minutos pelos checks aplicáveis antes de iniciar
a revisão.

`check:dead-code` não faz parte dos sensores oficiais. Playwright MCP pode
inspecionar fluxos reais e o agente `e2e-tester` do Hermes executa as validações E2E de
release, mas nenhum dos dois substitui `test:integration` automatizado quando ele for
aplicável. Os workflows E2E do GitHub Actions estão descritos em
`documentation/infrastructure.md`.

## Transição aprovada: Drizzle e SSE (Issue #602)

Os scripts listados acima ainda descrevem o estado implementado. Para a entrega da Issue #602, o contrato de tooling é:

| Script Server  | Destino aprovado                                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `db:generate`  | Drizzle Kit generate sobre src/database/drizzle/schema.ts agregando models; out em src/database/drizzle/migrations; execução local, sem introspecção remota implícita. |
| `db:migrate`   | Aplica migrations Drizzle pendentes; URL por ambiente, sem reset, sem execução no boot.                                                                                |
| `db:preflight` | Compara catálogo/histórico com baseline, apenas leitura; não imprime dados nem credenciais. A fase `empty` confirma banco sem ledger e sem objetos de aplicação.       |
| `db:adopt`     | Adota baseline em banco existente somente após parity; nunca marca a migration de revogação como já aplicada.                                                          |
| `db:test`      | Prepara Compose com .env.local raiz, reset exclusivamente local, migrations Drizzle sem seed.                                                                          |

Scripts Supabase CLI de diff/push/pull/repair e geração de Database.ts são retirados; a Web não gera tipos de banco. pnpm/`pnpm-lock.yaml` permanecem a fonte das versões. Antes de qualquer aplicação remota, exige-se preflight de Dev e produção e ensaio de rollback em restauração isolada, com evidências no workflow SDD. A indisponibilidade desses ambientes nesta autoria não é evidência de parity. A janela inicial é coordenada, sem release intermediário compatível.

A lista de scripts passa a descrever o runtime vigente apenas após a implementação verificada; atualizar também a seção de migrations da infraestrutura nessa entrega.

## Agentes do Hermes

A revisão de PRs e o E2E de release são feitos por dois agentes do Hermes Agent, que
roda no VPS como serviço do Coolify, sem código no repositório (veja
`documentation/infrastructure.md`). As instruções de cada agente ficam versionadas em
`documentation/hermes/<agente>-soul.md` e são copiadas para
`/opt/data/profiles/<agente>/SOUL.md` no container; ao mudar uma, atualize a outra.

`Hermes PR review` usa
`pull_request_target`, executa `scripts/run-hermes-pr-review.mjs` do base confiável
sem instalar dependências nem executar código do PR, aguarda somente os CIs
aplicáveis, reage com 👀 no PR quando a run do Hermes começa (se a reação falhar,
o check registra um aviso e a revisão segue) e publica resumo e comentários
inline via token do Actions. O formato fica em
`scripts/format-hermes-pr-review.mjs`: o resumo traz veredito, contagem por
severidade e uma tabela de apontamentos com link para cada comentário inline. Os
links dos comentários novos são gravados em uma atualização da revisão logo após
a publicação; se ela falhar, o resumo permanece sem esses links e o check
registra um aviso. A revisão é feita pelo agente `pr-reviewer` do Hermes Agent no VPS,
sem ferramentas: o script envia todo o contexto em `POST /p/pr-reviewer/v1/runs`, consulta
a run até `completed` e valida o JSON devolvido antes de publicar. Configure os secrets
`HERMES_API_URL` (URL HTTPS base da API do Hermes) e `HERMES_API_KEY` (a chave própria do
agente `pr-reviewer`, o `API_SERVER_KEY` do `.env` do agente; a chave do Coolify é
recusada nas rotas `/p/<agente>/`). O caller fica ativo após
ser incorporado ao `main`; não faz deploy. A primeira revisão de um PR é `full`;
os pushes seguintes são `incremental`, a partir do último commit com revisão
completa do bot, limitada ao que pertence ao PR (sem o que veio de merges de
`main`), com fallback para `full` quando o histórico foi reescrito. Os CIs
aplicáveis continuam sendo avaliados pelo PR inteiro. Revisões parciais ou bloqueadas falham
o check. O log registra o ID da run criada no Hermes, e uma run com falha ou status
inesperado informa só o status e o código do erro (identificadores em minúsculas com `_`),
nunca a mensagem. Uma falha inesperada registra só um resumo seguro (classe do erro, código, comando,
status de saída e HTTP, endpoint do repositório), nunca mensagens, saídas de subprocesso nem
segredos. Como o script roda do `main`, uma correção nele só vale para os PRs seguintes. Testes determinísticos: `node --test scripts/tests/run-hermes-pr-review.test.mjs scripts/tests/format-hermes-pr-review.test.mjs`.

O agente `e2e-tester` do Hermes executa o E2E de release no staging com o navegador
Chromium do Hermes. O workflow `Hermes release E2E testing` envia o contexto de cada
milestone em `POST /p/e2e-tester/v1/runs`, consulta a run até um estado terminal e valida
o JSON devolvido contra o manifesto antes de publicar. Configure os secrets
`HERMES_API_URL` e `HERMES_E2E_TESTER_API_KEY` (a chave própria do agente `e2e-tester`).
No Hermes, o agente usa só os toolsets `browser` e `terminal`, guarda o login da conta
Explorer no cofre de credenciais ligado à origem do staging e tem o domínio de produção
na `security.website_blocklist`; os riscos aceitos estão em
`documentation/infrastructure.md`. Os scripts do caller têm testes determinísticos com
GitHub e Hermes falsos: `node --test scripts/tests/prepare-release-e2e-manifest.test.mjs
scripts/tests/run-hermes-e2e-tester.test.mjs scripts/tests/publish-release-e2e-conclusion.test.mjs`.
O fluxo está descrito em `documentation/infrastructure.md`.

O exportador `scripts/export-backoffice-app-e2e-env.mjs` usa
`BACKOFFICE_APP_E2E_EMAIL` e `BACKOFFICE_APP_E2E_PASSWORD`. Durante a migração,
aceita também as chaves locais legadas `STUDIO_APP_E2E_*`, mas sempre exporta
as variáveis com o prefixo `BACKOFFICE_APP_E2E_`. As contas fixas do seed e
o namespace de sessão do navegador são preservados.
