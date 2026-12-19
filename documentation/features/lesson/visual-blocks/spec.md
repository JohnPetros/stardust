---
title: Lotties narrativos em destaque e no histórico da história
status: in_progress
revision: 2
source:
  - type: issue
    ref: https://github.com/JohnPetros/stardust/issues/614
  - type: prd
    ref: documentation/prds/lesson/visual-blocks-prd.md
    revision: last_updated_at 2026-12-16
    requirements: [RP-01, RP-02, RP-03, RP-04, RP-06, RP-07, RP-08]
    journeys: [JN-01, JN-02, JN-04, JN-05, JN-06]
  - type: direct-request
    ref: Decisões de grilling Q1–Q10 e revisão de design em cinco seções, aprovadas nesta task em 2026-12-16
  - type: direct-request
    ref: Pedidos de 2026-12-19, transição ao destacar o Lottie e uso de View Transitions
scope:
  - packages/core/src/global/domain
  - packages/core/src/lesson/domain
  - packages/core/src/storage
  - packages/validation/src/modules/lesson
  - packages/studio/public/projects/story
  - apps/server/src/database/seeders/data/seed-catalog.json
  - apps/server/src/tests/hono/routes/lesson/text-blocks
  - apps/web/src/ui/global/widgets/components/Animation
  - apps/web/src/ui/global/styles/global.css
  - apps/web/src/ui/lesson/widgets/pages/Lesson
  - apps/web/tests/lesson
  - apps/backoffice/src/ui/global/widgets/components/Mdx
  - apps/backoffice/src/ui/lesson/widgets/pages/LessonStory
  - scripts
  - documentation/architecture.md
  - documentation/design.md
  - documentation/tooling.md
  - documentation/infrastructure.md
last_updated_at: 2026-12-19
---

# Context and scope

## Resultado delimitado

A [Issue #614](https://github.com/JohnPetros/stardust/issues/614) leva animações Lottie para a
história da lição (`/lesson/[starSlug]`). O PRD principal é
`documentation/prds/lesson/visual-blocks-prd.md`. O modelo de sequência e o layout de destaque vêm da
entrega da Issue #720 (`documentation/features/lesson/interactive-stories/spec.md`), que os deixou
prontos sem nenhum conteúdo que os usasse.

Ao final desta entrega:

- Um bloco de texto da história pode ser do tipo `lottie`, com arquivo, descrição obrigatória, legenda
  opcional e a quantidade de blocos seguintes que ele acompanha em destaque.
- A página mostra o Lottie em destaque, toca a animação uma vez e, depois do trecho definido, guarda o
  visual no histórico, parado no último quadro.
- Uma falha de carregamento mostra a descrição e "Tentar novamente", sem travar a leitura nem custar
  energia. Quem prefere movimento reduzido vê o último quadro, sem reprodução.
- O editor de histórias do Backoffice abre, mostra e preserva blocos `lottie`, sem editar o conteúdo.
- Uma história do seed traz um Lottie provisório, disponível no ambiente local e em staging.

## Fora do escopo

- Cenas de atividade que reagem à execução (RP-05, JN-03) e visuais indispensáveis a uma questão (a
  parte de questões de RP-08, JN-07). Pertencem à entrega de programação em blocos (Q1).
- Efeito sonoro do Lottie (RP-03), adiado (Q4).
- Criar ou editar o conteúdo de um Lottie no Backoffice, enviar arquivos por upload e o editor de
  animações (Q7 e seção 8 do PRD).
- Imagem estática em destaque: blocos `image` continuam no histórico, como hoje.
- Lottie em conteúdo de produção e envio de arquivos ao bucket de produção (Q10).
- Migration: `stars.texts` já é `jsonb` (Q2).
- Correções nos componentes compartilhados `StudentAnswer`, `StoryBlock` e `LessonHeader` do Doop,
  apontadas na revisão de design e anteriores a esta entrega.
- Alterar o texto da issue no GitHub.

## Classificação

Modo **full**: formato novo de conteúdo persistido e validado, lido por três apps; regra de domínio
nova; ordem de publicação entre Server e Web; envio de arquivo ao storage de staging.

## Decisões de grilling registradas

| ID | Decisão |
| --- | --- |
| Q1 A | Só Lotties narrativos. Cenas de atividade e visuais indispensáveis a questões ficam para programação em blocos. |
| Q2 C | Novo tipo `lottie` dentro de `stars.texts`, sem migration, com uma mudança pequena no Backoffice para preservar esses blocos. |
| Q3 B | Cada Lottie declara quantos blocos seguintes acompanha. Sai antes disso ao encontrar uma questão ou outro Lottie. Zero significa destaque só enquanto ele é o bloco atual. Depois fica no histórico, na própria posição. |
| Q4 A | Sem efeito sonoro nesta entrega. |
| Q5 A | O histórico mostra sempre o último quadro, derivado da posição de continuação da tentativa. Recarregar a página com o Lottie em destaque toca a animação mais uma vez. |
| Q6 A | Um Lottie provisório numa história do seed (refinada por Q10). |
| Q7 A | No Backoffice, o conteúdo do bloco é somente leitura; o card pode ser movido ou removido, com a confirmação que já existe, e não pode ser adicionado de novo. |
| Q8 A | A falha mantém o tamanho da caixa, com mensagem, descrição e "Tentar novamente"; a legenda continua visível. O carregamento mostra a caixa vazia. |
| Q9 A | Os seis frames de carregamento e falha foram desenhados e revisados antes desta Spec. |
| Q10 A | O Lottie provisório vai para o storage local e para staging, que usa o mesmo `seed-catalog.json`. Produção não muda. |
| Derivadas | No Desktop, o destaque fica sempre à direita. Falha de carregamento não custa energia. Descrição longa rola dentro da caixa e o botão continua visível. |

# Implementation Contract

## Requisitos funcionais

| RF | Requisito | Origem |
| --- | --- | --- |
| RF-01 | O conteúdo da história aceita blocos `lottie` com arquivo, descrição, legenda opcional e contagem de blocos acompanhados; dados inválidos são rejeitados. | RP-01, RP-07, Q2, Q3 |
| RF-02 | O Core decide qual Lottie está em destaque em cada posição da história. | RP-02, Q3 |
| RF-03 | A página mostra o Lottie em destaque, ao lado do histórico no Desktop e sob o cabeçalho no Mobile, e as falas continuam no histórico. | RP-02, JN-01 |
| RF-04 | O Lottie em destaque toca uma vez, sem controles, para no último quadro e não impede "Continuar". | RP-03, JN-02 |
| RF-05 | Fora do destaque, o Lottie fica no histórico, na própria posição e parado no último quadro, também depois de recarregar ou trocar de dispositivo. | RP-04, RP-06, JN-04, Q5 |
| RF-06 | Todo Lottie tem descrição acessível; a legenda é opcional; com movimento reduzido aparece o último quadro, sem reprodução. | RP-07, JN-05 |
| RF-07 | A falha de carregamento preserva o bloco, mostra a descrição e permite tentar de novo, sem travar a leitura nem custar energia. | RP-08, JN-06, Q8 |
| RF-08 | O Backoffice preserva blocos `lottie` ao salvar e permite apenas movê-los ou removê-los. | Q2, Q7 |
| RF-09 | O seed local e o de staging trazem uma história com um Lottie provisório, com o arquivo no storage correspondente. | Q6, Q10 |
| RF-10 | A rota da lição continua dentro dos mínimos de qualidade web. | `documentation/tooling.md`, "Qualidade web" |
| RF-11 | A entrada e a saída do destaque são animadas, sem atrasar o avanço e respeitando o movimento reduzido. | RP-02, RP-07, pedido direto de 2026-12-19 |

## Critérios de aceitação

| CA | RF | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- |
| CA-01 | RF-01 | Bloco `lottie` com descrição, arquivo, legenda e contagem 2 | `TextBlock.create(dto)` e `.dto`; também `setTitle`, `setIsRunnable` e `removeAudio` | Os dados do Lottie são preservados em todos os casos; `isLottie` verdadeiro; `canHaveAudio` falso; sem legenda, `caption` não aparece no DTO | AV-01 |
| CA-02 | RF-01 | Bloco `lottie` sem dados de Lottie ou com descrição vazia; dados de Lottie em outro tipo; nome de arquivo fora de `^[a-z0-9-]+\.json$`; contagem negativa ou decimal; legenda vazia | `TextBlock.create(dto)` | `ValidationError` em cada caso | AV-01 |
| CA-03 | RF-01 | Conta God e uma estrela | `PUT /lesson/text-blocks/star/:starId` com um bloco `lottie` válido, com e sem legenda | `200`; o corpo da resposta e `stars.texts` guardam os mesmos dados do Lottie | AV-02 |
| CA-04 | RF-01 | Conta God e conteúdo salvo | `PUT` com cada caso inválido de CA-02 | `400` em cada caso e `stars.texts` sem mudança | AV-02 |
| CA-05 | RF-02 | Textos em 0–3, Lottie com contagem 2 em 4 e textos em 5–7 | `getHighlightedItem` em cada posição | Nulo em 0–3; o item 4 nas posições 4, 5 e 6; nulo em 7 | AV-01 |
| CA-06 | RF-02 | Lottie com contagem 0 | `getHighlightedItem` na posição dele e na seguinte | O próprio item; depois nulo | AV-01 |
| CA-07 | RF-02 | Lottie com contagem 5 seguido de um texto, uma questão e outro texto | `getHighlightedItem` em cada posição | Em destaque no próprio bloco e no texto; nulo na questão e no texto depois dela | AV-01 |
| CA-08 | RF-02 | Dois Lotties, o segundo dentro da contagem do primeiro; e um Lottie cuja contagem passa do fim da história | `getHighlightedItem` | O segundo substitui o primeiro a partir da própria posição, e o primeiro não volta quando o segundo termina; a contagem além do fim não causa erro; posição igual ou maior que `blocksCount` devolve nulo | AV-01 |
| CA-09 | RF-03 | Tentativa em continuação com um Lottie em destaque | A página carrega e o aluno aciona "Continuar" dentro do trecho | O destaque mostra o Lottie e a legenda; as falas novas entram só no histórico; o Lottie em destaque não aparece no histórico ao mesmo tempo | AV-03, AV-04, MV-01, VV-01 |
| CA-10 | RF-04 | Lottie em destaque, carregado | A animação termina; o aluno avança dentro do trecho | Toca uma vez, sem loop e sem controles, e para no último quadro; avançar não reinicia a animação | AV-03, AV-04, MV-01 |
| CA-11 | RF-04 | Animação em andamento | O aluno aciona "Continuar" | O botão está disponível e o avanço é salvo como em qualquer outro bloco, sem esperar o término | AV-04, MV-01 |
| CA-12 | RF-05 | O Lottie saiu do destaque, com a animação terminada ou não | O histórico renderiza | Aparece entre o bloco anterior e o seguinte, sem avatar nem balão, parado no último quadro, com a legenda e sem reprodução | AV-03, AV-04, MV-01, VV-02 |
| CA-13 | RF-05 | Tentativa com o Lottie em destaque; outra com ele já passado | A página é recarregada | Em destaque: volta em destaque e toca uma vez. Passado: aparece no histórico no último quadro | AV-04, MV-01 |
| CA-14 | RF-03, RF-04 | Lottie em destaque | Um segundo Lottie entra; em outra tentativa, o aluno confirma "Recomeçar história" e chega de novo ao Lottie | O segundo ocupa o destaque e toca uma vez, e o primeiro vai ao histórico; depois de recomeçar, a animação toca de novo | AV-03 |
| CA-15 | RF-05 | Todos os blocos passados, com o último trecho dentro da contagem do Lottie | A página renderiza a história terminada | Não há destaque e o Lottie está no histórico | AV-01, AV-03 |
| CA-16 | RF-06 | Lottie com e sem legenda | Leitor de tela percorre a página | A caixa tem papel de imagem e o nome acessível é a descrição; a legenda é texto visível abaixo; sem legenda não sobra espaço; a descrição e a legenda são tratadas como texto puro | AV-03 |
| CA-17 | RF-06 | Preferência por movimento reduzido | O Lottie entra em destaque | O último quadro aparece sem reprodução, também quando o arquivo carrega antes do player | AV-03, AV-04 |
| CA-18 | RF-07 | Lottie ainda carregando | A página renderiza | Caixa vazia do tamanho final, marcada como ocupada, com a legenda visível e sem spinner; nada se desloca quando a animação chega | AV-03, VV-03 |
| CA-19 | RF-07 | O arquivo falha por rede, `404`, JSON inválido ou JSON sem a lista `layers` | O Lottie está em destaque ou no histórico | A caixa mantém o tamanho e mostra "Não foi possível carregar a animação", a descrição e "Tentar novamente"; a legenda continua; a falha é anunciada em região `polite`; nenhuma escrita é enviada ao Server e a energia não muda | AV-03, AV-04, VV-04, VV-05 |
| CA-20 | RF-07 | Lottie em falha e outro carregado na mesma página | O aluno aciona "Tentar novamente" | Só o arquivo em falha é pedido de novo; a caixa volta ao carregamento; em caso de sucesso, o Lottie em destaque toca uma vez e o do histórico aparece no último quadro; o foco fica na caixa do Lottie; nova falha volta ao estado de falha | AV-03, AV-04 |
| CA-21 | RF-07 | Lottie em falha no destaque | O aluno continua a leitura até ele ir para o histórico | "Continuar" funciona; ao entrar no histórico o arquivo é pedido mais uma vez | AV-03, AV-04 |
| CA-22 | RF-07 | Falha no Mobile com descrição maior que o espaço da caixa | A caixa renderiza | A descrição rola dentro da caixa; enquanto há texto abaixo, a borda inferior dela esmaece, e o esmaecimento some no fim da rolagem; ela recebe foco de teclado, com anel visível, só quando há texto cortado; título e botão continuam inteiros e visíveis; o botão tem ao menos 44 px de altura | AV-03, AV-04, VV-04 |
| CA-23 | RF-08 | Estrela com um bloco `lottie` e blocos comuns | O admin abre o editor, altera um bloco comum e salva | O `PUT` leva o bloco `lottie` com os mesmos dados; a página não fica bloqueada por tipo não suportado | AV-05, MV-02 |
| CA-24 | RF-08 | Card de um bloco `lottie` | O admin abre o card, move e remove | O card mostra a etiqueta `lottie`, arquivo, descrição, legenda, contagem e "Este bloco só pode ser movido ou removido.", sem campo editável nem controles de áudio, imagem ou execução; mover e remover funcionam como nos outros; `lottie` não está nos botões de adicionar; a prévia mostra a descrição | AV-05, MV-02 |
| CA-25 | RF-09 | MinIO e banco locais | `db:seed` e `storage:seed` | A estrela `logica-de-programacao` tem quatro textos, o segundo `lottie`; `lotties/story/<arquivo>` tem leitura pública | MV-01 |
| CA-26 | RF-09 | Catálogo com Lotties de história | `buildStagingUploadPlan` | O plano inclui um item por arquivo distinto, em `lotties/story/`, como `application/json`; catálogo sem estrelas, nome inválido, arquivo ausente, JSON inválido ou sem `layers` recusam o plano antes de qualquer envio; o bucket continua fixo em staging | AV-06 |
| CA-27 | RF-10 | Rota `lesson` em build de produção | `check:web-quality` antes da primeira edição e no fim, esta com o Lottie em destaque | Cada métrica de cada preset atinge o mínimo na medição final; a anterior serve de comparação | AV-08 |
| CA-28 | RF-03, RF-05, RF-07 | Os dez frames da matriz visual | Capturas Playwright nos mesmos estados, 1440×900 e 390×844 | Composição, hierarquia, medidas, tipografia, cores, bordas e estados iguais aos frames, com só as divergências aprovadas | VV-01–VV-05 |
| CA-29 | RF-03 | Janelas Desktop menores que 1440×900 | O Lottie está em destaque | A caixa encolhe mantendo a proporção 752:441, com a legenda visível, sem rolagem horizontal e sem cobrir o rodapé | AV-04 |
| CA-30 | RF-11 | Lottie prestes a entrar ou sair do destaque | O aluno aciona "Continuar" | Com suporte a View Transitions, a cena que entra surge de opacidade zero, subindo 16 px e crescendo de 96% para 100%, e a que sai desliza até a própria posição no histórico, em 600 ms; com movimento reduzido ou sem suporte a troca é imediata, e o destaque só esmaece para dentro (sem suporte, também sobe 16 px); um segundo "Continuar" antes de a troca ser aplicada é ignorado | AV-03, AV-04 |

## Design Contract

Fonte visual canônica: canvas Doop `StarDust` (https://doop.design/c/iTvx3bvEsu), página `📖 Lição`.
Registro de revisão:
[`documentation/design-reviews/lesson/visual-blocks-prd.md`](../../../design-reviews/lesson/visual-blocks-prd.md).
Builders e reviewers inspecionam frames, componentes e tokens pelo Doop MCP; nenhuma medida ou token
interno dos frames é contratado por cópia nesta Spec.

Componentes do canvas e seus correspondentes na Web:

- `LessonHeader`, `PageHeading`, `StoryBlock`, `StudentAnswer` e `LessonFooter` → widgets de mesmo
  papel já existentes, sem mudança de aparência.
- Caixa do Lottie e painel de falha (desenhados nos frames, sem componente no canvas) → widget
  `StoryLottie`.
- `Button` (`tone: outline`) → `Button` global com classes de contorno passadas por `StoryLottie`.

### Matriz de referências visuais

Todos os frames abaixo estão na página `📖 Lição`, com prefixo `Lição / História /`.

| Surface / route | State / viewport | Doop page / frame / components | CA / VV | Allowed deviations |
| --- | --- | --- | --- | --- |
| `/lesson/[starSlug]` | Lottie em destaque, 1440×900 | `Leitura com destaque / Desktop` / `LessonHeader`, `PageHeading`, `StoryBlock`, `LessonFooter` | CA-09 / VV-01 | D1, D3, D13, D14, D15 |
| idem | Lottie em destaque, 390×844 | `Leitura com destaque / Mobile` | CA-09 / VV-01 | D1, D10, D13, D14, D15 |
| idem | Lottie no histórico, 1440×900 | `Leitura após destaque / Desktop` | CA-12 / VV-02 | D1, D3, D13, D14, D15 |
| idem | Lottie no histórico, 390×844 | `Leitura após destaque / Mobile` | CA-12 / VV-02 | D1, D10, D12, D13, D14, D15 |
| idem | Destaque carregando, 1440×900 | `Leitura com destaque / carregando / Desktop` | CA-18 / VV-03 | D1, D3, D13, D14 |
| idem | Destaque carregando, 390×844 | `Leitura com destaque / carregando / Mobile` | CA-18 / VV-03 | D1, D10, D13, D14 |
| idem | Falha no destaque, 1440×900 | `Leitura com destaque / falha ao carregar / Desktop` / `Button` | CA-19 / VV-04 | D1, D3, D13, D14 |
| idem | Falha no destaque, descrição longa, 390×844 | `Leitura com destaque / falha ao carregar / Mobile` / `Button` | CA-19, CA-22 / VV-04 | D1, D10, D13, D14 |
| idem | Falha no histórico, 1440×900 | `Leitura após destaque / falha ao carregar / Desktop` / `Button` | CA-19 / VV-05 | D1, D3, D13, D14 |
| idem | Falha no histórico, 390×844 | `Leitura após destaque / falha ao carregar / Mobile` / `Button` | CA-19 / VV-05 | D1, D10, D12, D13, D14 |
| idem | Movimento reduzido, sem legenda e carregamento no histórico | Sem frame (D16) | CA-16, CA-17, CA-18 / — | D16 |
| Backoffice, editor da história | Card de um bloco `lottie` | Sem frame (D17) | CA-24 / — | D17 |

### Precedência e divergências

- Precedência: tokens e utilitários de `apps/web/tailwind.config.js` e `documentation/design.md`;
  comportamento do `Button` global; frames e componentes do canvas.
- Herdadas da Spec de histórias interativas, com o mesmo sentido:
  - **D1:** sem botão de áudio no cabeçalho.
  - **D3:** imagem, nome e conceito reais do planeta.
  - **D10:** escala global de 90,5% da raiz e alvos de toque globais no Mobile.
  - **D12:** título da estrela sob o cabeçalho no Mobile depois do destaque.
  - **D13:** botão "Recomeçar história" no cabeçalho, sem frame.
  - **D14:** sombra do título só com rolagem e movimento de entrada dos blocos.
- A divergência D7 daquela Spec (destaque sem captura de runtime) termina aqui: VV-01 e VV-02 fazem a
  captura.
- Novas, aprovadas na revisão de design:
  - **D15:** o frame traz um bloco cinza com texto no lugar da animação; a página mostra o Lottie real,
    contido e centralizado na mesma caixa.
  - **D16:** movimento reduzido usa o frame normal com o último quadro; sem legenda, a caixa fica igual
    e o espaço da legenda some; o carregamento no histórico é a caixa vazia no tamanho do histórico.
  - **D17:** o Backoffice não tem frames no canvas; o card segue os componentes atuais do editor.
  - **D18:** transições do destaque (CA-30, pedido direto de 2026-12-19), sem frame: entrada e saída por View Transitions; na primeira
    carga, o destaque esmaece e sobe 16 px em 500 ms, como os blocos. Os estados parados seguem os frames.
- O botão de nova tentativa usa contorno para não competir com "Continuar", a ação principal.
  `documentation/design.md` hoje diz que o tom `outline` do `Button` não é alvo de implementação; a
  linha é atualizada para aprová-lo neste uso.
- Medidas contratadas: destaque de 752×441 px no Desktop; no Mobile, largura disponível por 200 px; no
  histórico, 300 px de altura no Desktop, alinhado aos balões, e 200 px no Mobile em largura total.
- Qualquer outra diferença visual é defeito.

### Matriz de auditoria estrutural

| Widget | Entry Point | View | Hook | Regra |
| --- | --- | --- | --- | --- |
| `LessonPage` | `Lesson/index.tsx` (sem mudança) | `LessonPageView.tsx` | `useLessonPage.ts` | `ui-layer-rules.md`: hook sem contexts |
| `StoryLottie` | `StoryLottie/index.tsx`: `useFileStorage` e `useReducedMotion` → `useStoryLottie` | `StoryLottieView.tsx` | `useStoryLottie.ts` | idem |
| `StoryHighlight` | `StoryHighlight/index.tsx` → `useStoryHighlight` | `StoryHighlightView.tsx` | `useStoryHighlight.ts` | idem |
| `StoryHistory` | `StoryHistory/index.tsx` (sem mudança) | `StoryHistoryView.tsx` | `useStoryHistory.ts` | idem |
| `StoryBlock` | `StoryBlock/index.tsx` | `StoryBlockView.tsx` | `useStoryBlock.ts` (sem mudança) | idem |
| `LottieAnimation` | `LottieAnimation/index.tsx` | `LottieAnimationView.tsx` | `useLottieAnimation.ts` | idem |
| `TextBlocks` (Backoffice) | `TextBlocks/index.tsx` (sem mudança) | `TextBlocksView.tsx` | `useTextBlocks.ts` (sem mudança) | `backoffice-application-rules.md` |
| `TextBlockCard` (Backoffice) | `TextBlockCard/index.tsx` (sem mudança) | `TextBlockCardView.tsx` | `useTextBlockCard.ts` | idem |
| `BlockLottieDetails` (Backoffice) | alias de `BlockLottieDetailsView` | `BlockLottieDetailsView.tsx` | — (estrutural) | idem: alias |
| `BlockTypeBadge` (Backoffice) | `BlockTypeBadge/index.tsx` (sem mudança) | `BlockTypeBadgeView.tsx` | — (estrutural) | idem: alias |

# Technical Contract

## Decisões técnicas

| ID | Decisão | Evidência | Alternativas | Razão e impacto |
| --- | --- | --- | --- | --- |
| DT-01 | O Lottie é um tipo de bloco em `stars.texts`, com os dados próprios agrupados em `lottie` e a descrição em `content` | `starModel.texts` é `jsonb` de `TextBlockDto[]`; `TextBlock.content` já é obrigatório | Tabela própria; reaproveitar `picture` | Sem migration; busca e prévia do Backoffice funcionam com a descrição |
| DT-02 | O Core calcula o destaque por posição, em `StorySequence.getHighlightedItem`; `StorySequenceItem.isHighlighted` é removido | Só testes ligam `isHighlighted`; o destaque depende de mais de uma posição | Calcular na Web; gravar o destaque na tentativa | Regra única e testável; nada novo é salvo, porque o estado visual sai de `continuationPosition` (RP-06) |
| DT-03 | Um widget, `StoryLottie`, serve o destaque e o histórico | Os dois têm carregamento, falha, legenda e descrição iguais; mudam tamanho e reprodução | Um widget por lugar | Evita duas cópias do tratamento de falha; fica em `Lesson/`, fronteira comum dos dois donos |
| DT-04 | A nova tentativa remonta a animação, trocando a `key` | `useLottieData` só guarda sucessos em cache e depende só da URL | Expor `reload` pela ref | Cada tentativa é uma montagem limpa; o cache evita baixar de novo o que já chegou |
| DT-05 | O último quadro é aplicado quando o player fica pronto (`onDOMLoaded`) | `lottie-react` entra por `next/dynamic`, e a ref pode estar nula quando os dados chegam | Só o efeito atual | Evita mostrar o primeiro quadro; o padrão `staticFrame='first'` mantém os usos atuais |
| DT-06 | JSON sem a lista `layers` conta como falha em toda animação carregada por URL | O player não desenha nada com esse arquivo, sem erro | Validar só em `StoryLottie` | A falha aparece em vez de uma caixa vazia; todas as animações do projeto têm `layers` |
| DT-07 | A `key` do destaque é `<id da tentativa>:<posição do Lottie>` | Recomeçar cria uma tentativa nova, com outro `id` | `key` pela posição atual | Avançar não reinicia; outro Lottie substitui; recomeçar toca de novo |
| DT-08 | Pasta nova `lotties/story` no storage; `fileStorageFolderPathSchema` não muda | Esse schema só serve upload e listagem, fora do escopo | Reusar `lotties/galaxies` | Separa o conteúdo; nenhuma rota de upload nova |
| DT-09 | O arquivo `<nome>.json` é lido de `packages/studio/public/projects/story/<nome>/lottie.json` | Mesma convenção das Lotties de galáxia nos dois scripts de seed | `seeders/assets/lotties` | A cena pode ser vista no Studio; a regra de nome é a mesma |
| DT-10 | O plano de staging exige a lista `tables.stars`, e aceita que nenhuma estrela tenha Lottie | `buildGalaxyLottieItems` recusa catálogo incompleto | Ignorar a ausência | Um catálogo quebrado falha antes de qualquer envio |
| DT-11 | Conteúdo com `lottie` só vai a um ambiente depois que o Server **e** a Web desse ambiente conhecem o tipo; staging é a exceção aceita | `TextBlock.isType` de uma versão antiga lança erro: no Server, ao ler os textos e em todos os casos de uso da tentativa; na Web, ao montar a história | Ignorar tipos desconhecidos | Ver "Ordem de publicação" em Runtime Flow |
| DT-12 | A troca de destaque usa `document.startViewTransition` com `flushSync`, só quando a `key` do destaque muda por "Continuar", fora do último passo | O estado da lição é um store externo, que o `<ViewTransition>` do React não anima; o navegador só anima o que muda dentro do callback | `<ViewTransition>` do React; `layoutId` do `motion` | `StorySequence.createFromContent` põe todos os blocos de texto antes de todas as questões, então continuar a partir de uma questão nunca muda o destaque e não passa pela transição. Cada cena recebe o `view-transition-name` `story-scene-<posição>`; o hook fica ocupado até o callback aplicar o passo |

## Conceitos novos

### Bloco Lottie (`TextBlockLottie`, Core lesson)

- **O que é:** estrutura imutável com os dados próprios de um bloco `lottie`.
- **Forma persistida:**

```ts
type TextBlockLottieDto = {
  fileName: string // ^[a-z0-9-]+\.json$
  caption?: string // texto puro, não vazio quando presente
  highlightedBlocksCount: number // inteiro >= 0
}

type TextBlockDto = {
  type: string
  content: string // no tipo lottie: a descrição, obrigatória
  title?: string
  picture?: string
  isRunnable?: boolean
  audio?: TextBlockAudioDto
  lottie?: TextBlockLottieDto // obrigatório no tipo lottie, proibido nos demais
}
```

- **Contrato:** `TextBlockLottie.create(dto: TextBlockLottieDto): TextBlockLottie`, com
  `fileName: Text`, `caption?: Text`, `highlightedBlocksCount: Integer` e `dto: TextBlockLottieDto`.
  Lança `ValidationError` para nome, legenda ou contagem inválidos; `Integer` só garante o mínimo 0,
  então a estrutura também rejeita decimais.
- **No `TextBlock`:** `lottie?: TextBlockLottie` e `isLottie: Logical`. `create` exige os dados e uma
  descrição não vazia quando o tipo é `lottie` e os rejeita em outro tipo. `dto` e a cópia interna
  preservam os dados.
- **Fonte de verdade:** `stars.texts`. Quem escreve é o seed e o `PUT` do Backoffice, só para contas
  God.
- **Exemplo:** `{ "type": "lottie", "content": "O Panda entra no hangar…", "lottie": { "fileName":
  "provisional-hangar.json", "caption": "Hangar da nave", "highlightedBlocksCount": 1 } }`.

### Bloco em destaque (`StorySequence.getHighlightedItem`)

- **O que é:** a regra que diz qual Lottie acompanha a leitura numa posição.
- **Contrato:** `getHighlightedItem(position: Integer): StorySequenceItem | null`.
- **Regra:**
  1. Posição fora da sequência, ou ocupada por uma questão, não tem destaque.
  2. Da posição atual para trás, procura o Lottie mais próximo e para ao encontrar uma questão.
  3. Esse Lottie está em destaque se `posição atual − posição dele <= highlightedBlocksCount`. Caso
     contrário, não há destaque, mesmo que um Lottie anterior ainda estivesse dentro da contagem.
- **Exemplo:** Lottie na posição 4 com contagem 2 → destaque em 4, 5 e 6; em 7 ele está no histórico,
  entre 3 e 5.

### Estado do Lottie na página (`useStoryLottie`)

- **O que é:** estado local de apresentação de um `StoryLottie` montado. Não é domínio e não é salvo.
- **Entrada:** `{ isHighlighted: boolean; isReducedMotion: boolean }`.
- **Saída:** `{ status: 'loading' | 'ready' | 'error'; loadKey: number; isStatic: boolean; boxRef:
  RefObject<HTMLDivElement | null>; descriptionRef: RefObject<HTMLParagraphElement | null>;
  isDescriptionScrollable: boolean; hasTextBelow: boolean; announcement: string; handleLoad: () =>
  void; handleLoadError: () => void; handleRetry: () => void; handleDescriptionScroll: () => void }`.
- **Regras:** `isStatic` é verdadeiro fora do destaque ou com movimento reduzido. `handleRetry` volta a
  `loading`, incrementa `loadKey` e põe o foco na caixa. `announcement` só tem texto em `error`.
  `isDescriptionScrollable` e `hasTextBelow` são medidos no elemento da descrição ao entrar em `error`
  e quando ele muda de tamanho; `hasTextBelow` também é recalculado na rolagem. O observador de tamanho
  é desligado ao sair de `error` ou desmontar.
- **Ciclo de vida:** nasce com a montagem. Passar do destaque ao histórico é outra montagem, por isso
  uma falha anterior é tentada de novo uma vez.

## Expected file tree

```text
apps/web/src/ui/global/styles/global.css                                        [M]
packages/core/src/
├── global/domain/
│   ├── types/TextBlockType.ts                                                  [M]
│   └── entities/dtos/
│       ├── TextBlockLottieDto.ts                                               [N]
│       ├── TextBlockDto.ts                                                     [M]
│       └── index.ts                                                            [M]
├── lesson/domain/
│   ├── entities/fakers/TextBlocksFaker.ts                                      [M]
│   └── structures/
│       ├── TextBlockLottie.ts                                                  [N]
│       ├── TextBlock.ts                                                        [M]
│       ├── StorySequence.ts                                                    [M]
│       ├── StorySequenceItem.ts                                                [M]
│       ├── index.ts                                                            [M]
│       ├── dtos/TextBlockDto.ts                                                [M]
│       └── tests/
│           ├── TextBlockLottie.test.ts                                         [N]
│           ├── TextBlock.test.ts                                               [M]
│           └── StorySequence.test.ts                                           [M]
└── storage/
    ├── types/FileStorageFolderPathValue.ts                                     [M]
    └── domain/structures/
        ├── FileStorageFolderPath.ts                                            [M]
        └── tests/FileStorageFolderPath.test.ts                                 [M]
```

```text
packages/validation/src/modules/lesson/schemas/
├── textBlockLottieSchema.ts                                                    [N]
├── textBlockSchema.ts                                                          [M]
└── index.ts                                                                    [M]
```

```text
packages/studio/public/projects/story/
└── provisional-hangar/lottie.json                                              [N]
```

```text
apps/server/src/
├── database/seeders/data/seed-catalog.json                                     [M]
└── tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts    [M]
```

```text
apps/web/
├── src/ui/
│   ├── global/widgets/components/Animation/
│   │   ├── types/AnimationProps.ts                                             [M]
│   │   └── LottieAnimation/
│   │       ├── index.tsx                                                       [M]
│   │       ├── LottieAnimationView.tsx                                         [M]
│   │       ├── useLottieAnimation.ts                                           [M]
│   │       └── tests/
│   │           ├── LottieAnimationView.test.tsx                                [M]
│   │           └── useLottieAnimation.test.ts                                  [M]
│   └── lesson/widgets/pages/Lesson/
│       ├── LessonPageView.tsx                                                  [M]
│       ├── useLessonPage.ts                                                    [M]
│       ├── tests/
│       │   ├── LessonPageView.test.tsx                                         [M]
│       │   └── useLessonPage.test.ts                                           [M]
│       ├── useStoryViewTransition.ts                                           [N]
│       ├── tests/useStoryViewTransition.test.ts                                [N]
│       ├── StoryLottie/            (usado por StoryHighlight e StoryHistory)
│       │   ├── index.tsx                                                       [N]
│       │   ├── StoryLottieView.tsx                                             [N]
│       │   ├── useStoryLottie.ts                                               [N]
│       │   └── tests/
│       │       ├── StoryLottieView.test.tsx                                    [N]
│       │       └── useStoryLottie.test.ts                                      [N]
│       ├── StoryHighlight/
│       │   ├── index.tsx                                                       [M]
│       │   ├── useStoryHighlight.ts                                            [N]
│       │   ├── StoryHighlightView.tsx                                          [M]
│       │   ├── tests/useStoryHighlight.test.ts                                 [N]
│       │   └── tests/StoryHighlightView.test.tsx                               [M]
│       ├── StoryHistory/
│       │   ├── StoryHistoryView.tsx                                            [M]
│       │   ├── useStoryHistory.ts                                              [M]
│       │   └── tests/
│       │       ├── StoryHistoryView.test.tsx                                   [M]
│       │       └── useStoryHistory.test.ts                                     [M]
│       └── StoryBlock/
│           ├── index.tsx                                                       [M]
│           ├── StoryBlockView.tsx                                              [M]
│           └── tests/StoryBlockView.test.tsx                                   [M]
└── tests/lesson/pages/lesson.page.test.ts                                      [M]
```

```text
apps/backoffice/src/ui/
├── global/widgets/components/Mdx/
│   ├── useMdx.ts                                                               [M]
│   └── tests/useMdx.test.ts                                                    [N]
└── lesson/widgets/pages/LessonStory/
    ├── types.ts                                                                [M]
    ├── useLessonStoryPage.ts                                                   [M]
    ├── tests/useLessonStoryPage.test.ts                                        [M]
    └── TextBlocks/
        ├── TextBlocksView.tsx                                                  [M]
        └── TextBlockCard/
            ├── TextBlockCardView.tsx                                           [M]
            ├── useTextBlockCard.ts                                             [M]
            ├── tests/
            │   ├── TextBlockCardView.test.tsx                                  [N]
            │   └── useTextBlockCard.test.ts                                    [N]
            ├── BlockTypeBadge/BlockTypeBadgeView.tsx                           [M]
            └── BlockLottieDetails/
                ├── index.tsx                                                   [N]
                ├── BlockLottieDetailsView.tsx                                  [N]
                └── tests/BlockLottieDetailsView.test.tsx                       [N]
```

```text
scripts/
├── seed-local-assets.mjs                                                       [M]
├── seed-staging-assets.mjs                                                     [M]
└── tests/seed-staging-assets.test.mjs                                          [M]
documentation/
├── architecture.md                                                             [M]
├── design.md                                                                   [M]
├── infrastructure.md                                                           [M]
└── tooling.md                                                                  [M]
```

## Mapa canônico de paths afetados

### packages/core — global

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/global/domain/types/TextBlockType.ts` | Modify | `TextBlockType` | Inclui `'lottie'` | — | AV-01, AV-07 |
| `packages/core/src/global/domain/entities/dtos/TextBlockLottieDto.ts` | Create | `TextBlockLottieDto` | Forma de "Conceitos novos" | — | AV-01, AV-07 |
| `packages/core/src/global/domain/entities/dtos/TextBlockDto.ts` | Modify | `TextBlockDto.lottie?` | Campo opcional novo; os demais não mudam | `TextBlockLottieDto` | AV-01, AV-07 |
| `packages/core/src/global/domain/entities/dtos/index.ts` | Modify | export de `TextBlockLottieDto` | Disponível para Web, Backoffice e Server | — | AV-07 |

### packages/core — lesson

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/domain/structures/TextBlockLottie.ts` | Create | `TextBlockLottie.create(dto): TextBlockLottie`; `dto` | CA-01, CA-02 | `Text`, `Integer`, `ValidationError` | AV-01 |
| `packages/core/src/lesson/domain/structures/TextBlock.ts` | Modify | `lottie?: TextBlockLottie`; `isLottie: Logical`; `create`, `isType`, `dto`, cópia interna | Exige e preserva os dados no tipo `lottie`; rejeita nos demais | `TextBlockLottie` | AV-01 |
| `packages/core/src/lesson/domain/structures/StorySequence.ts` | Modify | `getHighlightedItem(position: Integer): StorySequenceItem \| null` | Regra de destaque; nunca lança para posição além do fim | `StorySequenceItem` | AV-01 |
| `packages/core/src/lesson/domain/structures/StorySequenceItem.ts` | Modify | remove `isHighlighted` de props, dados e classe | O item não guarda destaque | — | AV-01, AV-07 |
| `packages/core/src/lesson/domain/structures/index.ts` | Modify | export de `TextBlockLottie` | — | — | AV-07 |
| `packages/core/src/lesson/domain/structures/dtos/TextBlockDto.ts` | Modify | `TextBlockDto.lottie?` | Mantém igual a cópia existente do tipo | `TextBlockLottieDto` | AV-07 |
| `packages/core/src/lesson/domain/entities/fakers/TextBlocksFaker.ts` | Modify | `fakeDto(baseDto?)` | Com `type: 'lottie'` pedido, devolve dados de Lottie válidos; o sorteio de tipos não inclui `lottie` | — | AV-01, AV-03 |
| `packages/core/src/lesson/domain/structures/tests/TextBlockLottie.test.ts` | Create | suíte | Criação, DTO e cada rejeição | — | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/TextBlock.test.ts` | Modify | suíte | Tipo novo, preservação nas cópias e rejeições cruzadas | — | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/StorySequence.test.ts` | Modify | suíte | CA-05 a CA-08; os casos de `isHighlighted` viram casos da regra nova, sem reduzir casos nem `expect` | — | AV-01 |

### packages/core — storage

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/storage/types/FileStorageFolderPathValue.ts` | Modify | `'lotties/story'` | Valor aceito | — | AV-01 |
| `packages/core/src/storage/domain/structures/FileStorageFolderPath.ts` | Modify | `createAsLottiesStory(): FileStorageFolderPath` | Devolve `lotties/story`; `isStory` continua só para imagens e áudios | — | AV-01 |
| `packages/core/src/storage/domain/structures/tests/FileStorageFolderPath.test.ts` | Modify | suíte | Cobre a pasta nova | — | AV-01 |

### packages/validation — lesson

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/modules/lesson/schemas/textBlockLottieSchema.ts` | Create | `textBlockLottieSchema` | `fileName` com o padrão, `caption` opcional não vazia, contagem inteira ≥ 0 sem conversão de texto (`z.number().int().min(0)`) | Zod | AV-02 |
| `packages/validation/src/modules/lesson/schemas/textBlockSchema.ts` | Modify | `textBlockSchema` | Aceita `lottie`; exige os dados e descrição não vazia nesse tipo; rejeita os dados nos demais; rejeita `picture` e `isRunnable` em `lottie` pelas regras atuais | `textBlockLottieSchema` | AV-02 |
| `packages/validation/src/modules/lesson/schemas/index.ts` | Modify | export de `textBlockLottieSchema` | — | — | AV-07 |

### packages/studio — conteúdo

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/studio/public/projects/story/provisional-hangar/lottie.json` | Create | Lottie provisório | Só formas vetoriais, sem imagem ou fonte externa; proporção 752:441; até 50 KB e cerca de 3 s; primeiro e último quadros visivelmente diferentes | — | MV-01, VV-01 |

### apps/server

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/seeders/data/seed-catalog.json` | Modify | `tables.stars[slug=logica-de-programacao].texts` | 0: texto atual, sem mudança; 1: `lottie` `provisional-hangar.json`, contagem 1, com legenda; 2 e 3: falas curtas provisórias | Arquivo do Studio | MV-01, AV-06 |
| `apps/server/src/tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts` | Modify | suíte da rota | CA-03 e CA-04 | Fixtures atuais da suíte | AV-02 |

### apps/web — estilos

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/styles/global.css` | Modify | `.story-scene` e os pseudo-elementos `::view-transition` | 600 ms e entrada de CA-30; a página continua clicável | — | AV-04 |

### apps/web — animação global

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/widgets/components/Animation/types/AnimationProps.ts` | Modify | `size: number \| 'full' \| 'fill'`; `staticFrame?: 'first' \| 'last'`; `onLoad?: () => void`; `name` opcional só quando `src` é dado | Os usos atuais compilam sem mudança | — | AV-03, AV-07 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/index.tsx` | Modify | `LottieAnimation` | Repassa as props novas; padrão `staticFrame='first'` | `useLottieAnimation` | AV-03 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/LottieAnimationView.tsx` | Modify | `LottieAnimationView` | `fill` ocupa 100% da caixa, contido e centralizado; repassa `onDOMLoaded` | `lottie-react` | AV-03 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/useLottieAnimation.ts` | Modify | `useLottieAnimation(params)`; devolve também `handleDomLoaded` | Último quadro em `handleDomLoaded` e quando `isStatic` muda; sem `layers` → `onLoadError`; `onLoad` uma vez por montagem, inclusive com cache | — | AV-03 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/tests/LottieAnimationView.test.tsx` | Modify | suíte | `fill` e `onDOMLoaded` | — | AV-03 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/tests/useLottieAnimation.test.ts` | Modify | suíte | Último quadro, JSON sem `layers`, `onLoad` e nova montagem depois de falha | — | AV-03 |

### apps/web — página Lesson

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useLessonPage.ts` | Modify | `highlight: { key: string; transitionName: string; textBlock: TextBlock } \| null` | Vem de `sequence.getHighlightedItem`; `key` de DT-07; nulo sem bloco atual; a troca segue DT-12 | Core, `useStoryViewTransition` | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonPageView.tsx` | Modify | prop `highlight` | Repassa a `key`; o destaque encolhe com a janela (CA-29) | `StoryHighlight` | AV-03, AV-04 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useLessonPage.test.ts` | Modify | suíte | Destaque, `key` estável ao avançar e nova ao recomeçar | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/LessonPageView.test.tsx` | Modify | suíte | Layout com e sem destaque | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/index.tsx` | Create | `StoryLottie({ textBlock: TextBlock; isHighlighted?: boolean; transitionName?: string })` | Monta a URL com `createAsLottiesStory()` e lê a preferência de movimento | `useFileStorage`, `useReducedMotion`, `useStoryLottie` | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/StoryLottieView.tsx` | Create | `StoryLottieView` | Caixa, legenda, falha e anúncio (ver detalhamento) | `Animation`, `Button` | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/useStoryLottie.ts` | Create | `useStoryLottie({ isHighlighted, isReducedMotion })` | Contrato de "Conceitos novos" | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/tests/StoryLottieView.test.tsx` | Create | suíte | Estados, acessibilidade e legenda ausente | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryLottie/tests/useStoryLottie.test.ts` | Create | suíte | Transições, nova tentativa, foco e movimento reduzido | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useStoryViewTransition.ts` | Create | `useStoryViewTransition(): { runViewTransition(update) }`, `getSceneTransitionName(position)`, `STORY_TRANSITION_ATTRIBUTE` | DT-12 e CA-30 | `flushSync` | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useStoryViewTransition.test.ts` | Create | suíte | Sem suporte, movimento reduzido, callback adiado e nome da cena | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/index.tsx` | Modify | `StoryHighlight({ textBlock, transitionName })` | Lê `hasEntrance` do hook | `useStoryHighlight` | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/useStoryHighlight.ts` | Create | `useStoryHighlight()` | Sem o esmaecimento próprio quando uma view transition traz o destaque | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/tests/useStoryHighlight.test.ts` | Create | suíte | Com e sem transição em andamento | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/StoryHighlightView.tsx` | Modify | `StoryHighlightView({ textBlock, transitionName, hasEntrance })` | Seção "Conteúdo em destaque" com `StoryLottie isHighlighted`; sem `audioFile` | `StoryLottie` | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/tests/StoryHighlightView.test.tsx` | Modify | suíte | Renderiza o Lottie do bloco recebido | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/useStoryHistory.ts` | Modify | `getEntries` | Todos os itens até o bloco de texto atual, menos o que está em destaque, onde quer que ele esteja | Core | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StoryHistoryView.tsx` | Modify | `StoryHistoryView` | Bloco `lottie` usa `StoryLottie`, sem avatar nem balão, com `transitionName={getSceneTransitionName(position)}` | `StoryLottie` | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/useStoryHistory.test.ts` | Modify | suíte | Destaque antes do bloco atual, depois do trecho e no fim da história | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/StoryHistoryView.test.tsx` | Modify | suíte | Lottie na posição certa | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/index.tsx` | Modify | remove a prop `isHighlighted` | Aparência dos balões não muda | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/StoryBlockView.tsx` | Modify | remove a prop `isHighlighted` | O avatar aparece sempre | — | AV-03 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/StoryBlockView.test.tsx` | Modify | suíte | O caso sem avatar passa a verificar o avatar sempre presente | — | AV-03 |

### apps/web — integração

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/tests/lesson/pages/lesson.page.test.ts` | Modify | suíte da rota | Jornadas de AV-04; os casos atuais não mudam de conteúdo | `ServerMock`, `BrowserErrorsFixture` | AV-04 |

### apps/backoffice

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/useMdx.ts` | Modify | caso `lottie` em `parseTextBlocksToMdx` | Mostra a descrição como `Text`, codificada como no tipo `default` | — | AV-05, MV-02 |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/tests/useMdx.test.ts` | Create | suíte | O bloco `lottie` vira um `Text` com a descrição codificada; um bloco `default` não muda | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/types.ts` | Modify | `SupportedTextBlockType` com `'lottie'`; `AddableTextBlockType = Exclude<SupportedTextBlockType, 'lottie'>` | O tipo impede adicionar `lottie` | — | AV-07 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/useLessonStoryPage.ts` | Modify | `handleAddBlock(type: AddableTextBlockType)`; conversões de e para o DTO | Os dados do Lottie atravessam leitura, edição de outros blocos, reordenação e gravação sem mudança | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/tests/useLessonStoryPage.test.ts` | Modify | suíte | CA-23, mover e remover | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlocksView.tsx` | Modify | `BLOCK_TYPES`, `onAddBlock(type: AddableTextBlockType)` | `lottie` fora dos botões de adicionar | — | AV-07, MV-02 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/useTextBlockCard.ts` | Modify | `isLottie: boolean` no retorno | Verdadeiro só no tipo `lottie`, com áudio, imagem e execução indisponíveis | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/useTextBlockCard.test.ts` | Create | suíte | `isLottie` e os controles indisponíveis no tipo `lottie`; um tipo comum não muda | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/TextBlockCardView.tsx` | Modify | prop `isLottie` | Mostra `BlockLottieDetails` no lugar do campo de conteúdo | `BlockLottieDetails` | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/TextBlockCardView.test.tsx` | Create | suíte | Card `lottie` sem campo editável; card comum sem mudança | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockTypeBadge/BlockTypeBadgeView.tsx` | Modify | `TYPE_CLASSNAME.lottie` | Cor própria, diferente das seis atuais | — | AV-07, MV-02 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockLottieDetails/index.tsx` | Create | `BlockLottieDetails` | Alias da View | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockLottieDetails/BlockLottieDetailsView.tsx` | Create | `BlockLottieDetailsView({ description: string; lottie: TextBlockLottieDto })` | Texto puro; legenda ausente mostrada como "Sem legenda" | — | AV-05 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockLottieDetails/tests/BlockLottieDetailsView.test.tsx` | Create | suíte | Dados, aviso e legenda ausente | — | AV-05 |

### scripts e documentação

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `scripts/seed-local-assets.mjs` | Modify | Lotties de história | Envia e verifica `lotties/story/<arquivo>`; limpa os antigos só nesse prefixo; leitura pública só para `lotties/story/*` além das atuais | Catálogo e Studio | MV-01 |
| `scripts/seed-staging-assets.mjs` | Modify | `buildStagingUploadPlan(environment, { storiesDirectory, ... })` | CA-26; continua sem listar, apagar ou mudar policy | Catálogo e Studio | AV-06 |
| `scripts/tests/seed-staging-assets.test.mjs` | Modify | suíte | A fixture do catálogo ganha `stars`; CA-26 | — | AV-06 |
| `documentation/tooling.md` | Modify | seções do seed de staging e do seed local de assets | Descreve `lotties/story` e as recusas novas | — | Revisão |
| `documentation/infrastructure.md` | Modify | passo 4 do CD de staging, as duas linhas de tabela que resumem esse CD e passo de release novo | Inclui as Lotties de história, a regra de DT-11 para Server e Web, o limite no rollback e a execução manual para trocar só o arquivo | — | Revisão |
| `documentation/architecture.md` | Modify | descrição do deploy do Server em staging e das Lotties no storage | Cita `lotties/story` e as Lotties entre os arquivos enviados | — | Revisão |
| `documentation/design.md` | Modify | linha do `Button` na tabela de referências do canvas | `outline` passa a alvo de implementação para ações secundárias de recuperação; `danger` não muda | — | Revisão |

## Detalhamento técnico por camada afetada

- **Core:** estruturas imutáveis, sem dependência de UI ou de storage. `TextBlock` é usado por casos de
  uso que gravam todos os blocos (edição e áudio), por isso a cópia interna e o `dto` precisam
  preservar `lottie`. A geração de áudio ignora o tipo, porque `canHaveAudio` é falso.
- **Validation:** é a fronteira do `PUT`. O Core repete as regras por ser a autoridade; o schema dá o
  `400` com o campo certo.
- **Server:** sem código de produção novo. `DrizzleTextBlockMapper` já passa pelo `TextBlock` e
  `stars.texts` já é `jsonb`. Autorização continua com a checagem atual de conta God.
- **`StoryLottieView`:**
  - A caixa tem `tabIndex={-1}`. Em `loading` e `ready` tem `role='img'` e `aria-label` com a
    descrição, e `aria-busy` em `loading`. Em `error` é um grupo com o texto visível, sem repetir a
    descrição em `aria-label`.
  - A região `role='status'` fica sempre montada, visualmente oculta e fora da caixa, e recebe "Não foi
    possível carregar a animação" em `error`.
  - Em `error`, título e botão não encolhem; a descrição ocupa o espaço restante com rolagem própria.
    Com `isDescriptionScrollable`, ela recebe `tabIndex={0}` e o anel de foco da seção 10 de
    `documentation/design.md`; com `hasTextBelow`, a borda inferior esmaece. O
    esmaecimento e o anel ficam em elementos diferentes, para um não cortar o outro. A regra vale para as quatro
    falhas, mesmo que só o frame Mobile do destaque tenha texto longo o bastante para mostrá-la.
  - A legenda é um parágrafo abaixo da caixa, renderizado só quando existe.
  - O botão usa o `Button` global com contorno, largura do conteúdo e ao menos 44 px de altura no
    Mobile. Descrição e legenda são texto do React, sem `Mdx`.
  - No destaque, a caixa mantém a proporção 752:441 no Desktop e encolhe pela largura e pela altura
    disponíveis. No histórico, alinha com os balões, sem avatar.
- **`useLottieAnimation`:** `stopAt` e os demais controles não mudam. O último quadro é
  `getDuration(true) - 1`, aplicado com `goToAndStop(quadro, true)`.
- **Backoffice:** remover usa a confirmação atual do card. Busca e prévia usam `content`.
- **Storage:** o navegador lê `${CDN}/lotties/story/<arquivo>`. O nome validado impede caminho fora da
  pasta. Os buckets já permitem a origem da Web, porque as Lotties de galáxia usam o mesmo caminho.

## Runtime Flow

1. **Leitura:** `FetchLessonStoryAndQuestionsAction` busca os textos da estrela, e a Web monta a
   `StorySequence` com eles e as questões. O Server devolve o bloco `lottie` pela mesma rota de hoje.
2. **Destaque:** `useLessonPage` pega o bloco atual da tentativa e pergunta ao Core qual item está em
   destaque. `LessonPageView` mostra `StoryHighlight`; `useStoryHistory` lista os demais.
3. **Carregamento:** `StoryLottie` monta a URL do CDN; `Animation` busca o JSON, com cache por URL.
   Em sucesso, toca uma vez em destaque ou mostra o último quadro. Em falha, mostra o painel.
4. **Avanço:** "Continuar" grava a posição como hoje (`PATCH …/continuation`). Nenhum dado do Lottie
   entra nessa escrita. Se a nova posição sai do trecho, o item passa ao histórico, em nova montagem.
5. **Nova tentativa:** só remonta a animação em falha. Não fala com o Server e não muda a tentativa.
6. **Duas abas ou dispositivos:** o destaque segue a posição salva. Um `409` relê a tentativa, como
   hoje, e o destaque é recalculado. Recomeçar cria outra tentativa e a animação volta a tocar.
7. **Edição:** o Backoffice envia todos os blocos no `PUT`. O schema valida, o controller exige conta
   God, o caso de uso recria cada `TextBlock` e o repositório substitui `stars.texts`.

**Ordem de publicação.** Um Server ou uma Web que não conhece o tipo `lottie` lança erro ao ler a
história. A regra geral é publicar os dois antes do conteúdo.

- **Staging, exceção aceita:** o CD do Server envia o arquivo, recarrega o catálogo e só depois publica o
  Server. A Web sai por outro workflow, no mesmo grupo de concorrência, e pode esperar o do Server
  terminar antes de começar o próprio build. Do seed até os dois estarem no ar, a história
  `logica-de-programacao` de staging falha. O limite é aceito por ser um ambiente de teste, atinge só
  essa história e termina com o último dos dois deploys. O E2E de release só deve rodar depois disso.
- **Produção:** o seed não roda lá e nenhuma história ganha Lottie nesta entrega. Um Lottie só pode
  entrar no conteúdo de produção depois que o Server e a Web com este suporte estiverem no ar e o arquivo
  estiver em `lotties/story/`. Voltar **qualquer um dos dois** a uma versão anterior exige antes retirar
  esses blocos do conteúdo.
- **Troca só do arquivo:** mudanças em `packages/studio/**` não disparam o CD do Server. Substituir apenas
  o `lottie.json` exige a execução manual do workflow, como já acontece com as Lotties de galáxia.

# Verification Contract

## Shared setup

- **Core, Web e Backoffice (Jest):** sem serviços. `TextBlocksFaker` com `type: 'lottie'`. O player é
  simulado na fronteira de `lottie-react`, como nos testes atuais.
- **Server:** Docker local e `pnpm --filter @stardust/server run db:test`. A suíte usa `HonoFixture`,
  `SupabaseFixture`, `AuthFixture` e `SpaceFixture`, com `ENV.godAccountIds` zerado em `beforeEach` e
  as estrelas criadas removidas em `afterEach`.
- **Web integração:** `apps/web/playwright.config.ts`; `ServerMock` para as rotas do Server. O arquivo
  do Lottie vem do CDN, então é respondido com `page.route`, inclusive nas falhas. Erros provocados são
  declarados em `browserErrors.allow(...)`.
- **Manual e visual:** `.env.local` da raiz; `db:test`, `db:seed` e
  `pnpm --filter @stardust/server run storage:seed`; Server em `http://localhost:3334`, Web em
  `http://localhost:3000` e Backoffice pelo fluxo de `documentation/playwright.md`, em terminais
  separados. Contas por `eval "$(node ./scripts/export-web-app-e2e-env.mjs --seed)"` e
  `eval "$(node ./scripts/export-backoffice-app-e2e-env.mjs --seed)"`. Nenhuma credencial é escrita.
- **Estado inicial de MV-01 e MV-02:** `logica-de-programacao` com os quatro textos do seed. MV-02
  anota o conteúdo antes de editar e o restaura pelo editor no fim.
- **Doop:** Doop MCP conectado ao canvas `StarDust` (`get_canvas`).
- **Ao terminar:** encerrar só os processos iniciados para a verificação.

## Automated

### AV-01 — Regras do bloco, do destaque e da pasta

**Criteria:** CA-01, CA-02, CA-05, CA-06, CA-07, CA-08, CA-15
**Target / boundary:** `packages/core/src/lesson/domain/structures/tests/TextBlockLottie.test.ts`,
`packages/core/src/lesson/domain/structures/tests/TextBlock.test.ts`,
`packages/core/src/lesson/domain/structures/tests/StorySequence.test.ts` e
`packages/core/src/storage/domain/structures/tests/FileStorageFolderPath.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/lesson/domain/structures/tests/TextBlockLottie.test.ts src/lesson/domain/structures/tests/TextBlock.test.ts src/lesson/domain/structures/tests/StorySequence.test.ts src/storage/domain/structures/tests/FileStorageFolderPath.test.ts`
**Approval condition:** Os quatro arquivos executam e passam, com cada rejeição de CA-02 num caso
próprio e as posições de CA-05 a CA-08 verificadas uma a uma.

### AV-02 — Gravação e validação pela rota

**Criteria:** CA-03, CA-04
**Target / boundary:** `apps/server/src/tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts`
**Command:** `pnpm --filter @stardust/server run db:test`, depois `pnpm --filter @stardust/server run test:hono src/tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts`
**Approval condition:** Passa contra o banco real, com a coluna `texts` lida depois de cada pedido.
Esta suíte também é a prova dos schemas, porque `@stardust/validation` não tem script de teste.

### AV-03 — Animação e widgets da página

**Criteria:** CA-09, CA-10, CA-12, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22, CA-30
**Target / boundary:** testes de `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/`
e de `StoryLottie`, `StoryHighlight`, `StoryHistory`, `StoryBlock` e da raiz em
`apps/web/src/ui/lesson/widgets/pages/Lesson/`
**Command:** `pnpm --filter @stardust/web run test:unit -- src/ui/global/widgets/components/Animation/LottieAnimation/tests src/ui/lesson/widgets/pages/Lesson/tests src/ui/lesson/widgets/pages/Lesson/StoryLottie/tests src/ui/lesson/widgets/pages/Lesson/StoryHighlight/tests src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests`
**Approval condition:** Todos passam, com contagem conferida. Cobrem os três estados, as quatro causas
de falha, o último quadro com o player chegando depois dos dados, a `key` estável ao avançar e nova ao
recomeçar, o foco depois de tentar de novo, o anúncio, a
legenda ausente e a descrição com e sem texto cortado. Nenhum teste fica com menos
casos ou `expect` que a base.

### AV-04 — Jornadas no navegador

**Criteria:** CA-09, CA-10, CA-11, CA-12, CA-13, CA-17, CA-19, CA-20, CA-21, CA-22, CA-29, CA-30
**Target / boundary:** `apps/web/tests/lesson/pages/lesson.page.test.ts`
**Command:** `pnpm --filter @stardust/web run test:integration tests/lesson/pages/lesson.page.test.ts`;
capturas só com `CAPTURE_STORY_SCREENSHOTS=1`
**Approval condition:** Os casos atuais passam sem mudança de resultado, inclusive a entrada pelo mapa e
o redirecionamento sem sessão. Passam também: entrar e sair do destaque; continuar antes do fim da
animação; recarregar durante e depois do destaque; falhar, continuar a leitura, tentar de novo e
recuperar, sem escrita extra ao Server; movimento reduzido; descrição longa no Mobile, rolada por
teclado, com o botão inteiro visível e de ao menos 44 px; e a proporção da caixa em 1024×768 e 1280×720, sem rolagem
horizontal; e a view transition da cena ao entrar e ao sair do destaque. As capturas cobrem os dez frames.

### AV-05 — Editor do Backoffice

**Criteria:** CA-23, CA-24
**Target / boundary:** em `apps/backoffice/src/ui/`: `useMdx.test.ts`, `useLessonStoryPage.test.ts`,
`useTextBlockCard.test.ts`, `TextBlockCardView.test.tsx` e `BlockLottieDetailsView.test.tsx`
**Command:** `pnpm --filter @stardust/backoffice run test:unit -- src/ui/global/widgets/components/Mdx/tests/useMdx.test.ts src/ui/lesson/widgets/pages/LessonStory/tests/useLessonStoryPage.test.ts src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/useTextBlockCard.test.ts src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/TextBlockCardView.test.tsx src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockLottieDetails/tests/BlockLottieDetailsView.test.tsx`
**Approval condition:** Os cinco arquivos executam e passam, com o corpo do `PUT` comparado por inteiro
depois de editar outro bloco, mover e remover.

### AV-06 — Plano de envio para staging e catálogo do seed

**Criteria:** CA-26
**Target / boundary:** `scripts/tests/seed-staging-assets.test.mjs` e, sem mudança nele,
`scripts/tests/seed-database.test.mjs`, que lê o catálogo alterado
**Command:** `node --test scripts/tests/seed-database.test.mjs scripts/tests/seed-staging-assets.test.mjs`
**Approval condition:** Passam sem rede, com um caso para cada recusa, um arquivo compartilhado por duas
estrelas enviado uma vez e o bucket fixo conferido.

### AV-07 — Checagens de base

**Criteria:** CA-01, CA-09, CA-23, CA-24
**Scope:** `@stardust/core`, `@stardust/validation`, `@stardust/server`, `@stardust/web` e
`@stardust/backoffice`; scripts e documentação.
**Checks:** `pnpm run check:code -w <workspace>` e `pnpm run check:types -w <workspace>` nos cinco;
`git fetch origin` e `pnpm --filter @stardust/<workspace> run check:complexity` nos cinco;
`pnpm run check:architecture`; `pnpm run check:test-integrity`;
`pnpm run check:spec-implementation documentation/features/lesson/visual-blocks/spec.md`;
`pnpm run check:changed` por último, agindo sobre o que ele pular. O build da Web roda em AV-08. No CI:
cobertura de linhas e ramos alterados em Core, Server e Web. O gate de mutação não se aplica, porque
nenhum caso de uso muda.
**Approval condition:** Todos passam; nenhuma função nova ou alterada acima do limite de erro de
complexidade; nenhuma referência restante a `isHighlighted` em `StorySequenceItem` ou `StoryBlock`.

### AV-08 — Qualidade web da lição

**Criteria:** CA-27
**Target / boundary:** rota `lesson` de `scripts/web-quality.config.json`, já configurada
**Command:** `pnpm run check:web-quality --route lesson`, com o Server local em execução e a conta de
aluno carregada pelo exportador `--seed`
**Approval condition:** Duas medições. A primeira, **antes da primeira edição de código**, é a base de
comparação. A segunda, com a entrega pronta e o banco semeado, parte de uma tentativa já avançada até a
posição 1, para que o Lottie esteja em destaque. A segunda atinge todos os mínimos. Uma métrica abaixo
é registrada com os números das duas medições, sem baixar mínimos.

## Manual

### MV-01 — Leitura com Lottie

**Criteria:** CA-09, CA-10, CA-11, CA-12, CA-13, CA-25
**Tool / setup:** Playwright CLI, 1440×900 e depois 390×844; stack local do Shared setup.
**Procedure:** Entrar com a conta de aluno; abrir `/lesson/logica-de-programacao`; recomeçar se houver
tentativa; continuar até o Lottie; ver a animação tocar e parar; continuar e conferir que ela não
reinicia; recarregar e conferir que toca uma vez; continuar até ela ir para o histórico; recarregar e
conferir o último quadro.
**Approval condition:** O visual segue CA-09 a CA-13 nos dois viewports; `2xx` no arquivo do Lottie, no
`GET` da tentativa e em `PATCH …/continuation`; console sem erros.

### MV-02 — Edição de uma história com Lottie

**Criteria:** CA-23, CA-24
**Tool / setup:** Playwright CLI, Desktop; Backoffice e Server locais, conta Backoffice do seed com o
UUID em `GOD_ACCOUNT_IDS`.
**Procedure:** Abrir a história de `logica-de-programacao`; abrir o card `lottie` e conferir os dados e o
aviso; conferir os botões de adicionar e a prévia; alterar o último texto e salvar; abrir a lição como
aluno e conferir o Lottie e o texto novo; restaurar o texto original.
**Approval condition:** `PUT` com `2xx`; o Lottie continua na história com os mesmos dados; conteúdo
original restaurado; console sem erros.

## Visual

D13 e D14 valem para todas as capturas desta seção. As imagens do Doop são exportadas no momento da
comparação com `get_frame_screenshot`.

### VV-01 — Lottie em destaque

**Criteria:** CA-09, CA-28
**Reference / setup:** `Leitura com destaque / Desktop` e `/ Mobile`; capturas de AV-04 com a animação
no último quadro.
**Capture / comparison:** Frame contra a captura do mesmo estado e viewport.
**Approval condition:** Iguais em posição, tamanho e borda da caixa, legenda, coluna do histórico e
rodapé; desvios D1, D3 e D15 (Desktop) e D1, D10 e D15 (Mobile).

### VV-02 — Lottie no histórico

**Criteria:** CA-12, CA-28
**Reference / setup:** `Leitura após destaque / Desktop` e `/ Mobile`; capturas de AV-04.
**Capture / comparison:** idem.
**Approval condition:** Iguais em ordem, alinhamento com os balões, altura e legenda; desvios D1, D3 e
D15 (Desktop) e D1, D10, D12 e D15 (Mobile).

### VV-03 — Carregando

**Criteria:** CA-18, CA-28
**Reference / setup:** `Leitura com destaque / carregando / Desktop` e `/ Mobile`; capturas de AV-04 com
a resposta do arquivo retida.
**Capture / comparison:** idem.
**Approval condition:** Iguais: caixa vazia no tamanho final e legenda visível; desvios D1 e D3
(Desktop) e D1 e D10 (Mobile).

### VV-04 — Falha no destaque

**Criteria:** CA-19, CA-22, CA-28
**Reference / setup:** `Leitura com destaque / falha ao carregar / Desktop` e `/ Mobile`, esta com a
descrição longa do frame; capturas de AV-04.
**Capture / comparison:** idem.
**Approval condition:** Iguais em textos, hierarquia, contorno do botão e tamanho da caixa; no Mobile a
descrição é cortada pela rolagem, com a borda inferior esmaecida, e o botão aparece inteiro; desvios D1 e D3 (Desktop) e D1 e D10
(Mobile).

### VV-05 — Falha no histórico

**Criteria:** CA-19, CA-28
**Reference / setup:** `Leitura após destaque / falha ao carregar / Desktop` e `/ Mobile`; capturas de
AV-04.
**Capture / comparison:** idem.
**Approval condition:** Iguais; desvios D1 e D3 (Desktop) e D1, D10 e D12 (Mobile).

# Documentation alignment and revision history

## Alinhamento documental

- **Issue #614:** a Spec segue o PRD onde a issue ficou para trás. A issue ainda pede controles de
  reprodução e pausa, repetição configurável, imagem estática em destaque, "último estado apresentado"
  no histórico, cenas de atividade, comandos `npm` e revisões antigas dos PRDs. Um texto novo será
  proposto ao usuário; a issue não é editada sem autorização.
- **PRD:** `visual-blocks-prd.md` já foi ajustado antes desta Spec (último quadro no histórico,
  2026-12-16). RP-02 permite alternar os lados do destaque; esta entrega usa sempre a direita. O PRD não
  descreve o carregamento, que fica definido em CA-18.
- **PRD, partes adiadas:** RP-05, efeito sonoro de RP-03, regras de questão de RP-08, JN-03 e JN-07
  continuam pendentes.
- **`documentation/architecture.md`, `design.md`, `tooling.md` e `infrastructure.md`:** no mapa de paths.
- **`story-writing-rules.md`, exceção registrada:** a história do seed é conteúdo técnico provisório, só
  local e de staging, e serve para exercitar o Lottie. Ela respeita o limite de cinco textos, mas não traz
  os ganchos de abertura e encerramento nem o resumo final em `informação`. A exceção vale só para os
  quatro textos de `logica-de-programacao` e termina quando a história real for escrita.
- **Regra de seed:** `documentation/hermes/e2e-tester-soul.md` não cita o conteúdo da história
  `logica-de-programacao`, então não muda.
- **Pendência depois do merge:** o envio do arquivo a staging e a história no ar só podem ser
  confirmados depois que os workflows de staging do Server e da Web terminarem.

## Rule Pack

`documentation/rules/core-package-rules.md`, `domain-objects-testing-rules.md`,
`validation-layer-rules.md`, `database-rules.md`, `server-application-rules.md`,
`server-routes-testing-rules.md`, `ui-layer-rules.md`, `widget-tests-rules.md`,
`web-app-routes-testing-rules.md`, `web-application-rules.md`, `backoffice-application-rules.md`,
`story-writing-rules.md`, `code-conventions-rules.md`. Nenhuma Rule cobre os scripts da raiz nem o
conteúdo do Studio; valem `documentation/tooling.md` e os scripts atuais como precedente.

## Histórico de revisões

| Revisão | Data | Mudança |
| ------- | ---- | ------- |
| 1 | 2026-12-16 | Criação a partir da Issue #614, do PRD de blocos visuais (2026-12-16), do registro de revisão de design e das decisões Q1–Q10, com a revisão de design em cinco seções aprovada pelo usuário. Revisão independente de arquitetura e Rules da revisão 1: `clear` na segunda rodada. Corrigidos antes disso: a ordem de publicação passou a exigir Server e Web e a tratar staging como exceção; testes de `useTextBlockCard` e do `useMdx` do Backoffice; `architecture.md` no mapa; exceção às regras de escrita de histórias para o conteúdo provisório. A cópia de `TextBlockDto` em `lesson` foi mantida em sincronia, e a remoção dela fica para uma limpeza separada. |
| 2 | 2026-12-19 | Transições de entrada e saída do destaque a pedido do usuário: RF-11, CA-30, D18, DT-12, novos paths, AV-03 e AV-04 (ACH-16) |
