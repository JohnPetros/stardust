---
title: Vídeos de apresentação dos planetas e de encerramento da trilha na Galáxia
status: completed
revision: 1
source:
  - type: issue
    ref: https://github.com/JohnPetros/stardust/issues/681
  - type: prd
    ref: documentation/prds/space/galaxy-page-prd.md
    revision: last_updated_at 2026-12-02
    requirements: [RP-05, RP-06, RP-07, RP-10, RP-11]
    journeys: [JN-07, JN-08, JN-09]
  - type: prd
    ref: documentation/prds/lesson/story-narrative-prd.md
    revision: last_updated_at 2026-11-14
    requirements: [RP-11]
  - type: direct-request
    ref: Decisões de design Q1–Q8 (registro de revisão de design de 2026-12-02), decisões de grilling Q9–Q15 e revisão de design em cinco seções, confirmadas nesta task em 2026-12-02
scope:
  - packages/core/src/space
  - packages/core/src/storage
  - apps/server/src/database
  - apps/server/src/tests/hono/routes/space
  - apps/web/src/ui/global/widgets/components/VideoDialog
  - apps/web/src/ui/space/widgets/pages/Space/Planet
  - apps/web/src/ui/lesson/widgets/pages/Ending
  - apps/web/src/rpc
  - apps/web/src/app/lesson/ending
  - apps/web/tests
  - scripts
  - documentation/architecture.md
  - documentation/tooling.md
  - documentation/infrastructure.md
  - documentation/features/space/galaxy-trail/spec.md
last_updated_at: 2026-12-04
---

# Context and scope

## Resultado delimitado

A [Issue #681](https://github.com/JohnPetros/stardust/issues/681) completa a Galáxia com os vídeos
que a entrega da trilha ([`galaxy-trail/spec.md`](../galaxy-trail/spec.md), Issues #613 e #667)
deixou de fora. Depois desta entrega:

- abrir um planeta liberado continua sendo um único clique: o sistema registra a abertura, libera a
  primeira estrela e toca a animação do cadeado; ao término dela, um diálogo apresenta o planeta e
  reproduz seu vídeo de apresentação;
- um planeta aberto volta a ser acionável: a placa é o único controle e reabre o diálogo ("Rever
  vídeo"), sem a animação do cadeado e sem alterar progresso, estrelas ou recompensas;
- o diálogo trata carregamento, som (com início sem som quando a preferência está desligada ou o
  navegador bloqueia o som), movimento reduzido, fim do vídeo e falha com nova tentativa;
- a página de encerramento (`/lesson/ending`) apresenta o vídeo de encerramento da primeira galáxia
  antes dos agradecimentos, que podem ser alcançados a qualquer momento;
- o catálogo informa o vídeo de cada planeta e o vídeo de encerramento de cada galáxia; a Web não
  associa vídeos por conta própria. O vídeo de Aurora é o definitivo; os outros nove planetas e o
  encerramento usam um vídeo provisório compartilhado, substituível sem mudança de código.

Classificação: **full**. A entrega cruza `space` e `lesson`, adiciona colunas e migrations, muda o
seed e os scripts de storage e altera dois fluxos da Web.

## Fora do escopo

- Roteiro, animação, áudio e renderização dos vídeos, incluindo o de Aurora. O MP4 final de Aurora
  é uma dependência fornecida pelo usuário: a entrega não é concluída sem ele (DT-08).
- Cadastro ou troca de vídeos pelo Backoffice ou pelo Studio.
- Encerramento por galáxia e vídeos de outras galáxias (Q13).
- Abertura do planeta, animação do cadeado e FAB (entregues pela trilha), além do conteúdo das
  estrelas.
- Mudanças na página de agradecimentos além de o vídeo precedê-la.
- A correção do toggle de som da aplicação (commit `3c1212f57`, fora desta Spec).
- Upload dos vídeos para o storage de produção: passo manual do release, como as imagens dos
  planetas (DT-09).

## Decisões de grilling registradas

| ID  | Decisão |
| --- | ------- |
| Q1  | O X e o Escape do diálogo de encerramento fecham o vídeo e revelam os agradecimentos, como "Pular para os agradecimentos". |
| Q2  | Ao fim do vídeo de apresentação, o diálogo permanece no último quadro com "Assistir de novo" e "Fechar". |
| Q3  | O PRD diz "primeira estrela" (`last_updated_at` 2026-12-02). |
| Q4  | Planeta aberto: "Aberto" na linha de meta e "Rever vídeo" como indicação; a placa (Desktop) ou o card (Mobile) é o único controle. |
| Q5  | Os frames de encerramento ficam em `Espaço / Galáxia`. |
| Q6  | A nota do rodapé aparece só na primeira abertura do planeta. |
| Q7  | O diálogo Mobile desenhado à mão é dívida registrada; a Web usa o componente. |
| Q8  | A arte do planeta no diálogo vem do catálogo (a mesma imagem do mapa). |
| Q9  | Colunas de nome de arquivo `planets.presentation_video` e `galaxies.closing_video`; pastas `videos/planets` e `videos/galaxies`; endereço = CDN + pasta + nome. |
| Q10 | MP4s versionados em `apps/server/src/database/seeders/assets/videos/` (Aurora definitivo + um provisório compartilhado), enviados pelos scripts de seed local e de staging. |
| Q11 | Spec nova; substitui Q11 e CA-33 de `galaxy-trail/spec.md`, que recebe nota no histórico. |
| Q12 | Colunas `NOT NULL` com o provisório como valor padrão. |
| Q13 | O acesso ao encerramento continua por `hasCompletedSpace`; o vídeo é o da primeira galáxia do catálogo. |
| Q14 | O controle de som afeta só o vídeo em reprodução; nada é persistido. |
| Q15 | Vídeos do catálogo em MP4 (H.264/AAC); as suítes Playwright servem um clipe WebM de teste; o smoke manual usa o Google Chrome instalado. |

# Implementation Contract

## Requisitos funcionais

| RF    | Requisito | Rastreabilidade |
| ----- | --------- | --------------- |
| RF-01 | O catálogo informa o vídeo de apresentação de cada planeta e o vídeo de encerramento de cada galáxia, com o provisório como padrão e o definitivo em Aurora. | RP-10, RP-11, Issue #681 |
| RF-02 | Os vídeos ficam no storage em `videos/planets` e `videos/galaxies`; o seed local e o de staging os enviam. | RP-10, RP-11, Q10 |
| RF-03 | Abrir um planeta liberado apresenta o diálogo ao término da animação do cadeado (ou da transição curta), no mesmo clique, sem condicionar a abertura ao vídeo. | RP-10, JN-08 |
| RF-04 | Um planeta aberto reabre o diálogo pela placa, sem animação do cadeado e sem efeito em progresso; um planeta bloqueado não abre o diálogo. | RP-10, RP-05, JN-09 |
| RF-05 | O diálogo reproduz o vídeo com os estados carregando, reproduzindo, sem som, movimento reduzido, concluído e falha com nova tentativa, e um controle de som local. | RP-10, RP-11 |
| RF-06 | O diálogo pode ser pulado ou fechado a qualquer momento, é operável por teclado, devolve o foco ao planeta e cabe no Mobile. | RP-07, RP-10 |
| RF-07 | A página de encerramento apresenta o vídeo de encerramento antes dos agradecimentos, sem bloqueá-los, mantendo o acesso atual. | RP-06, RP-11, JN-07 |

## Critérios de aceitação

| CA    | RF    | Given | When | Then | Expected evidence |
| ----- | ----- | ----- | ---- | ---- | ----------------- |
| CA-01 | RF-01 | `db:test` aplicado e o catálogo da `0007` presente | `GET /space/galaxies/logica-de-programacao/planets` | Cada `PlanetDto` traz `presentationVideo`; Aurora traz `planet-aurora-presentation.mp4` e os outros nove `planet-provisional-presentation.mp4` | AV-03, AV-04 |
| CA-02 | RF-01 | Uma galáxia publicada e uma anunciada | `GET /space/galaxies` | A publicada traz `closingVideo: 'galaxy-provisional-closing.mp4'`; a anunciada traz `closingVideo: null` | AV-02, AV-03 |
| CA-03 | RF-01 | Um planeta e uma galáxia inseridos sem as colunas de vídeo | A linha é lida | Recebem os valores padrão provisórios | AV-03, AV-04 |
| CA-04 | RF-01 | DTOs com e sem vídeo | `Planet.create` / `Galaxy.create` e `dto` | Expõem `Text` com o nome do arquivo, ou `null` quando ausente, e o `dto` devolve o mesmo valor | AV-01 |
| CA-05 | RF-02 | — | `FileStorageFolderPath.createAsVideosPlanets()` e `createAsVideosGalaxies()` | Valores `videos/planets` e `videos/galaxies`, aceitos por `create` | AV-01 |
| CA-06 | RF-02 | MinIO local | `pnpm --filter @stardust/server run storage:seed` | Envia `videos/planets/planet-aurora-presentation.mp4`, `videos/planets/planet-provisional-presentation.mp4` e `videos/galaxies/galaxy-provisional-closing.mp4` como `video/mp4`, com leitura pública, remove chaves antigas desses prefixos e mantém as imagens e Lotties | AV-05 |
| CA-07 | RF-02 | Ambiente de staging | Plano de upload de `seed-staging-assets.mjs` | Contém exatamente as dez imagens e as três chaves de vídeo; as guardas recusam antes de qualquer rede | AV-05 |
| CA-08 | RF-03 | Planeta liberado e ainda não aberto, sem movimento reduzido | O aluno aciona o planeta | A abertura é registrada, o cadeado anima por 2000 ms e, ao término, o diálogo abre sem segunda ação, com imagem, nome e conceito do planeta, a nota "A primeira estrela de <planeta> já está disponível." e o vídeo começando sozinho | AV-06, AV-08 |
| CA-09 | RF-03 | Movimento reduzido, ou Lottie do cadeado que não carrega | O aluno aciona o planeta | O cadeado some em 400 ms e o diálogo abre em seguida | AV-06, AV-08 |
| CA-10 | RF-03 | `PUT /profile/users/planets/:id/open` falha | O aluno aciona o planeta | Toast "Não foi possível abrir <planeta>. Tente de novo."; nenhum diálogo; o planeta continua liberado | AV-06 |
| CA-11 | RF-03 | Vídeo que não carrega | O aluno abre o planeta e fecha o diálogo | O planeta continua aberto, sem cadeado, com a primeira estrela disponível | AV-08 |
| CA-12 | RF-04 | Planeta já aberto | O aluno aciona a placa ("Rever vídeo") | O diálogo abre sem animação do cadeado, sem a nota do rodapé e sem requisição de escrita; progresso inalterado | AV-06, AV-08 |
| CA-13 | RF-04 | Planeta bloqueado | O aluno clica no planeta | Nenhum diálogo e nenhum vídeo; a placa mostra a condição de liberação | AV-06 |
| CA-14 | RF-05 | Preferência de som ligada e reprodução com som permitida | O vídeo fica pronto | Estado reproduzindo com som; o controle de som alterna mudo e com som; o cookie de preferência não é alterado | AV-07 |
| CA-15 | RF-05 | Preferência de som desligada, ou `play()` com som rejeitado | O vídeo fica pronto | Reproduz sem som, com a etiqueta "Som desligado" e o controle de som disponível | AV-07, AV-08 |
| CA-16 | RF-05 | Preferência por movimento reduzido | O diálogo abre | O vídeo fica parado no início, com trilha vazia e a ação "Reproduzir"; ao acioná-la, reproduz | AV-07, AV-08 |
| CA-17 | RF-05 | O vídeo dispara `error` | — | Estado de falha com mensagem e "Tentar novamente"; acioná-la recarrega a fonte e volta a carregando | AV-07, AV-08 |
| CA-18 | RF-05 | Vídeo de apresentação reproduzindo | O vídeo termina | O diálogo permanece no último quadro com "Assistir de novo" (reinicia) e "Fechar" no rodapé | AV-07 |
| CA-19 | RF-05 | Vídeo ainda carregando | — | "Carregando vídeo…" com indicador; reproduzir e trilha desabilitados, tempos ocultos; pular e fechar ativos | AV-07 |
| CA-20 | RF-06 | Diálogo de apresentação aberto | O aluno aciona "Pular vídeo", "Fechar", o X ou Escape | O diálogo fecha e o foco vai para o botão do planeta (`#planet-<id>`) | AV-06, AV-08 |
| CA-21 | RF-06 | Diálogo aberto em 1280 × 800 e em 390 × 844 | Navegação por teclado | Pular, fechar, reproduzir, som e tentar novamente têm nomes acessíveis, foco visível e alvos de 44 px; no Mobile não há scroll horizontal | AV-07, AV-08, VV-03 |
| CA-22 | RF-07 | Conta sem `hasCompletedSpace` | Acessa `/lesson/ending` | `notFound`, como hoje | AV-09 |
| CA-23 | RF-07 | Conta com `hasCompletedSpace` | Acessa `/lesson/ending` pelo link "Agradecimentos." do mapa | O diálogo de encerramento apresenta o `closingVideo` do primeiro item publicado de `GET /space/galaxies` (ordenado por `position`) antes dos agradecimentos | AV-09, AV-10 |
| CA-24 | RF-07 | Diálogo de encerramento aberto | "Pular para os agradecimentos", X, Escape ou o fim do vídeo | O diálogo fecha, os agradecimentos aparecem e só então a barra de progresso começa | AV-09, AV-10 |
| CA-25 | RF-07 | Vídeo de encerramento que não carrega, ou `GET /space/galaxies` que falha | — | Na falha do vídeo, "Ir para os agradecimentos" é a ação principal e "Tentar novamente" a secundária; na falha do catálogo, os agradecimentos aparecem direto | AV-09, AV-10 |
| CA-26 | RF-07 | Conta que já viu o encerramento | Acessa o encerramento de novo | O vídeo é apresentado de novo; nenhuma requisição de escrita nem recompensa | AV-10 |
| CA-27 | RF-03, RF-05 | Os oito frames Desktop dos diálogos | Captura Playwright em 1280 × 800 do mesmo estado | Composição, hierarquia, tipografia, cores, ícones, espaçamento e controles de 44 px iguais ao frame, salvo as divergências aprovadas | VV-01, VV-02 |
| CA-28 | RF-04 | Planeta aberto no Desktop e no Mobile | Captura Playwright em 1280 × 800 e 390 × 844 | Placa com "✓ Aberto ·" na meta e "Rever vídeo" como indicação, iguais aos frames; placas liberada e bloqueada sem regressão | VV-04 |
| CA-29 | RF-01, RF-03 | Stack local com seed e o MP4 final de Aurora | O aluno abre Aurora no Google Chrome | O vídeo definitivo de Aurora é reproduzido com áudio | MV-01 |

## Design Contract

Fonte visual canônica: canvas Doop `StarDust` (https://doop.design/c/iTvx3bvEsu), páginas
`🖥️ Desktop` e `📱 Mobile`, seções `Galáxia · Trilha` e `Galáxia · Trilha (mobile)`. Registro de
revisão: [`documentation/design-reviews/space/galaxy-page-prd.md`](../../../design-reviews/space/galaxy-page-prd.md)
(`verdict: pass`, `prd_last_updated_at: 2026-12-02`, `doop_updated_at: 2026-12-02T18:43:43.562Z`).
Builders e reviewers inspecionam os frames e componentes pelo Doop MCP; nenhuma medida ou token é
copiado para esta Spec.

Componentes do canvas e seus correspondentes no código:

- `VideoDialog` (rev 6), propriedades `state` (`loading | playing | muted | reduced | ended | error`)
  e `header` (`planet | plain`) → widget global `VideoDialog`, com os mesmos estados e variantes.
- `PlanetHeader` (Desktop, rev 2) e `MapPlanet` (Mobile, rev 6) → `PlanetHeader` interno de
  `PlanetView.tsx`, único e responsivo.

### Matriz de referências visuais

| Surface / route | State / viewport | Doop page / frame / components | CA / VV | Allowed deviations |
| --------------- | ---------------- | ------------------------------ | ------- | ------------------ |
| `/space/[galaxySlug]` diálogo de apresentação | reproduzindo, 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de apresentação / Desktop` / `VideoDialog` | CA-08, CA-14 / VV-01 | Imagem real do planeta no lugar do círculo (Q8) |
| idem | carregando, 1280 × 800 | Desktop / `… / Diálogo de vídeo de apresentação / carregando / Desktop` | CA-19 / VV-01 | idem |
| idem | sem som, 1280 × 800 | Desktop / `… / Diálogo de vídeo de apresentação / sem som / Desktop` | CA-15 / VV-01 | idem |
| idem | movimento reduzido, 1280 × 800 | Desktop / `… / Diálogo de vídeo de apresentação / movimento reduzido / Desktop` | CA-16 / VV-01 | idem |
| idem | concluído, 1280 × 800 | Desktop / `… / Diálogo de vídeo de apresentação / vídeo concluído / Desktop` | CA-18 / VV-01 | idem |
| idem | falha ao carregar, 1280 × 800 | Desktop / `… / Diálogo de vídeo de apresentação / falha ao carregar / Desktop` | CA-17 / VV-01 | idem |
| idem | reproduzindo, 390 × 844 | Mobile / `Espaço / Galáxia / Diálogo de vídeo de apresentação / Mobile` | CA-21 / VV-03 | Construído pelo componente, não pelo HTML do frame (Q7); imagem real (Q8) |
| idem | demais estados, 390 × 844 | Mobile / mesmo frame, com o conteúdo do estado Desktop correspondente | CA-21 / VV-03 | idem |
| `/lesson/ending` diálogo de encerramento | reproduzindo, 1280 × 800 | Desktop / `Espaço / Galáxia / Diálogo de vídeo de encerramento / Desktop` / `VideoDialog header=plain` | CA-23 / VV-02 | Nenhum |
| idem | falha ao carregar, 1280 × 800 | Desktop / `… / Diálogo de vídeo de encerramento / falha ao carregar / Desktop` | CA-25 / VV-02 | Nenhum |
| idem | carregando, sem som, movimento reduzido | Sem frame: estados do `VideoDialog` com `header=plain` (decisão do registro) | CA-24 / VV-02 | Estado sem frame |
| `/space/[galaxySlug]` mapa | planeta aberto, 1280 × 800 | Desktop / `Espaço / Galáxia / planeta aberto / Desktop` / `PlanetHeader` | CA-12, CA-28 / VV-04 | Nenhum |
| idem | planeta aberto, 390 × 844 | Mobile / `Espaço / Galáxia / planeta aberto / Mobile` / `MapPlanet` | CA-12, CA-28 / VV-04 | Quebra de "concluídas" em segunda linha, registrada como dívida |
| idem | regressão das placas liberada e bloqueada | Desktop / `Espaço / Galáxia / Desktop`, `… / planeta liberado / Desktop`, `… / FAB de retorno / Desktop`; Mobile / `Espaço / Galáxia / Mobile`, `… / planeta liberado / Mobile`, `… / planeta bloqueado / Mobile`, `… / FAB de retorno / Mobile` | CA-28 / VV-04 | Nenhuma mudança |

### Precedência e divergências

- Precedência: tokens e componentes do repositório; comportamento dos componentes compartilhados
  (`Dialog` Radix, `Button`, `Icon`); frames e componentes do canvas.
- Divergências aprovadas: imagem real do planeta (Q8); diálogo Mobile construído pelo componente
  (Q7); estados do encerramento sem frame reutilizam os estados do componente. Qualquer outra
  diferença visual é defeito.
- O registro de revisão lista como dívida não bloqueante: altura de linha literal do título do
  `VideoDialog`, botões secundários redesenhados no componente, literais pré-existentes nas placas e
  o card bloqueado Mobile sem ícone de cadeado na meta. A Web usa tokens existentes; nenhum token
  novo é criado.

### Matriz de auditoria estrutural

| Widget | Entry Point | View | Hook | Regra |
| ------ | ----------- | ---- | ---- | ----- |
| `VideoDialog` (novo, global) | `index.tsx`: lê `useAudioContext().isAudioDisabled` e `useReducedMotion()` | `VideoDialogView.tsx`: só renderiza; recebe `videoRef` e handlers | `useVideoDialog.ts`: estado, `<video>`, autoplay, som, retry | `ui-layer-rules.md` (Widget, hook sem context) |
| `Planet` | `index.tsx`: resolve `useFileStorage` da imagem e do vídeo | `PlanetView.tsx`: placa aberta como botão, `VideoDialog` | `usePlanet.ts`: abertura, diálogo, foco | idem |
| `PlanetLock` | `index.tsx`: repassa `onOpeningEnd` | `PlanetLockView.tsx` (inalterada) | `usePlanetLock.ts`: chama `onOpeningEnd` | idem |
| `EndingPage` | `index.tsx`: recebe `closingVideo`, resolve `useFileStorage` | `EndingPageView.tsx`: diálogo antes dos agradecimentos | `useEndingPage.ts`: visibilidade do vídeo e início da barra | idem |

# Technical Contract

## Decisões técnicas

| ID | Decisão | Evidência | Alternativas | Impacto |
| -- | ------- | --------- | ------------ | ------- |
| DT-01 | Vídeos como nome de arquivo no catálogo, resolvidos pela Web com `useFileStorage(FileStorageFolderPath, nome)` | `planets.image` e `galaxies.animation` usam o mesmo padrão; `useFileStorage` monta `CDN/pasta/nome` | URL completa; convenção por slug (Q9) | Trocar um vídeo provisório é trocar o arquivo ou o nome no banco |
| DT-02 | `presentation_video` e `closing_video` `NOT NULL` com padrões `planet-provisional-presentation.mp4` e `galaxy-provisional-closing.mp4` | Backoffice cria planetas sem vídeo (`createPlanet`) e está fora do escopo (Q12) | Nullable; obrigatório sem padrão | Todo planeta e galáxia tem vídeo; o Backoffice segue funcionando |
| DT-03 | `PlanetDto.presentationVideo?`, `GalaxyDto.closingVideo?` e `GalaxySummaryDto.closingVideo?` opcionais; entidades guardam `Text \| null` | Precedente `PlanetDto.concept?`; fakers, mappers Supabase legados e testes literais continuam compilando | Campos obrigatórios em todos os consumidores | O Server sempre envia o valor; a Web trata `null` como ausência de vídeo (DT-07) |
| DT-04 | `DrizzlePlanetMapper` lê a coluna em `catalog()` e não a escreve em `persistenceCatalog()` | A atualização do Backoffice (`PUT /space/planets/:id`) persiste só nome, imagem e conceito | Escrever de volta | A atualização nunca apaga o vídeo; inserções usam o padrão do banco. Restrição de código verificada na revisão de implementação: não há teste da rota de atualização de planeta e criá-lo fica fora do escopo |
| DT-05 | Duas migrations: `0010` gerada (colunas com padrão) e `0011` customizada (vídeo definitivo de Aurora) | `database-rules.md` e o precedente `0007` (customizada com dados) / `0008` (gerada) | Uma migration customizada com DDL | Um caminho único para local, staging e produção |
| DT-06 | Vídeo de encerramento pela lista `GET /space/galaxies` (`ListGalaxiesUseCase`, já ordenada por `position` no repositório); a Action só orquestra: toma o `closingVideo` do primeiro item publicado | `hasCompletedSpace` certifica a primeira galáxia (Q13); `SpaceService.fetchGalaxies` já existe | `CurrentGalaxyDto`; trilha por galáxia | Nenhum endpoint novo; o encerramento por galáxia fica para a entrega da segunda galáxia |
| DT-07 | Sem vídeo resolvido (`null`), a Web não abre o diálogo nem oferece "Rever vídeo", e o encerramento vai direto aos agradecimentos | Defesa de tipo para DT-03; inalcançável com o Server atual | Abrir o diálogo em falha | Nenhum estado de UI novo |
| DT-08 | MP4 final de Aurora fornecido pelo usuário em `apps/server/src/database/seeders/assets/videos/planets/planet-aurora-presentation.mp4` | Renders do Motion Studio ficam fora do Git; a issue exige o vídeo definitivo | Gerar placeholder com o nome definitivo | Bloqueia apenas CA-29 e a conclusão até o arquivo existir |
| DT-09 | Produção recebe os vídeos por upload manual no release | `seed-staging-assets.mjs` recusa produção; as imagens dos planetas seguiram o mesmo caminho | Script de produção | Registrado no PR e no release |
| DT-10 | Vídeos do catálogo em MP4 (H.264/AAC); Playwright intercepta a requisição do vídeo e serve `apps/web/tests/fixtures/videos/test-clip.webm` (< 100 KB) | O Chromium do Playwright não decodifica H.264 (Q15); o Google Chrome local decodifica | Somente WebM; ambos os formatos | O smoke manual usa `--browser=chrome`. Nenhuma Rule define onde ficam fixtures binárias do Playwright: `apps/web/tests/fixtures/` é uma exceção aprovada nesta Spec e a lacuna é registrada no PR |
| DT-11 | O diálogo usa o `Dialog` Radix global; o `VideoDialog` vive em `ui/global/widgets/components` | Usado por `space` e por `lesson` | Duplicar por módulo | Um widget, dois consumidores |
| DT-12 | O fim da animação do cadeado sai de `usePlanetLock` por `onOpeningEnd`, chamado uma vez quando `isOpeningDone` passa a verdadeiro | O término hoje é um timer interno (2000/400 ms) sem callback | `usePlanet` duplicar o timer | A mesma fonte de tempo governa cadeado e diálogo |

## Conceitos novos

### Vídeos do catálogo (`space`)

- **Propósito:** permitir que o catálogo diga qual arquivo cada planeta e cada galáxia reproduzem.
- **Dono:** módulo `space` do Core (entidades `Planet` e `Galaxy`) e camada Database do Server.
- **Fonte de verdade:** as colunas `planets.presentation_video` e `galaxies.closing_video`. A Web só
  lê os nomes e monta o endereço com `FileStorageFolderPath.createAsVideosPlanets()` /
  `createAsVideosGalaxies()` e o CDN.
- **Ciclo de vida:** a `0010` dá o provisório a todas as linhas; a `0011` aponta Aurora para o
  definitivo; trocar um provisório é enviar outro arquivo ou atualizar o nome por migration.
- **Exemplo:** Aurora → `videos/planets/planet-aurora-presentation.mp4`; Trívia →
  `videos/planets/planet-provisional-presentation.mp4`; galáxia → `videos/galaxies/galaxy-provisional-closing.mp4`.

### Diálogo de vídeo (`VideoDialog`, Web global)

- **Propósito:** reproduzir um vídeo pré-renderizado num diálogo acessível, com os estados do
  componente `VideoDialog` do canvas.
- **Entradas (props do Entry Point):** `isOpen: boolean`, `videoUrl: string`,
  `header: { kind: 'planet'; imageUrl: string; name: string; concept: string | null } | { kind: 'plain'; title: string }`,
  `note: string | null`, `skipLabel: string`, `onSkip(): void`, `onClose(): void`,
  `onEnded(): void` (opcional), `errorPrimaryAction: { label: string; onClick(): void } | null`.
- **Dependências resolvidas no Entry Point:** `isAudioDisabled` (`useAudioContext`) e
  `isReducedMotion` (`useReducedMotion` de `motion/react`), passados ao hook.
- **Estado (dono: `useVideoDialog`):** `state: 'loading' | 'playing' | 'muted' | 'reduced' | 'ended' | 'error'`,
  `isMuted: boolean`, `isPaused: boolean`, `currentTime: number`, `duration: number`. É estado de
  transporte do vídeo, não de domínio: nada é persistido e nada vai ao Server.
- **Transições:** abre em `loading`; no `canplay`, vai para `reduced` com movimento reduzido, ou chama
  `play()` com som (salvo `isAudioDisabled`, que inicia mudo); `play()` rejeitado tenta de novo mudo e
  vai para `muted`; `ended` → `ended` (o consumidor pode reagir por `onEnded`); `error` → `error`;
  retry chama `load()` e volta a `loading`; replay volta ao início e reproduz.
- **Limpeza:** ao fechar, o vídeo é pausado e os listeners removidos; reabrir recomeça em `loading`.

### Diálogo do planeta (`usePlanet`)

- **Estado:** `videoDialog: { isOpen: boolean; isFirstOpening: boolean }`, local ao planeta.
- **Abertura:** `handleOpen` mantém `PUT` → `refreshTrail` → `isJustOpened`; `handleOpeningEnd`
  (recebido de `PlanetLock`) abre com `isFirstOpening: true`.
- **Rever:** `handleReplay` abre com `isFirstOpening: false` quando o estado é `opened`.
- **Fechamento:** `handleVideoDialogClose` fecha e agenda `document.getElementById('planet-<id>')?.focus()`
  com `setTimeout(0)`, como `useSpacePage.handleSheetClose`, porque o botão "Abrir" desmonta.

### Encerramento com vídeo (`AccessEndingPageAction`, `useEndingPage`)

- **Ação:** mantém o gate `hasCompletedSpace` e passa a receber `SpaceService` para ler o catálogo;
  devolve `{ closingVideo: string | null }`. Leitura apenas; nenhum efeito.
- **Página:** `isClosingVideoVisible` começa verdadeiro quando há vídeo; qualquer saída do vídeo
  (pular, X, Escape, fim, "Ir para os agradecimentos") o torna falso; a barra de progresso só é
  preenchida quando ele é falso.

## Expected file tree

```text
packages/core/src/
├── space/
│   ├── domain/entities/
│   │   ├── Galaxy.ts                                                               [M]
│   │   ├── Planet.ts                                                               [M]
│   │   ├── dtos/
│   │   │   ├── GalaxyDto.ts                                                        [M]
│   │   │   ├── GalaxySummaryDto.ts                                                 [M]
│   │   │   └── PlanetDto.ts                                                        [M]
│   │   ├── fakers/
│   │   │   ├── GalaxiesFaker.ts                                                    [M]
│   │   │   └── PlanetsFaker.ts                                                     [M]
│   │   └── tests/
│   │       ├── Galaxy.test.ts                                                      [M]
│   │       └── Planet.test.ts                                                      [M]
│   └── use-cases/
│       ├── ListGalaxiesUseCase.ts                                                  [M]
│       └── tests/ListGalaxiesUseCase.test.ts                                       [M]
└── storage/
    ├── domain/structures/
    │   ├── FileStorageFolderPath.ts                                                [M]
    │   └── tests/FileStorageFolderPath.test.ts                                     [M]
    └── types/FileStorageFolderPathValue.ts                                         [M]
```

```text
apps/server/src/
├── database/
│   ├── drizzle/
│   │   ├── mappers/space/
│   │   │   ├── DrizzleGalaxyMapper.ts                                              [M]
│   │   │   └── DrizzlePlanetMapper.ts                                              [M]
│   │   ├── migrations/
│   │   │   ├── 0010_add_catalog_videos.sql                                         [G]
│   │   │   ├── 0011_set_aurora_presentation_video.sql                              [N]
│   │   │   └── meta/
│   │   │       ├── 0010_snapshot.json                                              [G]
│   │   │       ├── 0011_snapshot.json                                              [G]
│   │   │       └── _journal.json                                                   [G]
│   │   └── models/space/
│   │       ├── galaxy-model.ts                                                     [M]
│   │       └── planet-model.ts                                                     [M]
│   └── seeders/
│       ├── assets/videos/
│       │   ├── provisional.mp4                                                     [N]
│       │   └── planets/planet-aurora-presentation.mp4                              [N]
│       └── data/seed-catalog.json                                                  [M]
└── tests/hono/routes/space/
    ├── galaxies/
    │   ├── ListGalaxiesRoute.test.ts                                               [M]
    │   └── ListGalaxyPlanetsRoute.test.ts                                          [M]
    └── planets/CreatePlanetRoute.test.ts                                           [M]
```

```text
apps/web/
├── src/
│   ├── app/lesson/ending/
│   │   ├── page.tsx                                                                [M]
│   │   └── tests/page.test.tsx                                                     [N]
│   ├── rpc/
│   │   ├── actions/lesson/
│   │   │   ├── AccessEndingPageAction.ts                                           [M]
│   │   │   └── tests/AccessEndingPageAction.test.ts                                [N]
│   │   └── next-safe-action/lessonActions.ts                                       [M]
│   └── ui/
│       ├── global/widgets/components/VideoDialog/
│       │   ├── index.tsx                                                           [N]
│       │   ├── VideoDialogView.tsx                                                 [N]
│       │   ├── useVideoDialog.ts                                                   [N]
│       │   └── tests/
│       │       ├── VideoDialogView.test.tsx                                        [N]
│       │       └── useVideoDialog.test.ts                                          [N]
│       ├── lesson/widgets/pages/Ending/
│       │   ├── index.tsx                                                           [M]
│       │   ├── EndingPageView.tsx                                                  [M]
│       │   ├── useEndingPage.ts                                                    [M]
│       │   ├── ThanksToUser/ …                                                     (unchanged)
│       │   └── tests/
│       │       ├── EndingPageView.test.tsx                                         [N]
│       │       └── useEndingPage.test.ts                                           [N]
│       └── space/widgets/pages/Space/Planet/
│           ├── index.tsx                                                           [M]
│           ├── PlanetView.tsx                                                      [M]
│           ├── usePlanet.ts                                                        [M]
│           ├── AnimatedSign/AnimatedSignView.tsx                                   [M]
│           ├── PlanetLock/
│           │   ├── index.tsx                                                       [M]
│           │   ├── PlanetLockView.tsx                                              (unchanged)
│           │   ├── usePlanetLock.ts                                                [M]
│           │   └── tests/usePlanetLock.test.ts                                     [M]
│           └── tests/
│               ├── PlanetView.test.tsx                                             [M]
│               └── usePlanet.test.ts                                               [M]
└── tests/
    ├── fixtures/videos/test-clip.webm                                              [N]
    ├── lesson/pages/ending.page.test.ts                                            [N]
    └── space/pages/space.page.test.ts                                              [M]
```

```text
scripts/
├── seed-local-assets.mjs                                                           [M]
├── seed-staging-assets.mjs                                                         [M]
└── tests/
    ├── catalog-videos-migration.integration.test.mjs                               [N]
    └── seed-staging-assets.test.mjs                                                [M]
documentation/
├── architecture.md                                                                 [M]
├── infrastructure.md                                                               [M]
├── tooling.md                                                                      [M]
└── features/space/galaxy-trail/spec.md                                             [M]
```

## Mapa canônico de paths afetados

### packages/core — space

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `packages/core/src/space/domain/entities/dtos/PlanetDto.ts` | Modify | `PlanetDto.presentationVideo?: string \| null` | Nome do arquivo de vídeo do planeta | — | AV-01 |
| `packages/core/src/space/domain/entities/dtos/GalaxyDto.ts` | Modify | `GalaxyDto.closingVideo?: string \| null` | Nome do arquivo de encerramento | — | AV-01 |
| `packages/core/src/space/domain/entities/dtos/GalaxySummaryDto.ts` | Modify | `GalaxySummaryDto.closingVideo?: string \| null` | Presente para publicadas; `null` para anunciadas | — | AV-02 |
| `packages/core/src/space/domain/entities/Planet.ts` | Modify | `get presentationVideo(): Text \| null`; `dto.presentationVideo` | `Text.create` quando presente, senão `null`; round-trip no `dto` | `Text` | AV-01 |
| `packages/core/src/space/domain/entities/Galaxy.ts` | Modify | `get closingVideo(): Text \| null`; `dto.closingVideo` | idem | `Text` | AV-01 |
| `packages/core/src/space/domain/entities/fakers/PlanetsFaker.ts` | Modify | `fakeDto().presentationVideo` | Nome `.mp4` fictício | `faker` | AV-01 |
| `packages/core/src/space/domain/entities/fakers/GalaxiesFaker.ts` | Modify | `fakeDto().closingVideo` | idem | `faker` | AV-01 |
| `packages/core/src/space/domain/entities/tests/Planet.test.ts` | Modify | teste | CA-04 | — | AV-01 |
| `packages/core/src/space/domain/entities/tests/Galaxy.test.ts` | Modify | teste | CA-04 | — | AV-01 |
| `packages/core/src/space/use-cases/ListGalaxiesUseCase.ts` | Modify | `execute(...)` devolve `closingVideo` | Publicada: `galaxy.closingVideo?.value ?? null`; anunciada: `null` | `GalaxiesRepository` | AV-02 |
| `packages/core/src/space/use-cases/tests/ListGalaxiesUseCase.test.ts` | Modify | teste | CA-02 | — | AV-02 |

### packages/core — storage

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `packages/core/src/storage/types/FileStorageFolderPathValue.ts` | Modify | `'videos/planets' \| 'videos/galaxies'` | Valores permitidos | — | AV-01 |
| `packages/core/src/storage/domain/structures/FileStorageFolderPath.ts` | Modify | `static createAsVideosPlanets(): FileStorageFolderPath`; `static createAsVideosGalaxies(): FileStorageFolderPath` | Aceitos pela lista de valores | — | AV-01 |
| `packages/core/src/storage/domain/structures/tests/FileStorageFolderPath.test.ts` | Modify | teste | CA-05 | — | AV-01 |

### apps/server — database

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `apps/server/src/database/drizzle/models/space/planet-model.ts` | Modify | `presentationVideo: text('presentation_video').notNull().default('planet-provisional-presentation.mp4')` | DT-02 | Drizzle | AV-04 |
| `apps/server/src/database/drizzle/models/space/galaxy-model.ts` | Modify | `closingVideo: text('closing_video').notNull().default('galaxy-provisional-closing.mp4')` | DT-02 | Drizzle | AV-04 |
| `apps/server/src/database/drizzle/mappers/space/DrizzlePlanetMapper.ts` | Modify | `catalog()` inclui `presentationVideo` | Lê, não escreve (DT-04) | `Planet` | AV-03 |
| `apps/server/src/database/drizzle/mappers/space/DrizzleGalaxyMapper.ts` | Modify | `toEntity()` inclui `closingVideo` | Lê a coluna | `Galaxy` | AV-03 |
| `apps/server/src/database/drizzle/migrations/0010_add_catalog_videos.sql` | Generate | `pnpm --filter @stardust/server run db:generate -- --name add_catalog_videos` a partir dos models | Adiciona as duas colunas `NOT NULL` com padrão | models | AV-04 |
| `apps/server/src/database/drizzle/migrations/0011_set_aurora_presentation_video.sql` | Create | `db:generate -- --custom --name set_aurora_presentation_video`, depois o SQL | `UPDATE planets SET presentation_video = 'planet-aurora-presentation.mp4' WHERE id = '8f63bbe8-1a61-5e02-8203-02b2cced2c0e'`, com SQL inverso no cabeçalho | `0010` | AV-04 |
| `apps/server/src/database/drizzle/migrations/meta/0010_snapshot.json` | Generate | snapshot de `0010` | Gerado | — | — |
| `apps/server/src/database/drizzle/migrations/meta/0011_snapshot.json` | Generate | snapshot de `0011` | Gerado | — | — |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | entradas `0010` e `0011` | Gerado | — | — |
| `apps/server/src/database/seeders/data/seed-catalog.json` | Modify | `presentation_video` em todas as linhas de `planets`; `closing_video` em todas as de `galaxies` | Igual ao estado após `0011` | `SpaceSeeder` | AV-04 |
| `apps/server/src/database/seeders/assets/videos/provisional.mp4` | Create | clipe provisório compartilhado; não espelha uma chave: os scripts o enviam como `videos/planets/planet-provisional-presentation.mp4` e `videos/galaxies/galaxy-provisional-closing.mp4` | MP4 H.264/AAC, até 5 MB | — | AV-05 |
| `apps/server/src/database/seeders/assets/videos/planets/planet-aurora-presentation.mp4` | Create | vídeo definitivo de Aurora (fornecido pelo usuário, DT-08) | MP4 H.264/AAC 1920 × 1080, comprimido | — | MV-01 |

### apps/server — testes de rota

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `apps/server/src/tests/hono/routes/space/galaxies/ListGalaxyPlanetsRoute.test.ts` | Modify | teste | CA-01, CA-03 (planeta criado pela `SpaceFixture` recebe o padrão) | `HonoFixture`, `SpaceFixture` | AV-03 |
| `apps/server/src/tests/hono/routes/space/planets/CreatePlanetRoute.test.ts` | Modify | teste | CA-03 (planeta criado pela rota responde `presentationVideo: null` e persiste o padrão) | `HonoFixture`, `SpaceFixture` | AV-03 |
| `apps/server/src/tests/hono/routes/space/galaxies/ListGalaxiesRoute.test.ts` | Modify | teste | CA-02, CA-03 | idem | AV-03 |

### apps/web — RPC e rota

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `apps/web/src/rpc/actions/lesson/AccessEndingPageAction.ts` | Modify | `AccessEndingPageAction(service: SpaceService): Action<void, { closingVideo: string \| null }>` | Gate inalterado; `closingVideo` do primeiro item `published` da lista ordenada pelo Server; falha do catálogo → `null` | `SpaceService` (Core), `User` | AV-09 |
| `apps/web/src/rpc/actions/lesson/tests/AccessEndingPageAction.test.ts` | Create | teste | CA-22, CA-23, CA-25 | `ts-jest-mocker` | AV-09 |
| `apps/web/src/rpc/next-safe-action/lessonActions.ts` | Modify | `accessEndingPage` compõe `NextServerRestClient` + `SpaceService` | Sem input | — | AV-09 |
| `apps/web/src/app/lesson/ending/page.tsx` | Modify | `Ending()` passa `closingVideo` a `EndingPage` | `notFound` preservado | `lessonActions` | AV-09 |
| `apps/web/src/app/lesson/ending/tests/page.test.tsx` | Create | teste | CA-23: a página repassa `closingVideo` a `EndingPage` (o `notFound` de CA-22 é provado no teste da Action) | mock de `@/rpc/next-safe-action/lessonActions` | AV-09 |

### apps/web — VideoDialog

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `apps/web/src/ui/global/widgets/components/VideoDialog/index.tsx` | Create | `VideoDialog(props: VideoDialogProps)` | Resolve `isAudioDisabled` e `isReducedMotion`; conecta hook e View | `useAudioContext`, `useReducedMotion` | AV-08, AV-10 |
| `apps/web/src/ui/global/widgets/components/VideoDialog/VideoDialogView.tsx` | Create | `VideoDialogView(props)` | Renderiza os seis estados e as duas variantes do componente Doop; sem efeitos | `Dialog`, `Button`, `Icon` | AV-07 |
| `apps/web/src/ui/global/widgets/components/VideoDialog/useVideoDialog.ts` | Create | `useVideoDialog({ isOpen, isAudioDisabled, isReducedMotion, onEnded? })` → `{ videoRef, state, isMuted, isPaused, currentTime, duration, handleCanPlay, handleError, handleEnded, handleTimeUpdate, handleTogglePlay, handleToggleSound, handleRetry, handleReplay }` | Transições de "Conceitos novos" | — | AV-07 |
| `apps/web/src/ui/global/widgets/components/VideoDialog/tests/useVideoDialog.test.ts` | Create | teste | CA-14 a CA-19 | `renderHook` | AV-07 |
| `apps/web/src/ui/global/widgets/components/VideoDialog/tests/VideoDialogView.test.tsx` | Create | teste | CA-14 a CA-21, CA-25 | `render`, mock de `Dialog` | AV-07 |

### apps/web — planeta

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/index.tsx` | Modify | `Planet` chama `useFileStorage(FileStorageFolderPath.createAsVideosPlanets(), planet.presentationVideo?.value ?? '')` sempre (regra de hooks) e deriva `videoUrl: string \| null` pela existência do nome | `null` sem vídeo (DT-07) | `useFileStorage` | AV-08 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/usePlanet.ts` | Modify | `usePlanet(params)` → `{ handleOpen, handleOpeningEnd, handleReplay, handleVideoDialogClose, view }`; `view.videoDialog`, `view.isReplayable`, `view.buttonId` | "Diálogo do planeta" | — | AV-06 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetView.tsx` | Modify | `PlanetHeader` aberto vira `<button id="planet-<id>" aria-label="Rever vídeo de <planeta>">`; meta "✓ Aberto ·"; renderiza `VideoDialog` | Liberado e bloqueado inalterados | `VideoDialog`, `PlanetLock` | AV-06 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/AnimatedSign/AnimatedSignView.tsx` | Modify | `TONE_CLASS_NAME.success` | CA-28: a placa aberta ganha largura máxima de 368 px no Desktop; conceitos longos ainda quebram linha | — | VV-04 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/tests/usePlanet.test.ts` | Modify | teste | CA-08 a CA-13, CA-20 | `GalaxyTrail` real | AV-06 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/tests/PlanetView.test.tsx` | Modify | teste | CA-12, CA-13, CA-28 | mock de `VideoDialog` | AV-06 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetLock/index.tsx` | Modify | `PlanetLock({ planetState, isJustOpened, onOpeningEnd })` | Repassa ao hook | `useReducedMotion` | AV-06 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetLock/usePlanetLock.ts` | Modify | `Params.onOpeningEnd?: () => void` | Chamado uma vez quando o timer de `opening` ou `fade` termina | — | AV-06 |
| `apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetLock/tests/usePlanetLock.test.ts` | Modify | teste | CA-08, CA-09 | timers falsos | AV-06 |

### apps/web — encerramento

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `apps/web/src/ui/lesson/widgets/pages/Ending/index.tsx` | Modify | `EndingPage({ closingVideo }: { closingVideo: string \| null })` | Chama `useFileStorage(FileStorageFolderPath.createAsVideosGalaxies(), closingVideo ?? '')` sempre e deriva `videoUrl: string \| null` | `useFileStorage` | AV-10 |
| `apps/web/src/ui/lesson/widgets/pages/Ending/useEndingPage.ts` | Modify | `useEndingPage(progressBarRef, hasClosingVideo)` → `{ …atual, isClosingVideoVisible, handleClosingVideoExit }` | A barra só preenche com o vídeo oculto | — | AV-09 |
| `apps/web/src/ui/lesson/widgets/pages/Ending/EndingPageView.tsx` | Modify | `VideoDialog header=plain`, título "Encerramento", `skipLabel` "Pular para os agradecimentos", `errorPrimaryAction` "Ir para os agradecimentos" | Agradecimentos só após a saída | `VideoDialog` | AV-09 |
| `apps/web/src/ui/lesson/widgets/pages/Ending/tests/useEndingPage.test.ts` | Create | teste | CA-24 | timers falsos | AV-09 |
| `apps/web/src/ui/lesson/widgets/pages/Ending/tests/EndingPageView.test.tsx` | Create | teste | CA-23, CA-24, CA-25 | mock de `VideoDialog` | AV-09 |

### apps/web — integração

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `apps/web/tests/fixtures/videos/test-clip.webm` | Create | clipe WebM de teste (VP8/VP9 + Opus, < 100 KB, ≥ 2 s) | Servido no lugar dos MP4 por `page.route` (DT-10) | — | AV-08, AV-10 |
| `apps/web/tests/space/pages/space.page.test.ts` | Modify | cenários de diálogo | CA-08, CA-09, CA-11, CA-12, CA-15, CA-16, CA-17, CA-20, CA-21 | `ServerMock`, `registerSpaceScenario` | AV-08 |
| `apps/web/tests/lesson/pages/ending.page.test.ts` | Create | suíte do encerramento | CA-23 a CA-26; redirecionamento sem sessão | `ServerMock` | AV-10 |

### scripts

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `scripts/seed-local-assets.mjs` | Modify | envia os três objetos de vídeo; valida MP4 (`ftyp` no byte 4); poda e política pública para `videos/planets/` e `videos/galaxies/` | CA-06 | `@aws-sdk/client-s3` | AV-05 |
| `scripts/seed-staging-assets.mjs` | Modify | `buildStagingUploadPlan` inclui as três chaves de vídeo | CA-07; guardas inalteradas | idem | AV-05 |
| `scripts/tests/seed-staging-assets.test.mjs` | Modify | teste | CA-07 | `node:test` | AV-05 |
| `scripts/tests/catalog-videos-migration.integration.test.mjs` | Create | teste | CA-01, CA-03; paridade de `0010`/`0011` com `seed-catalog.json` | PostgreSQL local | AV-04 |

### Documentação

| Path | Change | Declaration | Contract | Dependencies | Tests |
| ---- | ------ | ----------- | -------- | ------------ | ----- |
| `documentation/architecture.md` | Modify | fluxos "Galáxias" (vídeos em `videos/planets` e `videos/galaxies`) e "Deploy do Server em staging" (imagens e vídeos no R2) | Estado implementado | — | — |
| `documentation/tooling.md` | Modify | `storage:seed`: envio dos vídeos, prefixos podados e política pública de `videos/planets/*` e `videos/galaxies/*` | Estado implementado | — | — |
| `documentation/infrastructure.md` | Modify | "Passo de release: vídeos do catálogo" (upload manual ao R2 de produção, `video/mp4`, leitura pública) | DT-09 | — | — |
| `documentation/features/space/galaxy-trail/spec.md` | Modify | nota no histórico de revisões | Q11 e CA-33 substituídos por esta Spec | — | — |

## Detalhamento técnico por camada afetada

- **Core:** sem port, repositório ou caso de uso novo. `ListGalaxiesUseCase` é o único caso de uso
  alterado e fica sob o gate de mutação. Nenhuma importação de framework.
- **Database:** `0010` não exige backfill (o padrão preenche as linhas existentes); não há índice,
  FK nem mudança de RLS ou privilégios. `0011` atualiza uma linha por UUID fixo. Os tipos Drizzle são
  inferidos dos models; os repositórios usam `getTableColumns` e não mudam.
- **REST:** nenhuma rota nova; os DTOs ganham campos opcionais.
- **RPC:** `AccessEndingPageAction` recebe `SpaceService` por parâmetro e não importa `next/*`; a
  composição fica em `lessonActions.ts`.
- **UI:** `VideoDialogView` usa `Dialog.Container` controlado (`open`, `onOpenChange`),
  `Dialog.Content`, `Dialog.Title` e o `<video playsInline preload="auto">` com `ref` do hook; o
  controle de som tem `aria-pressed`; a trilha de progresso é decorativa (`aria-hidden`) com o
  tempo em texto. Os 44 px usam o token de altura de controle existente. Responsividade: o
  conteúdo cabe em 390 px sem scroll horizontal.
- **Scripts:** a validação de MP4 recusa outro conteúdo antes de qualquer envio; o provisório é
  enviado nas duas chaves provisórias a partir do mesmo arquivo.

## Runtime Flow

### Abrir um planeta (JN-08)

1. `PlanetHeader` liberado → `usePlanet.handleOpen`.
2. `useOpenPlanetAction.openPlanet` → `PUT /profile/users/planets/:planetId/open` (conta da sessão,
   idempotente) → `refreshTrail` → `isJustOpened = true`. Falha: toast e fim (CA-10).
3. `PlanetLock` entra em `opening` (2000 ms) ou `fade` (400 ms, com movimento reduzido ou falha do
   Lottie); ao fim do timer chama `onOpeningEnd` uma vez.
4. `usePlanet.handleOpeningEnd` abre o diálogo com `isFirstOpening: true`; `VideoDialog` começa em
   `loading` e segue as transições de `useVideoDialog`.
5. Pular, fechar, X ou Escape → `handleVideoDialogClose` → foco em `#planet-<id>`. O vídeo nunca
   escreve nada; a abertura já está gravada no passo 2.

### Rever o vídeo (JN-09)

`PlanetHeader` aberto (`#planet-<id>`) → `usePlanet.handleReplay` → diálogo com
`isFirstOpening: false` (sem nota). Nenhuma requisição; o cadeado continua `hidden`.

### Encerramento (JN-07)

1. `GET /lesson/ending` (RSC) → `lessonActions.accessEndingPage()` → `AccessEndingPageAction`.
2. `User` da sessão: sem `hasCompletedSpace` → `call.notFound()`.
3. `SpaceService.fetchGalaxies()` → `GET /space/galaxies` (lista já ordenada por `position`) →
   primeiro item `published` → `{ closingVideo }`. Falha da resposta → `{ closingVideo: null }`.
4. `EndingPage` monta a URL; com vídeo, o diálogo `header=plain` aparece antes dos agradecimentos;
   qualquer saída → `handleClosingVideoExit` → agradecimentos e barra de progresso.

### Migrations e ambientes

`db:migrate` aplica `0010` e `0011` em local, staging (CD) e produção (release). `storage:seed`
(local) e `seed-staging-assets.mjs` (CD de staging) enviam os vídeos; produção recebe os arquivos
por upload manual antes do deploy (DT-09).

# Verification Contract

## Shared setup

- **Server e integração:** Docker local; `pnpm --filter @stardust/server run db:test` (reset sem seed
  e `db:migrate` até `0011`). Rotas usam `HonoFixture`, `SupabaseFixture.clearDatabase()`,
  `AuthFixture` e `SpaceFixture` (`createGalaxy`, `createPlanet`, cleanup). Nenhum teste de rota
  depende das linhas da `0007`.
- **Migration:** `eval "$(node ./scripts/export-local-database-env.mjs)"` e
  `STARDUST_LOCAL_MIGRATION_TEST=1`; o teste não deixa efeito residual (transação com `ROLLBACK` ou
  reset local), como `scripts/tests/galaxy-trail-migration.integration.test.mjs`.
- **Storage local:** MinIO do `docker-compose.yml`; `pnpm --filter @stardust/server run storage:seed`.
- **Web integração:** `apps/web/playwright.config.ts` (Web em `http://127.0.0.1:3100`,
  `MODE=testing`); `ServerMock` registra `/auth/account`, `/profile/users/id/:id`,
  `/space/galaxies/current`, `/space/galaxies/:slug/planets` (com `presentationVideo`),
  `GET /space/galaxies` (com `closingVideo`) e `PUT /profile/users/planets/:planetId/open`. Cada
  cenário intercepta `**/videos/**` com `page.route`: sucesso serve
  `apps/web/tests/fixtures/videos/test-clip.webm` como `video/webm`; falha usa `route.abort()`.
  Som bloqueado é forçado por `page.addInitScript` que faz `HTMLMediaElement.prototype.play`
  rejeitar com `NotAllowedError` quando `muted` é falso. Movimento reduzido usa
  `page.emulateMedia({ reducedMotion: 'reduce' })`.
- **Manual:** `.env.local` raiz; `db:test`, `db:seed` e `storage:seed`; Server
  `pnpm --filter @stardust/server run dev` (`http://localhost:3334`) e Web
  `pnpm --filter @stardust/web run dev` (`http://localhost:3000`); conta Explorer por
  `eval "$(node ./scripts/export-web-app-e2e-env.mjs --seed)"`; navegador Google Chrome
  (`playwright-cli` com `--browser=chrome`), por causa do H.264. Para o encerramento, a conta recebe
  `has_completed_space = true` no PostgreSQL local; repetir `db:seed` restaura o estado.
- **Doop:** Doop MCP conectado ao canvas `StarDust` (`get_canvas`).

## Automated

### AV-01 — Entidades e pastas de storage

**Criteria:** CA-04, CA-05
**Target / boundary:** `packages/core/src/space/domain/entities/tests/Planet.test.ts`,
`packages/core/src/space/domain/entities/tests/Galaxy.test.ts`,
`packages/core/src/storage/domain/structures/tests/FileStorageFolderPath.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/space/domain/entities/tests/Planet.test.ts src/space/domain/entities/tests/Galaxy.test.ts src/storage/domain/structures/tests/FileStorageFolderPath.test.ts`
**Approval condition:** Os três arquivos executam e passam; cobrem vídeo presente, ausente e
round-trip do `dto`, e os dois valores de pasta novos.

### AV-02 — Lista de galáxias com vídeo de encerramento

**Criteria:** CA-02
**Target / boundary:** `packages/core/src/space/use-cases/tests/ListGalaxiesUseCase.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/space/use-cases/tests/ListGalaxiesUseCase.test.ts`
**Approval condition:** Publicada devolve o nome; anunciada devolve `null`; os campos existentes não
mudam. O gate de mutação do CI cobre o caso de uso.

### AV-03 — Rotas do catálogo

**Criteria:** CA-01, CA-02, CA-03
**Target / boundary:** `apps/server/src/tests/hono/routes/space/galaxies/ListGalaxyPlanetsRoute.test.ts`,
`apps/server/src/tests/hono/routes/space/planets/CreatePlanetRoute.test.ts`,
`apps/server/src/tests/hono/routes/space/galaxies/ListGalaxiesRoute.test.ts`
**Command:** `pnpm --filter @stardust/server run db:test` e
`pnpm --filter @stardust/server run test:hono src/tests/hono/routes/space/galaxies/ListGalaxyPlanetsRoute.test.ts src/tests/hono/routes/space/galaxies/ListGalaxiesRoute.test.ts src/tests/hono/routes/space/planets/CreatePlanetRoute.test.ts`
**Approval condition:** Os testes executam e passam; um planeta e uma galáxia criados sem vídeo pela
`SpaceFixture` respondem com os padrões provisórios; os demais campos permanecem iguais.

### AV-04 — Migrations e seed

**Criteria:** CA-01, CA-03
**Target / boundary:** `scripts/tests/catalog-videos-migration.integration.test.mjs`
**Command:** `eval "$(node ./scripts/export-local-database-env.mjs)" && STARDUST_LOCAL_MIGRATION_TEST=1 node --test scripts/tests/catalog-videos-migration.integration.test.mjs`
**Approval condition:** O teste executa (não é ignorado) e confirma colunas `NOT NULL` com os
padrões, Aurora com o definitivo, os outros nove com o provisório, inserção sem as colunas recebendo
o padrão e igualdade entre o estado após `0011` e `seed-catalog.json`. `db:test` aplica `0000`–`0011`
sem erro.

### AV-05 — Scripts de storage

**Criteria:** CA-06, CA-07
**Target / boundary:** `scripts/tests/seed-staging-assets.test.mjs`; execução de `storage:seed`
**Command:** `node --test scripts/tests/seed-staging-assets.test.mjs`; `pnpm --filter @stardust/server run storage:seed` com o MinIO local
**Approval condition:** O plano de staging contém exatamente as dez imagens e as três chaves de
vídeo, com `video/mp4`; as guardas recusam antes de qualquer rede. `storage:seed` envia os três
vídeos, mantém imagens e Lotties e os objetos respondem `200` pela URL pública do MinIO.

### AV-06 — Planeta e cadeado

**Criteria:** CA-08, CA-09, CA-10, CA-12, CA-13, CA-20, CA-28
**Target / boundary:** `apps/web/src/ui/space/widgets/pages/Space/Planet/tests/usePlanet.test.ts`,
`apps/web/src/ui/space/widgets/pages/Space/Planet/tests/PlanetView.test.tsx`,
`apps/web/src/ui/space/widgets/pages/Space/Planet/PlanetLock/tests/usePlanetLock.test.ts`
**Command:** `pnpm --filter @stardust/web run test:unit -- src/ui/space/widgets/pages/Space/Planet/tests/usePlanet.test.ts src/ui/space/widgets/pages/Space/Planet/tests/PlanetView.test.tsx src/ui/space/widgets/pages/Space/Planet/PlanetLock/tests/usePlanetLock.test.ts`
**Approval condition:** `onOpeningEnd` é chamado uma vez nos caminhos `opening`, `fade` por
movimento reduzido e `fade` por falha, e nunca para planeta já aberto ao carregar; o diálogo abre só
depois dele; rever não chama `openPlanet` nem anima o cadeado; bloqueado não abre; falha mostra o
toast; o foco vai para `planet-<id>`; a placa aberta é botão com nome acessível.

### AV-07 — VideoDialog

**Criteria:** CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-21
**Target / boundary:** `apps/web/src/ui/global/widgets/components/VideoDialog/tests/useVideoDialog.test.ts`,
`apps/web/src/ui/global/widgets/components/VideoDialog/tests/VideoDialogView.test.tsx`
**Command:** `pnpm --filter @stardust/web run test:unit -- src/ui/global/widgets/components/VideoDialog/tests/useVideoDialog.test.ts src/ui/global/widgets/components/VideoDialog/tests/VideoDialogView.test.tsx`
**Approval condition:** Cada transição de "Conceitos novos" é coberta com um `HTMLVideoElement`
simulado (`play` resolvido e rejeitado, `load`, eventos); o som alterna só `muted`; a View mostra os
textos e nomes acessíveis de cada estado e as duas variantes de cabeçalho.

### AV-08 — Jornada da Galáxia

**Criteria:** CA-08, CA-09, CA-11, CA-12, CA-15, CA-16, CA-17, CA-20, CA-21
**Target / boundary:** `apps/web/tests/space/pages/space.page.test.ts`
**Command:** `pnpm --filter @stardust/web run test:integration tests/space/pages/space.page.test.ts`
**Approval condition:** Os cenários novos e os existentes passam em Chromium: abrir → diálogo após o
cadeado → fechar → foco no planeta; rever sem `PUT`; movimento reduzido; som bloqueado; falha →
retry; Mobile 390 × 844 sem scroll horizontal; nenhum erro de console.

### AV-09 — Encerramento (unidade e rota)

**Criteria:** CA-22, CA-23, CA-24, CA-25
**Target / boundary:** `apps/web/src/rpc/actions/lesson/tests/AccessEndingPageAction.test.ts`,
`apps/web/src/app/lesson/ending/tests/page.test.tsx`,
`apps/web/src/ui/lesson/widgets/pages/Ending/tests/useEndingPage.test.ts`,
`apps/web/src/ui/lesson/widgets/pages/Ending/tests/EndingPageView.test.tsx`
**Command:** `pnpm --filter @stardust/web run test:unit -- src/rpc/actions/lesson/tests/AccessEndingPageAction.test.ts src/app/lesson/ending/tests/page.test.tsx src/ui/lesson/widgets/pages/Ending/tests/useEndingPage.test.ts src/ui/lesson/widgets/pages/Ending/tests/EndingPageView.test.tsx`
**Approval condition:** Gate preservado; a Action repassa o `closingVideo` do primeiro item publicado da
resposta, sem reordenar; falha do catálogo →
`null`; a barra só começa depois da saída do vídeo; a falha do vídeo oferece "Ir para os
agradecimentos" como ação principal.

### AV-10 — Jornada do encerramento

**Criteria:** CA-23, CA-24, CA-25, CA-26
**Target / boundary:** `apps/web/tests/lesson/pages/ending.page.test.ts`
**Command:** `pnpm --filter @stardust/web run test:integration tests/lesson/pages/ending.page.test.ts`
**Approval condition:** A rota é alcançada clicando em "Agradecimentos." no mapa (`toHaveURL`); vídeo
→ pular → agradecimentos; falha → "Ir para os agradecimentos"; nenhuma requisição além de `GET`;
sem sessão, redireciona para `/auth/sign-in`.

### AV-11 — Checagens de base aplicáveis

**Scope:** `@stardust/core`, `@stardust/server`, `@stardust/web` e o consumidor `@stardust/backoffice`
(usa `PlanetDto` e `GalaxySummaryDto`); `scripts`.
**Checks:** `pnpm run check:code -w <workspace>` e `pnpm run check:types -w <workspace>` para os
quatro workspaces; `git fetch origin` e `pnpm --filter @stardust/<workspace> run check:complexity`
para core, server e web; `pnpm run check:test-integrity`;
`pnpm run check:spec-implementation documentation/features/space/galaxy-videos/spec.md`;
`pnpm run check:architecture` (nova dependência de `AccessEndingPageAction` em `SpaceService`);
`pnpm run check:changed` como varredura final, agindo sobre o que ele pular. Cobertura de linhas
alteradas e mutação rodam no CI.
**Approval condition:** Todos passam; seleções não vazias; nenhum aviso novo de complexidade acima do
limite de erro.

## Manual

### MV-01 — Aurora no Desktop

**Criteria:** CA-08, CA-12, CA-20, CA-29
**Tool / setup:** Playwright CLI com `--browser=chrome`, 1280 × 800; setup manual.
**Procedure:** Entrar com a conta Explorer; abrir a Galáxia; acionar Aurora; aguardar o diálogo;
ouvir o vídeo definitivo; fechar; acionar "Rever vídeo"; fechar.
**Approval condition:** Diálogo após o cadeado; vídeo de Aurora com áudio; foco de volta em Aurora;
`PUT /profile/users/planets/:id/open` `2xx` uma única vez; objetos de vídeo `200`; console sem erro.

### MV-02 — Mobile

**Criteria:** CA-21, CA-28
**Tool / setup:** idem, 390 × 844, com o planeta seguinte liberado (concluindo as estrelas de Aurora
pelo fluxo, ou estado preparado no banco local).
**Procedure:** Abrir o planeta seguinte; conferir o diálogo; fechar; conferir o card aberto.
**Approval condition:** Sem scroll horizontal; alvos de 44 px; card aberto com "Rever vídeo".

### MV-03 — Encerramento

**Criteria:** CA-23, CA-24
**Tool / setup:** idem, Desktop, conta com `has_completed_space = true` no banco local.
**Procedure:** Abrir a Galáxia; acionar "Agradecimentos."; ver o início do vídeo provisório;
acionar "Pular para os agradecimentos".
**Approval condition:** Vídeo antes dos agradecimentos; agradecimentos e barra após pular;
`GET /space/galaxies` `2xx`.

## Visual

### VV-01 — Diálogo de apresentação, Desktop

**Criteria:** CA-27
**Reference / setup:** Desktop, os seis frames `Espaço / Galáxia / Diálogo de vídeo de apresentação / … / Desktop`
e o componente `VideoDialog` (`header=planet`); 1280 × 800; capturas de AV-08 e MV-01.
**Capture / comparison:** `get_frame_screenshot` de cada frame comparado com a captura Playwright do
mesmo estado.
**Approval condition:** Composição, hierarquia, tipografia, cores, ícones, espaçamentos e controles
de 44 px iguais; único desvio aceito: imagem real do planeta.

### VV-02 — Diálogo de encerramento, Desktop

**Criteria:** CA-27
**Reference / setup:** Desktop, `Espaço / Galáxia / Diálogo de vídeo de encerramento / Desktop` e
`… / falha ao carregar / Desktop`; 1280 × 800; capturas de AV-10 e MV-03.
**Capture / comparison:** idem.
**Approval condition:** Iguais; estados sem frame conferidos contra os estados do componente.

### VV-03 — Diálogo, Mobile

**Criteria:** CA-21
**Reference / setup:** Mobile, `Espaço / Galáxia / Diálogo de vídeo de apresentação / Mobile`;
390 × 844; captura de MV-02.
**Capture / comparison:** idem.
**Approval condition:** Largura, ordem, tipografia e alvos iguais ao frame; desvios aceitos: Q7 e Q8.

### VV-04 — Placas do mapa

**Criteria:** CA-28
**Reference / setup:** Desktop `Espaço / Galáxia / planeta aberto / Desktop`, `Espaço / Galáxia / Desktop`,
`… / planeta liberado / Desktop`; Mobile `Espaço / Galáxia / planeta aberto / Mobile`,
`… / planeta liberado / Mobile`, `… / planeta bloqueado / Mobile`; capturas de MV-01 e MV-02.
**Capture / comparison:** idem.
**Approval condition:** Placa aberta igual ao frame; liberada e bloqueada sem regressão.

# Documentation alignment and revision history

## Alinhamento documental

- `documentation/architecture.md`: os fluxos "Galáxias" e "Deploy do Server em staging" passam a citar
  os vídeos em `videos/planets` e `videos/galaxies`.
- `documentation/tooling.md`: `storage:seed` envia os vídeos e libera leitura pública dos dois prefixos.
- `documentation/infrastructure.md`: novo passo de release com o upload manual dos vídeos (DT-09).
- `documentation/features/space/galaxy-trail/spec.md`: nota de que Q11 e CA-33 foram substituídos por
  esta Spec.
- PRD sem mudança (já alinhado em 2026-12-02). Registro de revisão de design sem mudança.

## Rule Pack

`documentation/rules/core-package-rules.md`, `domain-objects-testing-rules.md`,
`use-cases-testing-rules.md`, `database-rules.md`, `server-application-rules.md`,
`server-routes-testing-rules.md`, `rpc-layer-rules.md`, `handlers-testing-rules.md`,
`ui-layer-rules.md`, `widget-tests-rules.md`, `web-app-routes-testing-rules.md`,
`web-application-rules.md`, `code-conventions-rules.md`, `documentation/doop.md`.

## Histórico de revisões

| Revisão | Data | Mudança |
| ------- | ---- | ------- |
| 1 | 2026-12-02 | Criação a partir da Issue #681, do PRD da Galáxia (2026-12-02), do registro de revisão de design e das decisões Q1–Q15. Spec Reviewer: `clear`, sem findings bloqueantes; os sete findings não bloqueantes foram verificados e resolvidos (seleção do encerramento reduzida a orquestração na Action, teste da página com mock de `lessonActions`, CA-03 limitado ao padrão na leitura, `useFileStorage` sem chamada condicional, mapeamento explícito do provisório, `tooling.md` e `infrastructure.md` no alinhamento, lacuna das fixtures binárias registrada). |
| 1 | 2026-12-02 | Aprovada pelo usuário e passada para `open`. |
| 1 | 2026-12-03 | Correção de redação confirmada pelo usuário: o título do diálogo de encerramento no mapa de paths passa de "Encerramento da trilha" para "Encerramento", como no frame exigido por CA-27. Sem mudança de design, comportamento ou paths. |
| 1 | 2026-12-03 | Correção aprovada pelo usuário: o mapa de paths, a árvore e o AV-03 passam a listar dois arquivos que a implementação precisou alterar, `CreatePlanetRoute.test.ts` e `AnimatedSignView.tsx`. Sem mudança de requisito, critério ou design. |
| 1 | 2026-12-04 | Entrega concluída localmente, sem mudança de contrato. Publicação não solicitada; evidências e achados em `evaluation.md`. |
| 1 | 2026-12-04 | Publicação autorizada pelo usuário, sem mudança de contrato: o estado volta a `in_progress` até o CI do Pull Request passar. |
| 1 | 2026-12-04 | Entrega publicada no Pull Request 686 e concluída, sem mudança de contrato: CI aprovado e conversas de revisão resolvidas. |
| 1 | 2026-12-04 | Reaberta por apontamento bloqueante do review do Pull Request 686, sem mudança de contrato. |
| 1 | 2026-12-04 | Concluída novamente, sem mudança de contrato: CI aprovado, review sem apontamentos novos e conversas resolvidas. |
