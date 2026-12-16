---
title: Histórias interativas com sequência única e tentativa na conta
status: in_progress
revision: 4
source:
  - type: issue
    ref: https://github.com/JohnPetros/stardust/issues/720
  - type: prd
    ref: documentation/prds/lesson/lesson-page-prd.md
    revision: last_updated_at 2026-11-14
    requirements: [RP-01, RP-02, RP-04, RP-05, RP-06, RP-07, RP-08, RP-09]
    journeys: [JN-01, JN-02, JN-03, JN-04, JN-05, JN-06]
  - type: direct-request
    ref: Decisões de grilling Q1–Q16 e revisão de design em cinco seções, confirmadas nesta task em 2026-12-14; botão de recomeçar no cabeçalho pedido em 2026-12-15 (Q20); ajustes de leitura e rodapé pedidos em 2026-12-15 (Q21–Q24)
scope:
  - packages/core/src/lesson
  - packages/validation/src/modules/lesson
  - apps/server/src
  - apps/server/rest-client/lesson
  - apps/backoffice/src/rest/services
  - apps/web/src
  - apps/web/tailwind.config.js
  - apps/web/tests/lesson
  - scripts/web-quality.config.json
  - documentation/design.md
last_updated_at: 2026-12-15
---

# Context and scope

## Resultado delimitado

A [Issue #720](https://github.com/JohnPetros/stardust/issues/720) troca as etapas "história" e
"quiz" da página de lição (`/lesson/[starSlug]`) por uma **sequência única** de blocos: textos e
questões aparecem na mesma conversa, uma questão aprovada fica no histórico e o percurso fica
salvo **na conta**, para o aluno sair e retomar de onde parou. O PRD principal é
`documentation/prds/lesson/lesson-page-prd.md` (RP-08, com RP-01, RP-02, RP-04 a RP-07 e RP-09).

Ao final desta entrega:

- O Core monta a sequência a partir do conteúdo atual da estrela (textos, depois questões) e aceita
  questões intercaladas e blocos em destaque, mesmo que nenhum conteúdo use isso hoje.
- O Server guarda uma **tentativa da história** por conta e estrela (`story_attempts`): posição de
  continuação, energia (10 no início), respostas aprovadas e questões com erro. Seis rotas em
  `/lesson/attempts/star/:starId` leem e mudam essa tentativa; a conta vem da sessão.
- A Web desenha a página dos frames Doop: cabeçalho com planeta, histórico de blocos por tom,
  questões no fluxo, rodapés de verificação e o diálogo "Energia esgotada". As cinco questões atuais
  (`selection`, `checkbox`, `drag-and-drop`, `drag-and-drop-list`, `open`) continuam funcionando; a
  de seleção segue os frames, as outras quatro mantêm a interação atual.
- A conclusão usa contagens calculadas pelo Server e segue para `/rewarding/star` com o mesmo cookie
  de hoje.

## Fora do escopo

- RP-03 além do que já existe (a narração por bloco continua como está), RP-10 (medição do
  percurso), RP-11 (ambiente do planeta), RP-12 (efeitos sonoros) e RP-13 (controles de áudio).
- Dicas por alternativa ("Faísca"), salvar a seleção em andamento ou as alternativas travadas
  (`documentation/prds/lesson/multiple-choice-prd.md`).
- Novos tipos de atividade (múltipla escolha nova, escrita de código, programação em blocos): cada
  um tem issue própria.
- Mudança de conteúdo das estrelas e os blocos visuais em Lottie da issue #614; o destaque existe no
  modelo e no layout, mas nenhum conteúdo o liga.
- Mudanças no resultado e na recompensa (`/rewarding/star`, `PUT /profile/users/:userId/reward/star`)
  e no formato do cookie de recompensa.
- A mudança do `scripts/check-web-quality.mjs` para gerar e servir o build sozinho, entregue como
  manutenção de tooling separada (Q15).
- O desenho Doop do botão "Recomeçar história" do cabeçalho e do diálogo de confirmação, e a entrada do requisito no PRD da página de lição (D13): ficam para o fluxo `design` e para uma revisão do PRD.
- Renomear a pasta `QuizStage/`: os widgets de questão ficam no lugar; o renome é refatoração
  mecânica posterior.

## Classificação

Modo **full**: nova persistência com migration, concorrência de escrita, regras de posição e de
energia no Server, contrato HTTP novo consumido por duas apps e reescrita da página de lição.

## Decisões de grilling registradas

| ID | Decisão |
| --- | --- |
| Q1 A | O Core monta a sequência: textos e depois questões (`createFromContent`); `create(items)` aceita intercalação. Identidade posicional; uma tentativa cuja posição salva passa do fim de um conteúdo encolhido é recriada. |
| Q2 A | Rotas de comando em `/lesson/attempts/star/:starId`; a conta vem da sessão. |
| Q3 A | A resposta aprovada é salva no momento da aprovação como `{ questionPosition, answer }` e move a continuação para depois da questão na mesma escrita; o "Continuar" seguinte é só local. |
| Q4 A | `isHighlighted` opcional nos itens da sequência (nada o liga); a Web suporta o layout; testes de widget o cobrem; os quatro frames de destaque são conferidos só no Doop, com a captura de runtime adiada para #614. |
| Q5 A | UI otimista com escritas em segundo plano; o valor de energia do Server prevalece; outras falhas mostram toast e a história segue; falha da carga inicial mostra o estado de erro da página. Na seção 3: um `409` faz a página reler a tentativa e redesenhar; com energia 0 abre o diálogo. |
| Q6 B | `incorrectAnswersCount` = número de questões com ao menos uma resposta errada (`incorrectQuestionPositions`); `questionsCount` = questões da sequência; `POST …/completion` só remove a tentativa quando a continuação é igual ao total de blocos (senão `409`) e devolve as contagens; o cookie não muda de formato. |
| Q7 A | A checagem da trilha roda só no `GET` (`SpaceMiddleware.verifyStarAccess`, estrela da URL; `404` desconhecida, `403` bloqueada); as demais rotas exigem uma tentativa existente (`404`). |
| Q8 A | Tons: `default`→panda (com título quando houver), `user`→aluno, `quote`→info (com título quando houver), `alert`→aviso (com título quando houver), `image` e `list`→balão panda, `code`→`CodeSnippet`; o tom `tip` não é usado. Mapeamento num widget novo da lição; o `Mdx` global não muda. |
| Q9 A | O botão de áudio do cabeçalho fica de fora (divergência aprovada em todos os frames até RP-13). |
| Q10 A | "Sair" vai direto à Galáxia, sem confirmação; o `AlertDialog` de saída atual sai. |
| Q11 A | A questão de seleção segue os frames sem a dica: estados do `ChoiceOption`; resposta errada marca e trava a alternativa com "Incorreta · a nave perdeu 1 de energia"; o aluno escolhe de novo direto; travas não são salvas. As outras quatro mantêm aparência e interação ("Tentar novamente"). |
| Q12 A | O invólucro `StudentAnswer` mostra o widget atual de cada tipo, somente leitura, no estado aprovado (divergência aceita para os quatro tipos sem frame). |
| Q13 A | O contador de segundos (localStorage, com uma chave por estrela, para não se misturar com o dos desafios) corre durante toda a história, atravessa recarregamentos no mesmo navegador e é limpo na conclusão e no reinício. |
| Q14 A | `AccessStarPageAction` também devolve o planeta da estrela (nome, imagem, conceito) a partir da trilha que já carrega; o cabeçalho Desktop mostra o bloco do planeta. |
| Q15 A | A mudança do script de qualidade web (gerar e servir o build) é manutenção de tooling separada, integrada antes da checagem final desta entrega. |
| Q16 B | `tooling.md` mantém a medição anterior à mudança; esta Spec registra a dispensa para a rota `lesson`, que nunca foi medida, e mede uma vez com a página pronta. |
| Q17 A | Revisão 2: o cabeçalho mostra "N de M" com N igual aos blocos passados (continuação 2 → "2 de N"), como a definição de progresso e CA-27; o texto de CA-15 dizia "3 de N". |
| Q18 A | Revisão 2: o botão flutuante de feedback global não aparece na página da história (`/lesson/[starSlug]`); `/lesson/ending` e as demais rotas o mantêm. |
| Q19 A | Revisão 2: aceitas as divergências D8–D12 (D11: `CodeSnippet` global preservado; D12: título no Mobile após o destaque, pois os frames se contradizem; sem a linha de explicação do rodapé de acerto, sem "Executar" no código das questões, escala e alvos globais herdados) e o diálogo, o cabeçalho e os ajustes dos reviews entram no mapa de paths. |
| Q20 A | Revisão 3: o cabeçalho da lição ganha o botão "Recomeçar história" (ícone `reload`, mesmo estilo dos botões de sair e de anotações), que abre um `AlertDialog` de confirmação ("Recomeçar história?" com "Recomeçar" e "Cancelar"); confirmar usa o mesmo reinício do diálogo de energia (`DELETE` e depois `GET`, 10 de energia, contador e respostas zerados); cancelar não muda nada. O botão fica desabilitado enquanto recomeçar ou concluir está em andamento (`isBusy`); "continuar" não o desabilita, pois a fila de escritas é aguardada antes do `DELETE`. Não existe frame Doop para o botão nem para o diálogo (D13). Q10 não muda: "Sair" continua indo direto à Galáxia, e o `AlertDialog` de confirmação é só do reinício. Limite aceito: depois de confirmar, o foco cai no corpo da página, porque o gatilho fica desabilitado durante o reinício e o `AlertDialog` global não oferece `onCloseAutoFocus`. |
| Q21 A | Revisão 3: os blocos do histórico começam sob o título, no topo da área de leitura (sem `mt-auto`); a rolagem para o fim continua quando o histórico passa da altura, então os frames, que mostram o histórico cheio, não mudam. A jornada de AV-09 do reinício confere o primeiro bloco logo abaixo do título. |
| Q22 A | Revisão 4: a sombra sob o título só aparece quando blocos saem por baixo dele; com o histórico curto e o título sem nada a esconder, não há sombra. Um marcador de uma linha no topo da área de rolagem (`IntersectionObserver`) liga e desliga a sombra. |
| Q23 A | Revisão 4: cada bloco do histórico entra com fade e subida de 16 px (0,5 s, atraso de 0,15 s) ao montar, inclusive os de um histórico recarregado; com a preferência de movimento reduzido fica só o fade. O rodapé não ganha animação própria de entrada (tentada e removida a pedido). |
| Q24 A | Revisão 4: o ícone do rodapé de feedback é uma animação Lottie (`feedback-success` e `feedback-danger`), tocada uma vez, sem loop, no tamanho atual do ícone (48 px no Desktop, 40 px no Mobile); os dois JSON são novos em `apps/web/public/lotties/` e entram em `AnimationName` e `lotties.ts`. O projeto não tinha Lottie de check nem de X. |
| Q25 A | Revisão 4: correção sem decisão de produto: o banco de itens do arrastar e soltar renderiza `DropZoneBank` (que já é um `<li>`) direto dentro do `<ul>`, sem `<li>` por fora (erro de hidratação). |
| Derivadas | Energia começa em 10 e toda submissão errada de qualquer tipo custa 1 na verificação; as 5 vidas e o desconto no clique de "Tentar novamente" saem. Energia 0 ao abrir mostra o diálogo logo. Recomeçar = `DELETE` e depois `GET`; Sair mantém a tentativa. Estrela concluída revisitada começa tentativa nova. Progresso = blocos passados sobre o total, questão contada só depois de aprovada, 100% só na conclusão; "N de M" só no Desktop. Etapas e a confirmação "Bora!" do quiz saem; narração por bloco e o botão de anotações ficam. |

# Implementation Contract

## Requisitos funcionais

| RF | Requisito | Origem |
| --- | --- | --- |
| RF-01 | O Core monta a sequência única da história com posição, tipo (texto ou questão) e destaque de cada item, a partir do conteúdo atual da estrela. | RP-02, RP-04, Q1, Q4 |
| RF-02 | O Server mantém uma tentativa por conta e estrela: cria no primeiro `GET`, devolve a mesma depois, recria quando o conteúdo encolheu, e só a entrega para estrela acessível pela trilha. | RP-01, RP-08, Q2, Q7 |
| RF-03 | O avanço da leitura salva a posição de continuação respeitando a regra de posição alcançável. | RP-06, RP-08, Q3 |
| RF-04 | Cada submissão errada custa 1 de energia e marca a questão como errada; a aprovação salva a resposta e move a continuação; a seleção trava a alternativa errada; os outros tipos usam "Tentar novamente". | RP-04, RP-05, Q3, Q6, Q11 |
| RF-05 | Com energia 0 a história para no diálogo "Energia esgotada", que recomeça do zero ou sai mantendo a tentativa. | RP-05, JN-05 |
| RF-06 | O cabeçalho mostra o progresso único da história, a energia e, no Desktop, o planeta e o "N de M". | RP-06, Q14 |
| RF-07 | A conclusão usa as contagens do Server, grava o cookie de recompensa e leva ao resultado; o contador de segundos cobre a história toda. | RP-07, JN-06, Q6, Q13 |
| RF-08 | "Sair" leva direto à Galáxia sem apagar a tentativa; ao voltar, o histórico mostra os blocos passados e as respostas aprovadas somente leitura. | RP-08, JN-04, Q10, Q12 |
| RF-09 | A página segue os frames Doop: histórico por tom, destaque, questão no fluxo, rodapés, diálogo, responsividade e acessibilidade. | RP-02, RP-09, JN-01–JN-03 |
| RF-10 | As escritas da tentativa são otimistas, em fila por aba; `409` faz reler e redesenhar; outras falhas mostram toast; a falha da conclusão permite tentar de novo. | Q5 |
| RF-11 | O modelo antigo (etapas, `Quiz`, `Story`, `LessonProgress`, `LessonStage`, 5 vidas, "Bora!") sai do código. | Q1, derivadas |
| RF-12 | A rota da lição entra na verificação de qualidade web e é medida uma vez com a página pronta. | Q15, Q16 |
| RF-13 | O Backoffice implementa os métodos novos do port `LessonService` com as mesmas rotas. | Contrato do port |
| RF-14 | O cabeçalho oferece "Recomeçar história" com confirmação, que reinicia a tentativa como o diálogo de energia esgotada. | Q20, RF-05 |
| RF-15 | A leitura é acabada: a sombra do título só com rolagem, entrada animada dos blocos e ícones Lottie, de uma reprodução, no rodapé de feedback. | Q22, Q23, Q24 |

## Critérios de aceitação

| CA | RF | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- |
| CA-01 | RF-01 | 3 blocos de texto e 2 questões da estrela | `StorySequence.createFromContent` | Posições 0–4; textos em 0–2 e questões em 3–4, na ordem original; `blocksCount` 5; `questionsCount` 2; nenhum item em destaque | AV-01 |
| CA-02 | RF-01 | Itens com uma questão entre dois textos e um texto com destaque | `StorySequence.create(items)` | Ordem e posições preservadas; `isQuestionAt` verdadeiro só na questão; `getItem` do texto destacado tem `isHighlighted` verdadeiro; posição fora da faixa é rejeitada | AV-01 |
| CA-03 | RF-02 | Conta sem tentativa na estrela acessível | `GET /lesson/attempts/star/:starId` duas vezes | `200` com continuação 0, energia 10 e listas vazias; a linha existe em `story_attempts`; a segunda resposta tem o mesmo `id` | AV-03, AV-06 |
| CA-04 | RF-02 | Tentativa com continuação 7 e a estrela agora com 5 blocos (ou uma resposta aprovada numa posição que deixou de ser questão) | `GET` | Tentativa antiga removida e nova devolvida (continuação 0, energia 10) | AV-02, AV-03, AV-06 |
| CA-05 | RF-02 | Pedidos sem sessão, com `starId` inválido, estrela inexistente e estrela bloqueada na trilha da conta | `GET` | `401`, `400`, `404` e `403`, sem criar linha | AV-05, AV-06 |
| CA-06 | RF-02 | Tentativa da conta A na estrela | Conta B chama `PATCH`, `POST` e `DELETE` na mesma estrela sem ter tentativa | `404` em todas; a linha de A não muda | AV-06 |
| CA-07 | RF-03 | Continuação 0, textos em 0–2 e questão em 3 | `PATCH …/continuation` com 3, depois 4, depois 2 | 3 → `200` com continuação 3; 4 → `409` (questão não aprovada no caminho); 2 → `200` sem mudança; valor acima do total de blocos → `409`; valor menor que 1 → `400` | AV-02, AV-03, AV-06 |
| CA-08 | RF-04 | Continuação na questão 3, energia 10 | Duas vezes `POST …/incorrect-answers` com 3 | Energia 9 e depois 8; `incorrectQuestionPositions` igual a `[3]` nas duas respostas | AV-02, AV-03, AV-06 |
| CA-09 | RF-04, RF-05 | Energia 0 na questão 3 | `POST …/incorrect-answers` e `POST …/approved-answers` | `409` nas duas, sem mudança na linha | AV-02, AV-03, AV-06 |
| CA-10 | RF-04 | Continuação na questão 3 | `POST …/approved-answers` com 3 e uma resposta, repetido, e depois com 4 | Primeira: `200`, continuação 4, resposta guardada; repetição: `200` sem mudança; posição 4 com continuação ainda em 3 → `409` | AV-02, AV-03, AV-06 |
| CA-11 | RF-04 | Corpo de `approved-answers` com `answer` fora do formato (objeto, texto acima de 500 caracteres, lista acima de 50 itens, número negativo) ou sem `questionPosition` | `POST` | `400`, sem mudança | AV-06 |
| CA-12 | RF-07 | Continuação igual ao total de blocos, 2 questões, uma delas com erro | `POST …/completion` | `200` com `{ questionsCount: 2, incorrectAnswersCount: 1 }` e a linha removida; com continuação menor → `409`; sem tentativa → `404` | AV-02, AV-03, AV-06 |
| CA-13 | RF-04, RF-10 | Energia 1 na questão 3 | Dois `POST …/incorrect-answers` em paralelo | A linha termina com energia 0; nunca negativa nem restaurada; no máximo uma resposta `200` com energia 0, a outra `409`; `version` avança uma vez por escrita aceita | AV-06 |
| CA-14 | RF-05 | Tentativa existente | `DELETE /lesson/attempts/star/:starId` e depois `GET` | `204`; o `GET` seguinte devolve tentativa nova com energia 10 | AV-03, AV-06 |
| CA-15 | RF-06, RF-09 | Aluno autenticado abre uma estrela acessível com tentativa em continuação 2 | A página carrega | Blocos 0–2 visíveis; cabeçalho com saída, energia do Server, botão de recomeçar (Q20), botão de anotações e barra de progresso; no Desktop, imagem, nome e conceito do planeta e "2 de N" (blocos passados); no Mobile, sem planeta e sem contagem | AV-07, AV-08, AV-09, VV-01 |
| CA-16 | RF-03 | Último bloco visível é texto | O aluno aciona "Continuar" (clique ou Enter) | O bloco seguinte aparece e entra na área visível; o progresso sobe; `PATCH …/continuation` é enviado com a nova posição, depois das escritas anteriores da aba | AV-08, AV-09, MV-01 |
| CA-17 | RF-09 | Blocos `default`, `user`, `quote`, `alert`, `image`, `list` e `code`, `default`, `quote` e `alert` com e sem título | O histórico renderiza | `default` → tom panda; `user` → aluno; `quote` → info; `alert` → aviso; `image` e `list` → balão panda; `code` → `CodeSnippet`. `default`, `quote` e `alert` mostram o título quando houver; os demais nunca; nenhum rótulo "Panda"; botão de narração só quando o bloco tem áudio | AV-08, VV-01 |
| CA-18 | RF-04 | Questão de seleção na continuação, energia 10 | Aluno escolhe a alternativa errada e verifica; escolhe a certa e verifica; aciona "Continuar" | Errada: alternativa marcada e travada com "Incorreta · a nave perdeu 1 de energia", energia 9 na hora, "Verificar resposta" desabilitado até outra escolha, `POST …/incorrect-answers`. Certa: rodapé de sucesso, `POST …/approved-answers`. "Continuar": próximo bloco sem nova escrita | AV-08, AV-09, MV-01, VV-02, VV-03, VV-04 |
| CA-19 | RF-04 | Questão `checkbox`, `drag-and-drop`, `drag-and-drop-list` ou `open` na continuação | Aluno erra, aciona "Tentar novamente", acerta | Erro: rodapé de erro com "Tentar novamente", energia −1 e `POST …/incorrect-answers`; "Tentar novamente" limpa a resposta sem custo; acerto: rodapé de sucesso e `POST …/approved-answers` | AV-08, AV-09 |
| CA-20 | RF-08 | Tentativa com resposta aprovada na questão 3 e continuação 4 | O aluno abre a página | A questão 3 aparece no histórico dentro de `StudentAnswer`, com a resposta aprovada e sem interação; o bloco 4 é o atual | AV-08, AV-09, MV-01, VV-05 |
| CA-21 | RF-05 | Energia chega a 0 (ou a página abre com energia 0) | — / aluno aciona "Recomeçar história" ou "Sair" | O diálogo "Energia esgotada" abre e prende o foco. Recomeçar: `DELETE` e `GET`, página redesenhada do início com energia 10 e contador zerado. Sair: Galáxia, tentativa mantida | AV-08, AV-09, VV-06 |
| CA-22 | RF-07 | Último bloco passado (continuação igual ao total) | Aluno aciona "Continuar" | O botão fica ocupado; `POST …/completion` depois das escritas pendentes; o cookie de recompensa recebe `questionsCount` e `incorrectAnswersCount` do Server, `secondsCount` do contador e `starId`; o contador é limpo; navegação para `/rewarding/star` | AV-08, AV-09, MV-01 |
| CA-23 | RF-08 | Página da lição aberta | Aluno aciona a saída do cabeçalho | Navegação direta para `/space`, sem diálogo; nenhuma escrita remove a tentativa | AV-08, AV-09 |
| CA-24 | RF-10 | Uma escrita da tentativa recebe `409` | — | A página relê com `fetchStoryAttempt` e redesenha a partir dela; se a energia relida for 0, abre o diálogo | AV-08 |
| CA-25 | RF-10 | Uma escrita (exceto conclusão) falha com erro diferente de `409` | — | Toast de erro e a história segue com o estado otimista. Na conclusão: toast, a página fica no último bloco e "Continuar" tenta de novo. Limite conhecido, fora desta entrega: se o Server aceitou a conclusão e a resposta se perdeu, a nova tentativa recebe `404` (a tentativa já foi apagada) e a recompensa não é reentregue | AV-08 |
| CA-26 | RF-10 | A carga inicial da tentativa falha no Server | A página é pedida | `FetchLessonStoryAndQuestionsAction` lança o erro e a rota mostra o estado de erro existente do App Router | AV-07 |
| CA-27 | RF-06 | Sequência de 5 blocos, questão em 3 | Continuação em 3 (questão não aprovada), depois aprovada, depois no fim | Progresso 3 de 5 com a questão aberta; 4 de 5 depois da aprovação; 100% só com a conclusão aceita | AV-08 |
| CA-28 | RF-01, RF-09 | Item da sequência com `isHighlighted` (só montado em teste) | É o bloco atual; depois é passado | Layout de destaque (`StoryHighlight`) enquanto atual; entrada normal no histórico depois | AV-08, VV-07 |
| CA-29 | RF-09 | Página em uso no teclado e leitor de tela | Navegação por Tab, Enter e leitura | Ação principal do rodapé por Enter; feedback anunciado em região `polite`; alternativa travada desabilitada e anunciada; foco preso no diálogo e devolvido ao fechar; alvos de 44 px no Mobile | AV-08, AV-09 |
| CA-30 | RF-09 | Os 15 frames sem destaque da matriz visual | Capturas Playwright nos mesmos estados (1440×900 e 390×844) | Composição, hierarquia, medidas, tipografia, cores, bordas, ícones e estados iguais aos frames, com só as divergências aprovadas | VV-01–VV-06 |
| CA-31 | RF-11 | Código depois da entrega | Busca e checagem de tipos | `Quiz`, `Story`, `LessonProgress` e `LessonStage` não existem no Core; `StoryStage`, o contêiner `QuizStage` e `QuestionStem` não existem na Web; nenhuma tela mostra "Bora!"; a energia não começa em 5 | AV-09, AV-10 |
| CA-32 | RF-07 | História em andamento | Aluno recarrega a página no mesmo navegador; depois recomeça | O contador continua do valor salvo depois do recarregamento; zera no reinício e na conclusão | AV-08 |
| CA-33 | RF-06 | Estrela acessível de um planeta | `AccessStarPageAction` | Devolve a estrela e o planeta dela (`name`, `image`, `concept`) da trilha já carregada, ou `planet: null` quando a trilha não a contém (o cabeçalho então omite o planeta); estrela bloqueada continua em `notFound` | AV-07 |
| CA-34 | RF-12 | Página pronta e build de produção servido | `check:web-quality` da rota `lesson` | Cada métrica de cada preset atinge o mínimo configurado | AV-11 |
| CA-36 | RF-09 | Aluno em `/space` ou `/lesson/ending`, e em `/lesson/<estrela>` | A página renderiza o layout de feedback | O botão flutuante de feedback aparece em `/space` e em `/lesson/ending` e não aparece em `/lesson/<estrela>` (Q18) | AV-08 |
| CA-37 | RF-14 | História em andamento (respostas dadas, energia menor que 10, contador com tempo) | Aluno toca em "Recomeçar história" no cabeçalho e depois confirma; em outra tentativa cancela | Confirmar reinicia a tentativa (`DELETE` e `GET`): 10 de energia, primeiro bloco, "0 de N", respostas e contador zerados, e o mesmo vale depois de recarregar a página; cancelar fecha o diálogo sem chamar o Server nem mudar a tentativa; com recomeçar ou concluir em andamento o botão fica desabilitado; falha no `DELETE` ou no `GET` mostra o toast de erro e mantém a tela; o botão tem nome acessível "Recomeçar história" e alvo de 44 px no Mobile (o foco depois de confirmar cai no corpo da página: limite aceito, Q20/D13) | AV-08, AV-09, MV-02 |
| CA-38 | RF-15 | Histórico que cabe na área de leitura; depois, histórico maior que a área, já rolado | A página renderiza e o aluno avança | Sem sombra sob o título enquanto o primeiro bloco está à vista; a sombra aparece quando o marcador do topo sai da vista (`isScrolled`) e some ao voltar | AV-08, MV-03 |
| CA-39 | RF-15 | Bloco novo entra no histórico ("Continuar") | O bloco monta | O `article` começa com opacidade 0 e 16 px abaixo e termina em opacidade 1, sem deslocamento, em 0,5 s com atraso de 0,15 s; a preferência de movimento reduzido tira o deslocamento | MV-03 |
| CA-40 | RF-15 | Rodapé de resposta certa ou errada | O rodapé renderiza | O ícone é a animação Lottie `feedback-success` ou `feedback-danger` (uma reprodução, sem loop); texto e botão aparecem sem animação própria; sem feedback não há animação | AV-08, MV-03 |
| CA-41 | RF-09 | Questão de arrastar e soltar com banco de itens | A View renderiza | Nenhum `<li>` dentro de outro e nenhum `<ul>` dentro de `<ul>`; sem erro de hidratação no console | AV-08 |
| CA-35 | RF-13 | Backoffice compila contra o port | `check:types` do Backoffice | Os seis métodos novos existem e chamam as mesmas rotas da Web | AV-10 |

## Design Contract

Fonte visual canônica: canvas Doop `StarDust` (https://doop.design/c/iTvx3bvEsu), páginas `Desktop`
e `Mobile`. Registro de revisão:
[`documentation/design-reviews/lesson/lesson-page-prd.md`](../../../design-reviews/lesson/lesson-page-prd.md)
(`verdict: pass`, `prd_last_updated_at: 2026-11-14`, revisado em 2026-12-14). Os 19 frames abaixo
conferem com o `updated_at` do registro (checagem por `get_frame` em 2026-12-14). Builders e
reviewers inspecionam frames, componentes e tokens pelo Doop MCP; nenhuma medida ou token é copiado
para esta Spec.

Componentes do canvas e seus correspondentes na Web:

- `LessonHeader` (`size: desktop | mobile`) → widget `LessonHeader`.
- `StoryBlock` (`tone: panda | info | tip | warning | student`, `avatar`, `audio`) → widget
  `StoryBlock`.
- `StudentAnswer` → widget `StudentAnswer`.
- `PageHeading` → título da história (nome e número da estrela), em `StoryHeading`; `StoryHistory` o renderiza sem destaque e `LessonPageView`, sobre as duas colunas, com destaque.
- `ChoiceOption` → `Option` da questão de seleção.
- `LessonFooter` (`state: continue | check | disabled`) e `FeedbackFooter` (`tone: success | danger`)
  → widget `StoryFooter`.
- Diálogo "Energia esgotada" → widget `EnergyDepletedDialog`, sobre o `Dialog` global.

### Matriz de referências visuais

| Surface / route | State / viewport | Doop page / frame / components | CA / VV | Allowed deviations |
| --- | --- | --- | --- | --- |
| `/lesson/[starSlug]` | Leitura, bloco atual de texto, 1440×900 | Desktop / `Lição / História / Leitura sem destaque / Desktop` / `LessonHeader`, `PageHeading`, `StoryBlock`, `LessonFooter` | CA-15, CA-16, CA-17 / VV-01 | D1, D3, D13, D14 |
| idem | Leitura, 390×844 | Mobile / `Lição / História / Leitura sem destaque / Mobile` | CA-15, CA-17 / VV-01 | D1, D10, D13, D14 |
| idem | Bloco atual em destaque, 1440×900 | Desktop / `Lição / História / Leitura com destaque / Desktop` | CA-28 / VV-07 | D1, D3, D7, D13, D14 |
| idem | Bloco em destaque, 390×844 | Mobile / `Lição / História / Leitura com destaque / Mobile` | CA-28 / VV-07 | D1, D7, D13, D14 |
| idem | Destaque já passado, 1440×900 | Desktop / `Lição / História / Leitura após destaque / Desktop` | CA-28 / VV-07 | D1, D3, D7, D13, D14 |
| idem | Destaque já passado, 390×844 | Mobile / `Lição / História / Leitura após destaque / Mobile` | CA-28 / VV-07 | D1, D7, D12, D13, D14 |
| idem | Questão de seleção sem escolha, 1440×900 | Desktop / `Lição / História / Questão / sem seleção / Desktop` / `ChoiceOption`, `LessonFooter state=disabled` | CA-18 / VV-02 | D1, D3, D9, D11, D13, D14 |
| idem | Sem escolha, 390×844 | Mobile / `Lição / História / Questão / sem seleção / Mobile` | CA-18 / VV-02 | D1, D9, D10, D11, D13, D14 |
| idem | Alternativa escolhida, 1440×900 | Desktop / `Lição / História / Questão / alternativa selecionada / Desktop` / `LessonFooter state=check` | CA-18 / VV-02 | D1, D3, D9, D11, D13, D14 |
| idem | Alternativa escolhida, 390×844 | Mobile / `Lição / História / Questão / alternativa selecionada / Mobile` | CA-18 / VV-02 | D1, D9, D10, D11, D13, D14 |
| idem | Resposta errada, 1440×900 | Desktop / `Lição / História / Questão / resposta incorreta / Desktop` | CA-18 / VV-03 | D1, D2, D3, D9, D11, D13, D14 |
| idem | Resposta errada, 390×844 | Mobile / `Lição / História / Questão / resposta incorreta / Mobile` | CA-18 / VV-03 | D1, D2, D9, D10, D11, D13, D14 |
| idem | Nova escolha após erro, 1440×900 | Desktop / `Lição / História / Questão / nova tentativa / Desktop` | CA-18 / VV-03 | D1, D2, D3, D9, D11, D13, D14 |
| idem | Nova escolha, 390×844 | Mobile / `Lição / História / Questão / nova tentativa / Mobile` | CA-18 / VV-03 | D1, D2, D9, D10, D11, D13, D14 |
| idem | Resposta certa, 1440×900 | Desktop / `Lição / História / Questão / resposta correta / Desktop` / `FeedbackFooter tone=success` | CA-18 / VV-04 | D1, D3, D8, D9, D11, D13, D14 |
| idem | Resposta certa, 390×844 | Mobile / `Lição / História / Questão / resposta correta / Mobile` | CA-18 / VV-04 | D1, D8, D9, D10, D11, D13, D14 |
| idem | Questão aprovada no histórico, 1440×900 | Desktop / `Lição / História / Questão / consulta no histórico / Desktop` / `StudentAnswer` | CA-20 / VV-05 | D1, D3, D4, D7, D9, D11, D13, D14 |
| idem | Questão aprovada no histórico, 390×844 | Mobile / `Lição / História / Questão / consulta no histórico / Mobile` | CA-20 / VV-05 | D1, D4, D7, D9, D10, D11, D13, D14 |
| idem | Energia esgotada, 1440×900 | Desktop / `Lição / História / Diálogo de energia esgotada / Desktop` | CA-21 / VV-06 | D1, D3, D13, D14 |
| idem | Energia esgotada, 390×844 | Sem frame: o diálogo do Desktop em largura total do viewport, botões empilhados | CA-21 / VV-06 | D6, D10, D13, D14 |
| idem | Erro, "Tentar novamente" e aprovação dos tipos `checkbox`, `drag-and-drop`, `drag-and-drop-list`, `open` | Sem frame: widgets atuais dentro da área de questão; `FeedbackFooter tone=danger` e `tone=success` | CA-19 / — | D5, D13, D14 |
| `/lesson/[starSlug]` | Leitura com rolagem, entrada dos blocos e ícones Lottie do rodapé de feedback, 1440×900 | sem frame para o movimento (D14) | CA-38–CA-40 / MV-03 | D14 |
| `/lesson/[starSlug]` | Cabeçalho com o botão "Recomeçar história" e o diálogo de confirmação, 1440×900 e 390×844 | sem frame (D13) | CA-37 / MV-02 | D13 |

### Precedência e divergências

- Precedência: tokens e utilitários de `apps/web/tailwind.config.js` e `documentation/design.md`;
  comportamento dos componentes globais (`Dialog`, `AlertDialog`, `Button`, `Icon`, `CodeSnippet`, `Speaker`,
  `NotesDrawer`, `AnimatedProgressBar`); frames e componentes do canvas. Os tokens de tom da
  história (`--color-story-<tom>-<papel>` no Doop) entram na Web como `--theme-story-<tom>-<papel>`
  e `theme.story.*`, com valores lidos por `get_tokens`, e ganham linhas na tabela da seção 10 de
  `documentation/design.md`.
- Divergências aprovadas:
  - **D1 (Q9):** sem o botão de áudio no cabeçalho.
  - **D2 (Q11):** sem a caixa "Faísca · dica" na alternativa errada; fica só o estado travado com
    "Incorreta · a nave perdeu 1 de energia".
  - **D3 (Q14):** imagem, nome e conceito reais do planeta da estrela.
  - **D4 (Q12):** `StudentAnswer` dos quatro tipos sem frame mostra o widget atual somente leitura.
  - **D5 (Q11):** os quatro tipos sem frame mantêm aparência e interação atuais.
  - **D6:** diálogo no Mobile sem frame, refluído do Desktop.
  - **D7 (Q4, #614):** o destaque não tem Lottie nem conteúdo que o ligue; o layout segue o frame e
    a captura de runtime fica para #614.
  - **D8 (Q19):** o rodapé de acerto mostra só "Resposta correta!", sem a linha de explicação, que
    não tem dado de origem.
  - **D9 (Q19):** o código da questão e o da resposta no histórico (`StudentAnswer`) não têm o botão
    "Executar", como na página atual: rodar o código pode revelar a resposta. Os blocos `code` da
    história mantêm "Executar" quando `isRunnable`.
  - **D10 (Q19):** no Mobile, o texto e os espaçamentos seguem a escala global de 90,5% da raiz, e
    os três botões do `CodeSnippet` global ficam abaixo de 44 px; ambos são componentes e regra
    globais preservados.
  - **D11 (Q19):** o `CodeSnippet` global é preservado como está (tipografia e altura de linha do
    editor, faixa da linha atual, barra de rolagem e cor dos botões) e o `Button` global (a largura do
    texto de "Verificar resposta" e "Continuar" varia alguns pixels com a fonte), por isso difere do desenho
    das questões e do histórico; a precedência acima o coloca antes dos frames.
  - **D12 (Q19):** em `Leitura após destaque / Mobile` o título da estrela aparece sob o cabeçalho,
    como em `Leitura sem destaque / Mobile`; os dois frames se contradizem e o código segue o de
    leitura. Sem captura (D7).
  - **D13 (Q20):** o botão "Recomeçar história" do cabeçalho e o diálogo de confirmação não têm frame Doop (pedido do usuário depois do desenho). O botão repete o estilo dos botões de sair e de anotações do cabeçalho e o diálogo usa o `AlertDialog` global; a captura de runtime registra o resultado sem comparação com frame, e o desenho no Doop fica para o fluxo `design` do PRD. Vale para todas as capturas que incluem o cabeçalho (VV-01–VV-06): o botão a mais é desvio aceito nelas, além dos listados em cada linha. O foco depois de confirmar cai no corpo da página (limite aceito em Q20), exceção a CA-29 só para este diálogo.
  - **D14 (Q22–Q24):** a sombra sob o título só com rolagem, o movimento de entrada dos blocos e as animações Lottie do ícone do rodapé de feedback não existem nos frames (estáticos, com a sombra sempre presente e o ícone fixo); o Doop não muda e o registro de revisão de design continua válido. Vale para todas as capturas da seção Visual (VV-01 a VV-07) e para o rodapé dos quatro tipos sem frame; a captura mostra o estado final da animação. Pendência do fluxo `design`.
- Qualquer outra diferença visual é defeito.
- UI preservada: `Mdx` global e seus renderers, `VerificationButton`, `useStoryAudioFiles`, páginas
  `/lesson/ending` e `/rewarding/star`.

### Matriz de auditoria estrutural

| Widget | Entry Point | View | Hook | Regra |
| --- | --- | --- | --- | --- |
| `LessonPage` | `Lesson/index.tsx`: `useRestContext` (`lessonService`, `storageService`), `useToastContext`, `useNavigationProvider`, `useCookieActions` → `useLessonPage` | `LessonPageView.tsx` | `useLessonPage.ts` | `ui-layer-rules.md`: hook sem contexts |
| `LessonHeader` | `LessonHeader/index.tsx`: store da lição, `useBreakpoint` | `LessonHeaderView.tsx` | `useLessonHeader.ts` | idem |
| `EnergyCounter` | alias de `EnergyCounterView` | `EnergyCounterView.tsx` | — (estrutural) | idem: alias |
| `RestartStoryButton` | alias de `RestartStoryButtonView`, que hospeda o `AlertDialog` global | `RestartStoryButtonView.tsx` | — (estrutural) | idem: alias |
| `StoryHistory` | `StoryHistory/index.tsx`: store da lição | `StoryHistoryView.tsx` | `useStoryHistory.ts` | idem |
| `StoryBlock` | `StoryBlock/index.tsx`: contexto de autenticação, store da lição e `useFileStorage` da imagem | `StoryBlockView.tsx` | `useStoryBlock.ts` | idem |
| `StudentAnswer` | alias de `StudentAnswerView` | `StudentAnswerView.tsx` | — (estrutural) | idem: alias |
| `StoryHighlight` | alias de `StoryHighlightView` | `StoryHighlightView.tsx` | — (estrutural) | idem: alias |
| `StoryQuestion` | `StoryQuestion/index.tsx`: store da lição | `StoryQuestionView.tsx` | `useStoryQuestion.ts` | idem |
| `StoryFooter` | `StoryFooter/index.tsx`: store da lição | `StoryFooterView.tsx` | `useStoryFooter.ts` | idem |
| `EnergyDepletedDialog` | `EnergyDepletedDialog/index.tsx`: contexto de áudio | `EnergyDepletedDialogView.tsx` | `useEnergyDepletedDialog.ts` | idem |
| `StoryHeading` | alias de `StoryHeadingView` | `StoryHeadingView.tsx` | — (estrutural) | idem: alias |
| `CurrentQuestion` | `CurrentQuestion/index.tsx`: liga `useStoryQuestion` à View de `StoryQuestion` | `StoryQuestionView.tsx` (a mesma de `StoryQuestion`) | `useStoryQuestion.ts` | idem; desvio aceito da Rule de View própria: o diretório existe só para a `key` zerar o estado das alternativas, e a View é a única da questão |
| `SelectionQuestion` | `SelectionQuestion/index.tsx`: store (resposta em andamento) | `SelectionQuestionView.tsx` | `useSelectionQuestion.ts` | idem |
| `Option` (seleção) | `Option/index.tsx` | `OptionView.tsx` | `useOption.ts` | idem |
| `CheckboxQuestion` | `CheckboxQuestion/index.tsx`: store | `CheckboxQuestionView.tsx` | `useCheckboxQuestion.ts` | idem |
| `Checkbox` | `Checkbox/index.tsx`: store | `CheckboxView.tsx` | `useCheckbox.ts` | idem |
| `DragAndDropListQuestion` | `DragAndDropListQuestion/index.tsx`: store | `DragAndDropListQuestionView.tsx` | `useDragAndDropListQuestion.ts` | idem |
| `Item` (lista) | `DragAndDropListQuestion/Item/index.tsx`: store | `ItemView.tsx` | `useItem.ts` | idem |
| `DragAndDropQuestion` | `DragAndDropQuestion/index.tsx`: store | `DragAndDropQuestionView.tsx` | `useDragAndDropQuestion.ts` | idem |
| `DropZoneSlot` | `DropZoneSlot/index.tsx`: store | `DropZoneSlotView.tsx` | `useDropZoneSlot.ts` | idem |
| `Item` (arrastar) | `DragAndDropQuestion/Item/index.tsx`: store | `ItemView.tsx` | `useItem.ts` | idem |
| `OpenQuestion` | `OpenQuestion/index.tsx`: store | `OpenQuestionView.tsx` | `useOpenQuestion.ts` | idem |
| `Input` | `OpenQuestion/Input/index.tsx`: store | `InputView.tsx` | `useInput.ts` | idem |

# Technical Contract

## Decisões técnicas

| ID | Decisão | Evidência | Alternativas | Razão e impacto |
| --- | --- | --- | --- | --- |
| DT-01 | Sequência montada no Core e repetida igual no Server e na Web, com identidade posicional | `Story`/`Quiz` atuais só existem na Web; o conteúdo não tem id estável por bloco | Sequência vinda pronta do Server; id por bloco | Uma única regra para as duas apps; mudar conteúdo invalida posições, tratado por recriação (CA-04) |
| DT-02 | Tentativa como entidade `StoryAttempt` numa tabela própria `story_attempts`, única por `(user_id, star_id)` | Precedente `challenge_code_executions` (FK para `users` e cascata) | Colunas em `users`; JSON em perfil | Isolamento por conta e estrela; cascata ao apagar usuário ou estrela |
| DT-03 | Concorrência otimista por coluna `version`; criação com `ON CONFLICT DO NOTHING` e releitura | Escritas de várias abas e duplo clique | Lock pessimista; última escrita vence | Energia nunca restaurada por escrita atrasada (CA-13); conflito vira `409` e a Web relê |
| DT-04 | Checagem da trilha só no `GET`, com `VerifyStarAccessController` reaproveitando `GetStarCompletionUseCase` | `AppendStarCompletionToBodyController` lê a estrela do corpo; o `GET` só tem a URL | Checar em todas as rotas | Comandos exigem tentativa existente, que só nasce pelo `GET` checado |
| DT-05 | A verificação da resposta continua no cliente; o Server só guarda a resposta aprovada e os erros | Modelo de confiança atual da recompensa (`PUT …/reward/star` recebe as contagens do cliente) | Verificar no Server | Fora do escopo da issue; as contagens da conclusão passam a vir do Server |
| DT-06 | Resposta guardada como `string`, `string[]` ou `number[]` (posições originais para `drag-and-drop-list`), limitada a 500 caracteres por texto e 50 itens | `UserAnswer.value` é `unknown`; `SortableList` usa `originalPosition` | Guardar o objeto serializado | Formato pequeno, validável e suficiente para o modo somente leitura |
| DT-07 | Métodos novos no port `LessonService`, implementados na Web e no Backoffice | Os dois serviços implementam o mesmo port | Port separado só na Web | Mantém um port por módulo; o Backoffice ganha chamadas REST simples |
| DT-08 | Estado da página numa store Zustand nova da lição (`sequence`, `attempt`, `userAnswer`) e escritas numa fila por aba em `useLessonPage` | `LessonStore` e `useZustandLessonStore` existentes | Contexto novo | Reaproveita a fachada da store; os widgets de questão leem a resposta em andamento da mesma forma de hoje |
| DT-09 | `StoryBlock` fica em `Lesson/StoryBlock/`, compartilhado por `StoryHistory`, `StoryHighlight` e `StoryQuestion` | `expected-file-tree.md`: componente com mais de um dono fica na fronteira comum | Dentro de `StoryHistory/` | Evita import cruzado de pasta interna |
| DT-10 | Migration gerada pelo Drizzle Kit (`db:generate -- --name create_story_attempts`); sem backfill, sem grants e sem RLS | Acesso do Server desde `0002_server_owned_access`; `database-rules.md` | SQL manual | Tabela nova e vazia; o acesso é só do Server |
| DT-11 | Conflito documental registrado sem correção: `architecture.md` ainda descreve acesso a dados por PostgREST, enquanto o código usa Drizzle | Leitura de `architecture.md` e do código | Corrigir aqui | Fora do escopo; seguir o código e `database-rules.md` |

## Conceitos novos

### Sequência da história (`StorySequence`, Core lesson)

- **O que é:** lista ordenada e imutável de `StorySequenceItem`, cada um com `position` (inteiro a
  partir de 0), um `TextBlock` ou uma `Question` e `isHighlighted`.
- **Entradas:** `createFromContent(textBlocks: TextBlock[], questions: Question[])` coloca os textos
  e depois as questões, na ordem recebida, sem destaque. `create(items)` recebe a lista pronta
  (usada em testes e por conteúdos futuros).
- **Saídas:** `getItem(position: Integer): StorySequenceItem`, `isQuestionAt(position: Integer):
  Logical`, `blocksCount: Integer`, `questionsCount: Integer`, `items: StorySequenceItem[]`.
- **Fonte de verdade:** o conteúdo atual da estrela (`TextBlocksRepository.findAllByStar` e
  `QuestionsRepository.findAllByStar` no Server; `FetchLessonStoryAndQuestionsAction` na Web). As
  duas apps montam a mesma sequência.
- **Exemplo:** 3 textos e 2 questões → posições 0, 1, 2 (textos), 3, 4 (questões).

### Tentativa da história (`StoryAttempt`, Core lesson)

- **O que é:** o percurso de uma conta numa estrela. Guarda `continuationPosition` (o bloco atual;
  igual a `blocksCount` quando todos foram passados), `livesCount` (0 a 10, mostrado como
  "Energia"), `approvedAnswers` (`{ questionPosition, answer }`), `incorrectQuestionPositions` (sem
  repetição) e `version`.
- **Ciclo de vida:** nasce no primeiro `GET` (`createNew`, energia 10); muda por avanço, erro e
  aprovação; é removida por reinício (`DELETE`) ou conclusão (`POST …/completion`); é recriada quando
  `isBeyond(sequence)` é verdadeiro.
- **Regra de posição alcançável:** um avanço para `t` é aceito quando `t` está entre a continuação
  atual e `blocksCount` e todos os blocos de `continuação` até `t − 1` são textos. `t` menor ou igual à
  continuação não muda nada (idempotente). O resto é `StoryAttemptPositionConflictError`.
- **Erro:** só na questão atual (`questionPosition` igual à continuação e questão nessa posição);
  exige energia maior que 0 (senão `StoryAttemptEnergyDepletedError`); tira 1 de energia e inclui a
  posição em `incorrectQuestionPositions`.
- **Aprovação:** na questão atual, com energia maior que 0; guarda a resposta e move a continuação
  para `questionPosition + 1`. Repetir uma aprovação já guardada não muda nada.
- **Conclusão:** só com continuação igual a `blocksCount` (senão `StoryAttemptNotFinishedError`);
  devolve `questionsCount` da sequência e `incorrectQuestionsCount`.
- **`isBeyond(sequence)`:** verdadeiro quando a continuação passa de `blocksCount` ou quando alguma
  posição aprovada ou com erro não é questão na sequência atual.
- **Autorização:** a conta vem da sessão (`http.getAccountId()`) e o repositório confere a conta verificada de `DatabaseAccess`; a linha é buscada por
  `(user_id, star_id)`; outra conta nunca a alcança.

### Escritas da tentativa na Web (`useLessonPage`)

- Cada ação do aluno muda primeiro a cópia local (`attempt` na store) e depois entra numa fila de
  promessas da aba, enviada em ordem. A resposta do Server substitui a cópia local (a energia do
  Server prevalece).
- `409`: a fila é esvaziada, a página chama `fetchStoryAttempt`, troca `attempt` e limpa
  `userAnswer`; energia 0 abre o diálogo.
- Outro erro: toast "Não foi possível salvar seu progresso." e a história segue.
- Conclusão: espera a fila, chama `completeStoryAttempt`, grava o cookie e navega; falha → toast,
  continua no último bloco e o botão volta a ficar ativo.
- Recarregar no meio de uma escrita pode perder um passo; o `GET` seguinte devolve o último estado
  salvo.

### Store da lição (`LessonStore`)

- Estado: `sequence: StorySequence | null`, `attempt: StoryAttempt | null`, `userAnswer: UserAnswer`.
- Fatias: `getSequenceSlice()` (`sequence`, `setSequence`), `getAttemptSlice()` (`attempt`,
  `setAttempt`), `getUserAnswerSlice()` (`userAnswer`, `setUserAnswer`); `resetStore()` e
  `lessonStore.getState()` continuam.
- Dono: `useLessonPage` preenche e atualiza `sequence` e `attempt`; os widgets de questão escrevem
  `userAnswer` da questão atual; `StoryFooter` e `LessonHeader` só leem.

## Expected file tree

```text
packages/core/
└── src/lesson/
    ├── domain/
    │   ├── entities/
    │   │   ├── StoryAttempt.ts                                            [N]
    │   │   ├── index.ts                                                   [M]
    │   │   ├── dtos/
    │   │   │   ├── StoryAttemptDto.ts                                     [N]
    │   │   │   └── index.ts                                               [M]
    │   │   ├── fakers/
    │   │   │   ├── StoryAttemptsFaker.ts                                  [N]
    │   │   │   └── index.ts                                               [M]
    │   │   └── tests/
    │   │       └── StoryAttempt.test.ts                                   [N]
    │   ├── errors/
    │   │   ├── StoryAttemptNotFoundError.ts                               [N]
    │   │   ├── StoryAttemptEnergyDepletedError.ts                         [N]
    │   │   ├── StoryAttemptPositionConflictError.ts                       [N]
    │   │   ├── StoryAttemptNotFinishedError.ts                            [N]
    │   │   ├── StoryAttemptVersionConflictError.ts                        [N]
    │   │   └── index.ts                                                   [M]
    │   ├── structures/
    │   │   ├── StorySequence.ts                                           [N]
    │   │   ├── StorySequenceItem.ts                                       [N]
    │   │   ├── Quiz.ts                                                    [D]
    │   │   ├── Story.ts                                                   [D]
    │   │   ├── LessonProgress.ts                                          [D]
    │   │   ├── index.ts                                                   [M]
    │   │   └── tests/
    │   │       ├── StorySequence.test.ts                                  [N]
    │   │       ├── Quiz.test.ts                                           [D]
    │   │       └── LessonProgress.test.ts                                 [D]
    │   └── types/
    │       ├── LessonStage.ts                                             [D]
    │       └── index.ts                                                   [M]
    ├── interfaces/
    │   ├── StoryAttemptsRepository.ts                                     [N]
    │   ├── LessonService.ts                                               [M]
    │   └── index.ts                                                       [M]
    └── use-cases/
        ├── GetStoryAttemptUseCase.ts                                      [N]
        ├── AdvanceStoryAttemptUseCase.ts                                  [N]
        ├── RegisterStoryAttemptIncorrectAnswerUseCase.ts                  [N]
        ├── RegisterStoryAttemptApprovedAnswerUseCase.ts                   [N]
        ├── RestartStoryAttemptUseCase.ts                                  [N]
        ├── CompleteStoryAttemptUseCase.ts                                 [N]
        ├── index.ts                                                       [M]
        └── tests/
            ├── GetStoryAttemptUseCase.test.ts                             [N]
            ├── AdvanceStoryAttemptUseCase.test.ts                         [N]
            ├── RegisterStoryAttemptIncorrectAnswerUseCase.test.ts         [N]
            ├── RegisterStoryAttemptApprovedAnswerUseCase.test.ts          [N]
            ├── RestartStoryAttemptUseCase.test.ts                         [N]
            └── CompleteStoryAttemptUseCase.test.ts                        [N]
packages/validation/
└── src/modules/lesson/schemas/
    ├── storyAttemptContinuationSchema.ts                                  [N]
    ├── storyAttemptQuestionPositionSchema.ts                              [N]
    ├── storyAttemptApprovedAnswerSchema.ts                                [N]
    └── index.ts                                                           [M]
apps/server/
├── rest-client/lesson/story-attempts.rest                                 [N]
└── src/
    ├── app/hono/
    │   ├── middlewares/SpaceMiddleware.ts                                 [M]
    │   └── routers/lesson/
    │       ├── LessonRouter.ts                                            [M]
    │       └── StoryAttemptsRouter.ts                                     [N]
    ├── rest/controllers/
    │   ├── lesson/
    │   │   ├── FetchStoryAttemptController.ts                             [N]
    │   │   ├── AdvanceStoryAttemptController.ts                           [N]
    │   │   ├── RegisterStoryAttemptIncorrectAnswerController.ts           [N]
    │   │   ├── RegisterStoryAttemptApprovedAnswerController.ts            [N]
    │   │   ├── RestartStoryAttemptController.ts                           [N]
    │   │   ├── CompleteStoryAttemptController.ts                          [N]
    │   │   ├── index.ts                                                   [M]
    │   │   └── tests/
    │   │       ├── FetchStoryAttemptController.test.ts                    [N]
    │   │       ├── AdvanceStoryAttemptController.test.ts                  [N]
    │   │       ├── RegisterStoryAttemptIncorrectAnswerController.test.ts  [N]
    │   │       ├── RegisterStoryAttemptApprovedAnswerController.test.ts   [N]
    │   │       ├── RestartStoryAttemptController.test.ts                  [N]
    │   │       └── CompleteStoryAttemptController.test.ts                 [N]
    │   └── space/stars/
    │       ├── VerifyStarAccessController.ts                              [N]
    │       ├── index.ts                                                   [M]
    │       └── tests/VerifyStarAccessController.test.ts                   [N]
    ├── database/drizzle/
    │   ├── models/lesson/
    │   │   ├── story-attempt-model.ts                                     [N]
    │   │   └── index.ts                                                   [M]
    │   ├── types/entities/
    │   │   ├── index.ts                                                   [M]
    │   │   └── lesson/
    │   │       ├── DrizzleStoryAttempt.ts                                 [N]
    │   │       └── index.ts                                               [N]
    │   ├── mappers/lesson/
    │   │   ├── DrizzleStoryAttemptMapper.ts                               [N]
    │   │   └── index.ts                                                   [M]
    │   ├── repositories/lesson/
    │   │   ├── DrizzleStoryAttemptsRepository.ts                          [N]
    │   │   └── index.ts                                                   [M]
    │   └── migrations/
    │       ├── 0012_create_story_attempts.sql                             [G]
    │       └── meta/
    │           ├── 0012_snapshot.json                                     [G]
    │           └── _journal.json                                          [G]
    └── tests/
        ├── fixtures/LessonFixture.ts                                      [N]
        └── hono/routes/lesson/story-attempts/
            ├── FetchStoryAttemptRoute.test.ts                             [N]
            ├── AdvanceStoryAttemptRoute.test.ts                           [N]
            ├── RegisterStoryAttemptIncorrectAnswerRoute.test.ts           [N]
            ├── RegisterStoryAttemptApprovedAnswerRoute.test.ts            [N]
            ├── RestartStoryAttemptRoute.test.ts                           [N]
            └── CompleteStoryAttemptRoute.test.ts                          [N]
apps/backoffice/
└── src/rest/services/LessonService.ts                                     [M]
apps/web/
├── tailwind.config.js                                                     [M]
├── tests/lesson/pages/lesson.page.test.ts                                 [M]
├── public/lotties/
│   ├── feedback-success.json                                              [N]
│   └── feedback-danger.json                                               [N]
└── src/
    ├── app/lesson/[starSlug]/
    │   ├── page.tsx                                                       [M]
    │   └── tests/page.test.tsx                                            [N]
    ├── rest/services/LessonService.ts                                     [M]
    ├── rpc/actions/
    │   ├── lesson/
    │   │   ├── FetchLessonStoryAndQuestionsAction.ts                      [M]
    │   │   └── tests/FetchLessonStoryAndQuestionsAction.test.ts           [M]
    │   └── space/
    │       ├── AccessStarPageAction.ts                                    [M]
    │       └── tests/AccessStarPageAction.test.ts                         [M]
    └── ui/
        ├── global/
        │   ├── styles/global.css                                          [M]
        │   └── widgets/components/Animation/
        │       ├── types/AnimationName.ts                                 [M]
        │       └── LottieAnimation/lotties.ts                             [M]
        └── lesson/
            ├── stores/
            │   ├── LessonStore/
            │   │   ├── index.ts                                           [M]
            │   │   ├── getCurrentStoryItem.ts                             [N]
            │   │   ├── constants/initial-lesson-state.ts                  [M]
            │   │   └── types/
            │   │       ├── LessonState.ts                                 [M]
            │   │       └── LessonActions.ts                               [M]
            │   └── zustand/useZustandLessonStore.ts                       [M]
            └── widgets/pages/Lesson/
                ├── index.tsx                                              [M]
                ├── LessonPageView.tsx                                     [M]
                ├── useLessonPage.ts                                       [M]
                ├── useStoryAudioFiles.ts                                  (unchanged)
                ├── tests/
                │   ├── useLessonPage.test.ts                              [N]
                │   └── LessonPageView.test.tsx                            [N]
                ├── LessonHeader/
                │   ├── index.tsx                                          [M]
                │   ├── LessonHeaderView.tsx                               [N]
                │   ├── useLessonHeader.ts                                 [M]
                │   ├── EnergyCounter/
                │   │   ├── index.tsx                                      [N]
                │   │   ├── EnergyCounterView.tsx                          [N]
                │   │   └── tests/EnergyCounterView.test.tsx               [N]
                │   ├── RestartStoryButton/
                │   │   ├── index.tsx                                      [N]
                │   │   ├── RestartStoryButtonView.tsx                     [N]
                │   │   └── tests/RestartStoryButtonView.test.tsx          [N]
                │   └── tests/
                │       ├── useLessonHeader.test.ts                        [N]
                │       └── LessonHeaderView.test.tsx                      [N]
                ├── StoryBlock/
                │   ├── index.tsx                                          [N]
                │   ├── StoryBlockView.tsx                                 [N]
                │   ├── useStoryBlock.ts                                   [N]
                │   └── tests/
                │       ├── useStoryBlock.test.ts                          [N]
                │       └── StoryBlockView.test.tsx                        [N]
                ├── StoryHistory/
                │   ├── index.tsx                                          [N]
                │   ├── StoryHistoryView.tsx                               [N]
                │   ├── useStoryHistory.ts                                 [N]
                │   ├── tests/
                │   │   ├── useStoryHistory.test.ts                        [N]
                │   │   └── StoryHistoryView.test.tsx                      [N]
                │   └── StudentAnswer/
                │       ├── index.tsx                                      [N]
                │       ├── StudentAnswerView.tsx                          [N]
                │       └── tests/StudentAnswerView.test.tsx               [N]
                ├── StoryHighlight/
                │   ├── index.tsx                                          [N]
                │   ├── StoryHighlightView.tsx                             [N]
                │   └── tests/StoryHighlightView.test.tsx                  [N]
                ├── StoryQuestion/
                │   ├── index.tsx                                          [N]
                │   ├── StoryQuestionView.tsx                              [N]
                │   ├── useStoryQuestion.ts                                [N]
                │   └── tests/
                │       ├── useStoryQuestion.test.ts                       [N]
                │       └── StoryQuestionView.test.tsx                     [N]
                ├── StoryFooter/
                │   ├── index.tsx                                          [N]
                │   ├── StoryFooterView.tsx                                [N]
                │   ├── useStoryFooter.ts                                  [N]
                │   └── tests/
                │       ├── useStoryFooter.test.ts                         [N]
                │       └── StoryFooterView.test.tsx                       [N]
                ├── EnergyDepletedDialog/
                │   ├── index.tsx                                          [N]
                │   ├── EnergyDepletedDialogView.tsx                       [N]
                │   └── tests/EnergyDepletedDialogView.test.tsx            [N]
                ├── QuizStage/
                │   ├── index.tsx                                          [D]
                │   ├── useQuizStage.ts                                    [D]
                │   ├── AnimatedQuestionContainer/index.tsx                [D]
                │   ├── QuestionStem/index.tsx                             [D]
                │   ├── SelectionQuestion/
                │   │   ├── index.tsx                                      [M]
                │   │   ├── SelectionQuestionView.tsx                      [N]
                │   │   ├── useSelectionQuestion.ts                        [M]
                │   │   ├── tests/
                │   │   │   ├── useSelectionQuestion.test.ts               [N]
                │   │   │   └── SelectionQuestionView.test.tsx             [N]
                │   │   └── Option/
                │   │       ├── index.tsx                                  [M]
                │   │       ├── OptionView.tsx                             [N]
                │   │       ├── useOption.ts                               [M]
                │   │       ├── AnimatedLabel/index.tsx                    [D]
                │   │       ├── LabelColor.ts                              [D]
                │   │       └── tests/
                │   │           ├── useOption.test.ts                      [N]
                │   │           └── OptionView.test.tsx                    [N]
                │   ├── CheckboxQuestion/
                │   │   ├── index.tsx                                      [M]
                │   │   ├── CheckboxQuestionView.tsx                       [N]
                │   │   ├── useCheckboxQuestion.ts                         [M]
                │   │   ├── tests/
                │   │   │   ├── useCheckboxQuestion.test.ts                [N]
                │   │   │   └── CheckboxQuestionView.test.tsx              [N]
                │   │   └── Checkbox/
                │   │       ├── index.tsx                                  [M]
                │   │       ├── CheckboxView.tsx                           [N]
                │   │       ├── useCheckbox.ts                             [M]
                │   │       └── tests/
                │   │           ├── useCheckbox.test.ts                    [N]
                │   │           └── CheckboxView.test.tsx                  [N]
                │   ├── DragAndDropListQuestion/
                │   │   ├── index.tsx                                      [M]
                │   │   ├── DragAndDropListQuestionView.tsx                [N]
                │   │   ├── useDragAndDropListQuestion.ts                  [M]
                │   │   ├── tests/
                │   │   │   ├── useDragAndDropListQuestion.test.ts         [N]
                │   │   │   └── DragAndDropListQuestionView.test.tsx       [N]
                │   │   └── Item/
                │   │       ├── index.tsx                                  [M]
                │   │       ├── ItemView.tsx                               [N]
                │   │       ├── useItem.ts                                 [M]
                │   │       └── tests/
                │   │           ├── useItem.test.ts                        [N]
                │   │           └── ItemView.test.tsx                      [N]
                │   ├── DragAndDropQuestion/
                │   │   ├── index.tsx                                      [M]
                │   │   ├── DragAndDropQuestionView.tsx                    [N]
                │   │   ├── useDragAndDropQuestion.ts                      [M]
                │   │   ├── tests/
                │   │   │   ├── useDragAndDropQuestion.test.ts             [N]
                │   │   │   └── DragAndDropQuestionView.test.tsx           [N]
                │   │   ├── DropZoneSlot/
                │   │   │   ├── index.tsx                                  [M]
                │   │   │   ├── DropZoneSlotView.tsx                       [N]
                │   │   │   ├── useDropZoneSlot.ts                         [M]
                │   │   │   └── tests/
                │   │   │       ├── useDropZoneSlot.test.ts                [N]
                │   │   │       └── DropZoneSlotView.test.tsx              [N]
                │   │   └── Item/
                │   │       ├── index.tsx                                  [M]
                │   │       ├── ItemView.tsx                               [N]
                │   │       ├── useItem.ts                                 [M]
                │   │       └── tests/
                │   │           ├── useItem.test.ts                        [N]
                │   │           └── ItemView.test.tsx                      [N]
                │   └── OpenQuestion/
                │       ├── index.tsx                                      [M]
                │       ├── OpenQuestionView.tsx                           [N]
                │       ├── useOpenQuestion.ts                             [M]
                │       ├── tests/
                │       │   ├── useOpenQuestion.test.ts                    [N]
                │       │   └── OpenQuestionView.test.tsx                  [N]
                │       └── Input/
                │           ├── index.tsx                                  [M]
                │           ├── InputView.tsx                              [N]
                │           ├── useInput.ts                                [M]
                │           └── tests/
                │               ├── useInput.test.ts                       [N]
                │               └── InputView.test.tsx                     [N]
                └── StoryStage/
                    ├── index.tsx                                          [D]
                    ├── StoryStageView.tsx                                 [D]
                    ├── useStoryStage.ts                                   [D]
                    ├── StoryChunk/
                    │   ├── index.tsx                                      [D]
                    │   ├── StoryChunkView.tsx                             [D]
                    │   └── useStoryChunk.ts                               [D]
                    ├── TextBlockMdx/
                    │   ├── index.tsx                                      [D]
                    │   ├── TextBlockMdxView.tsx                           [D]
                    │   └── useTextBlockMdx.ts                             [D]
                    └── Title/
                        ├── index.tsx                                      [D]
                        └── TitleView.tsx                                  [D]
scripts/
└── web-quality.config.json                                                [M]
documentation/
└── design.md                                                              [M]
```

## Mapa canônico de paths afetados

### packages/core — lesson (domínio)

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `packages/core/src/lesson/domain/structures/StorySequence.ts` | Create | `StorySequence` (structure) | `create(items: StorySequenceItem[])`, `createFromContent(textBlocks: TextBlock[], questions: Question[])`, `getItem(position: Integer): StorySequenceItem`, `isQuestionAt(position: Integer): Logical`, `blocksCount: Integer`, `questionsCount: Integer`, `items`; posições contínuas a partir de 0; posição fora da faixa → `ValidationError` | AV-01 |
| `packages/core/src/lesson/domain/structures/StorySequenceItem.ts` | Create | `StorySequenceItem` (structure) | `create({ position: Integer, content: TextBlock \| Question, isHighlighted?: boolean })`; `isQuestion: Logical`, `textBlock`, `question`, `isHighlighted: Logical` | AV-01 |
| `packages/core/src/lesson/domain/structures/index.ts` | Modify | barrel | Exporta as duas structures novas; remove `Quiz`, `Story` e `LessonProgress` | — |
| `packages/core/src/lesson/domain/structures/Quiz.ts` | Remove | — | Substituída por `StorySequence` e `StoryAttempt` | AV-10 |
| `packages/core/src/lesson/domain/structures/Story.ts` | Remove | — | idem | AV-10 |
| `packages/core/src/lesson/domain/structures/LessonProgress.ts` | Remove | — | idem | AV-10 |
| `packages/core/src/lesson/domain/structures/tests/StorySequence.test.ts` | Create | teste | CA-01, CA-02 | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/Quiz.test.ts` | Remove | — | Teste da structure removida | — |
| `packages/core/src/lesson/domain/structures/tests/LessonProgress.test.ts` | Remove | — | idem | — |
| `packages/core/src/lesson/domain/types/LessonStage.ts` | Remove | — | Etapas deixam de existir | AV-10 |
| `packages/core/src/lesson/domain/types/index.ts` | Modify | barrel | Deixa de exportar `LessonStage` | — |
| `packages/core/src/lesson/domain/entities/StoryAttempt.ts` | Create | `StoryAttempt` (entity) | `create(dto)`, `createNew(userId: Id, starId: Id)`, `advance(position: Integer, sequence: StorySequence): void`, `registerIncorrectAnswer(questionPosition: Integer, sequence): void`, `registerApprovedAnswer(questionPosition: Integer, answer: UserAnswer, sequence): void`, `complete(sequence): { questionsCount: Integer; incorrectAnswersCount: Integer }`, `isBeyond(sequence): Logical`, `getApprovedAnswer(questionPosition: Integer): UserAnswer \| null`, `static serializeAnswer(answer: UserAnswer): StoryAttemptAnswerValue` (`SortableList` → `originalPosition[]`; texto e listas como estão; usado por `registerApprovedAnswer` e pelos dois serviços REST), `getPassedBlocksCount(sequence): Integer`, `hasEnergy: Logical`, `livesCount: Integer`, `continuationPosition: Integer`, `incorrectQuestionsCount: Integer`, `version: Integer`, `dto`; regras de "Tentativa da história" | AV-02 |
| `packages/core/src/lesson/domain/entities/index.ts` | Modify | barrel | Exporta `StoryAttempt` | — |
| `packages/core/src/lesson/domain/entities/dtos/StoryAttemptDto.ts` | Create | `StoryAttemptDto`, `StoryAttemptAnswerValue`, `StoryAttemptCompletionDto` | `StoryAttemptDto = { id?: string; userId: string; starId: string; continuationPosition: number; livesCount: number; approvedAnswers: { questionPosition: number; answer: StoryAttemptAnswerValue }[]; incorrectQuestionPositions: number[]; version: number }`; `StoryAttemptAnswerValue = string \| string[] \| number[]`; `StoryAttemptCompletionDto = { questionsCount: number; incorrectAnswersCount: number }` | AV-02 |
| `packages/core/src/lesson/domain/entities/dtos/index.ts` | Modify | barrel | Exporta os tipos novos | — |
| `packages/core/src/lesson/domain/entities/fakers/StoryAttemptsFaker.ts` | Create | `StoryAttemptsFaker` | `fake(dto?: Partial<StoryAttemptDto>)`, `fakeDto(dto?)`, `fakeMany(count?, dto?)`; padrão energia 10 e listas vazias | AV-02, AV-03, AV-06, AV-08, AV-09 |
| `packages/core/src/lesson/domain/entities/fakers/index.ts` | Modify | barrel | Exporta `StoryAttemptsFaker` | — |
| `packages/core/src/lesson/domain/entities/tests/StoryAttempt.test.ts` | Create | teste | Regras de posição, energia, aprovação, conclusão, `isBeyond`, progresso, idempotência | AV-02 |
| `packages/core/src/lesson/domain/errors/StoryAttemptNotFoundError.ts` | Create | `StoryAttemptNotFoundError extends NotFoundError` | Tentativa da conta na estrela não existe → `404` | AV-03, AV-06 |
| `packages/core/src/lesson/domain/errors/StoryAttemptEnergyDepletedError.ts` | Create | `StoryAttemptEnergyDepletedError extends ConflictError` | Erro ou aprovação com energia 0 → `409` | AV-02, AV-06 |
| `packages/core/src/lesson/domain/errors/StoryAttemptPositionConflictError.ts` | Create | `StoryAttemptPositionConflictError extends ConflictError` | Posição não alcançável ou questão que não é a atual → `409` | AV-02, AV-06 |
| `packages/core/src/lesson/domain/errors/StoryAttemptVersionConflictError.ts` | Create | `StoryAttemptVersionConflictError extends ConflictError` | A tentativa mudou por outra escrita entre a leitura e a gravação (`version` diferente) → `409` | AV-03, AV-06 |
| `packages/core/src/lesson/domain/errors/StoryAttemptNotFinishedError.ts` | Create | `StoryAttemptNotFinishedError extends ConflictError` | Conclusão antes do último bloco → `409` | AV-02, AV-06 |
| `packages/core/src/lesson/domain/errors/index.ts` | Modify | barrel | Exporta os cinco erros | — |

### packages/core — lesson (portas e casos de uso)

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/interfaces/StoryAttemptsRepository.ts` | Create | `StoryAttemptsRepository` | `findByUserAndStar(userId: Id, starId: Id): Promise<StoryAttempt \| null>`; `add(attempt: StoryAttempt): Promise<void>` (não falha se já existe outra para a mesma conta e estrela); `replace(attempt: StoryAttempt): Promise<void>` (grava só se `version` não mudou e a incrementa; senão `StoryAttemptVersionConflictError`); `remove(attempt: StoryAttempt): Promise<void>`. Os quatro métodos só alcançam tentativas da conta verificada da sessão; outra conta → `AuthError` | — | AV-03, AV-06 |
| `packages/core/src/lesson/interfaces/LessonService.ts` | Modify | `LessonService` | Novos: `fetchStoryAttempt(starId: Id): Promise<RestResponse<StoryAttemptDto>>`; `advanceStoryAttempt(starId: Id, position: Integer): Promise<RestResponse<StoryAttemptDto>>`; `registerStoryAttemptIncorrectAnswer(starId: Id, questionPosition: Integer): Promise<RestResponse<StoryAttemptDto>>`; `registerStoryAttemptApprovedAnswer(starId: Id, questionPosition: Integer, answer: UserAnswer): Promise<RestResponse<StoryAttemptDto>>`; `restartStoryAttempt(starId: Id): Promise<RestResponse>`; `completeStoryAttempt(starId: Id): Promise<RestResponse<StoryAttemptCompletionDto>>` | — | AV-07, AV-10 |
| `packages/core/src/lesson/interfaces/index.ts` | Modify | barrel | Exporta `StoryAttemptsRepository` | — | — |
| `packages/core/src/lesson/use-cases/GetStoryAttemptUseCase.ts` | Create | `GetStoryAttemptUseCase` | `execute({ userId: string; starId: string }): Promise<StoryAttemptDto>`; monta a sequência; sem tentativa → `createNew`, `add` e relê; `isBeyond` → `remove`, `add` nova e relê | `StoryAttemptsRepository`, `TextBlocksRepository`, `QuestionsRepository` | AV-03, AV-04 |
| `packages/core/src/lesson/use-cases/AdvanceStoryAttemptUseCase.ts` | Create | `AdvanceStoryAttemptUseCase` | `execute({ userId; starId; position: number }): Promise<StoryAttemptDto>`; sem tentativa → `StoryAttemptNotFoundError`; `advance` e `replace` só quando muda | idem | AV-03, AV-04 |
| `packages/core/src/lesson/use-cases/RegisterStoryAttemptIncorrectAnswerUseCase.ts` | Create | `RegisterStoryAttemptIncorrectAnswerUseCase` | `execute({ userId; starId; questionPosition: number }): Promise<StoryAttemptDto>`; `registerIncorrectAnswer` e `replace` | idem | AV-03, AV-04 |
| `packages/core/src/lesson/use-cases/RegisterStoryAttemptApprovedAnswerUseCase.ts` | Create | `RegisterStoryAttemptApprovedAnswerUseCase` | `execute({ userId; starId; questionPosition: number; answer: StoryAttemptAnswerValue }): Promise<StoryAttemptDto>`; `registerApprovedAnswer(UserAnswer.create(answer))` e `replace` só quando muda | idem | AV-03, AV-04 |
| `packages/core/src/lesson/use-cases/RestartStoryAttemptUseCase.ts` | Create | `RestartStoryAttemptUseCase` | `execute({ userId; starId }): Promise<void>`; sem tentativa → `StoryAttemptNotFoundError`; `remove` | `StoryAttemptsRepository` | AV-03, AV-04 |
| `packages/core/src/lesson/use-cases/CompleteStoryAttemptUseCase.ts` | Create | `CompleteStoryAttemptUseCase` | `execute({ userId; starId }): Promise<StoryAttemptCompletionDto>`; `complete(sequence)` e `remove` | `StoryAttemptsRepository`, `TextBlocksRepository`, `QuestionsRepository` | AV-03, AV-04 |
| `packages/core/src/lesson/use-cases/index.ts` | Modify | barrel | Exporta os seis casos de uso | — | — |
| `packages/core/src/lesson/use-cases/tests/GetStoryAttemptUseCase.test.ts` | Create | teste | CA-03, CA-04 com repositórios mockados | — | AV-03 |
| `packages/core/src/lesson/use-cases/tests/AdvanceStoryAttemptUseCase.test.ts` | Create | teste | CA-07; `404` sem tentativa; sem `replace` quando não muda | — | AV-03 |
| `packages/core/src/lesson/use-cases/tests/RegisterStoryAttemptIncorrectAnswerUseCase.test.ts` | Create | teste | CA-08, CA-09; conflito de `version` repassado | — | AV-03 |
| `packages/core/src/lesson/use-cases/tests/RegisterStoryAttemptApprovedAnswerUseCase.test.ts` | Create | teste | CA-09, CA-10 | — | AV-03 |
| `packages/core/src/lesson/use-cases/tests/RestartStoryAttemptUseCase.test.ts` | Create | teste | CA-14; `404` sem tentativa | — | AV-03 |
| `packages/core/src/lesson/use-cases/tests/CompleteStoryAttemptUseCase.test.ts` | Create | teste | CA-12 | — | AV-03 |

### packages/validation — lesson

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `packages/validation/src/modules/lesson/schemas/storyAttemptContinuationSchema.ts` | Create | `storyAttemptContinuationSchema` | `{ position: int ≥ 1 }` | AV-06 |
| `packages/validation/src/modules/lesson/schemas/storyAttemptQuestionPositionSchema.ts` | Create | `storyAttemptQuestionPositionSchema` | `{ questionPosition: int ≥ 0 }` | AV-06 |
| `packages/validation/src/modules/lesson/schemas/storyAttemptApprovedAnswerSchema.ts` | Create | `storyAttemptApprovedAnswerSchema` | `{ questionPosition: int ≥ 0; answer: string (≤ 500) \| string[] (≤ 50 itens de ≤ 500) \| int ≥ 0 [] (≤ 50) }` | AV-06 |
| `packages/validation/src/modules/lesson/schemas/index.ts` | Modify | barrel | Exporta os três schemas | — |

### apps/server — database

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/server/src/database/drizzle/models/lesson/story-attempt-model.ts` | Create | `storyAttemptModel` (`story_attempts`) | `id uuid` padrão `gen_random_uuid()` (`story_attempts_pkey`); `user_id text` → `users.id` em cascata (`story_attempts_user_id_fkey`); `star_id uuid` → `stars.id` em cascata (`story_attempts_star_id_fkey`); `continuation_position integer` padrão 0 com check ≥ 0; `lives_count integer` padrão 10 com check 0–10; `approved_answers jsonb` e `incorrect_question_positions jsonb` padrão `'[]'`; `version integer` padrão 0; `created_at`/`updated_at timestamptz` padrão `now()`; único `(user_id, star_id)` (`story_attempts_user_id_star_id_key`) | AV-06 |
| `apps/server/src/database/drizzle/models/lesson/index.ts` | Modify | barrel | Exporta `storyAttemptModel` (o `schema.ts` agrega pelos barrels) | — |
| `apps/server/src/database/drizzle/types/entities/lesson/DrizzleStoryAttempt.ts` | Create | `DrizzleStoryAttempt`, `DrizzleInsertStoryAttempt` | `$inferSelect` e `$inferInsert` do model | — |
| `apps/server/src/database/drizzle/types/entities/lesson/index.ts` | Create | barrel | Exporta os dois tipos | — |
| `apps/server/src/database/drizzle/types/entities/index.ts` | Modify | barrel | `export type * from './lesson'` | — |
| `apps/server/src/database/drizzle/mappers/lesson/DrizzleStoryAttemptMapper.ts` | Create | `DrizzleStoryAttemptMapper` | `toEntity(row: DrizzleStoryAttempt): StoryAttempt`; `toDrizzle(attempt: StoryAttempt): DrizzleInsertStoryAttempt` | AV-06 |
| `apps/server/src/database/drizzle/mappers/lesson/index.ts` | Modify | barrel | Exporta o mapper | — |
| `apps/server/src/database/drizzle/repositories/lesson/DrizzleStoryAttemptsRepository.ts` | Create | `DrizzleStoryAttemptsRepository implements StoryAttemptsRepository` | Construído com `(http.getDatabase(), http.getDatabaseAccess())`. Ownership como em `DrizzleNotesRepository` e `DrizzleChallengeCodeExecutionsRepository`: os quatro métodos conferem `userId` (ou `attempt.userId`) contra a conta verificada de `DatabaseAccess` (acesso público ou conta diferente → `AuthError`), e as consultas filtram por `user_id` dessa conta. `add` = `INSERT … ON CONFLICT (user_id, star_id) DO NOTHING`; `replace` = `UPDATE … SET …, version = version + 1, updated_at = now() WHERE id = $1 AND user_id = $conta AND version = $2`, zero linhas → `StoryAttemptVersionConflictError`; `remove` = `DELETE … WHERE id = $1 AND user_id = $conta` | AV-06 |
| `apps/server/src/database/drizzle/repositories/lesson/index.ts` | Modify | barrel | Exporta o repositório | — |
| `apps/server/src/database/drizzle/migrations/0012_create_story_attempts.sql` | Generate | migration | Fonte: `storyAttemptModel`. Comando: `pnpm --filter @stardust/server run db:generate -- --name create_story_attempts`. Saída: `CREATE TABLE story_attempts` com PK, FKs, checks e único acima; sem backfill, grants nem RLS | AV-06 |
| `apps/server/src/database/drizzle/migrations/meta/0012_snapshot.json` | Generate | snapshot | Mesmo comando | — |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | journal | Mesmo comando | — |

### apps/server — borda HTTP

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/server/src/app/hono/routers/lesson/StoryAttemptsRouter.ts` | Create | `StoryAttemptsRouter` (`basePath('/attempts')`) | `GET /star/:starId` (`verifyAuthentication`, `validate('param', { starId: idSchema })`, `appendUserTrailFactsToBody`, `verifyStarAccess`) → `200`; `PATCH /star/:starId/continuation` (`storyAttemptContinuationSchema`) → `200`; `POST /star/:starId/incorrect-answers` (`storyAttemptQuestionPositionSchema`) → `200`; `POST /star/:starId/approved-answers` (`storyAttemptApprovedAnswerSchema`) → `200`; `DELETE /star/:starId` → `204`; `POST /star/:starId/completion` → `200`. Todas autenticadas e com o `param` validado | AV-06 |
| `apps/server/src/app/hono/routers/lesson/LessonRouter.ts` | Modify | `LessonRouter` | Monta `StoryAttemptsRouter` com `this.router.route('/', …registerRoutes())` | AV-06 |
| `apps/server/src/app/hono/middlewares/SpaceMiddleware.ts` | Modify | `verifyStarAccess(context, next)` | Monta repositórios de estrelas, planetas e galáxias e delega a `VerifyStarAccessController` | AV-06 |
| `apps/server/rest-client/lesson/story-attempts.rest` | Create | requisições de exemplo | As seis rotas com `{{BASE_URL}}`, `{{JWT}}` e `{{STAR_ID}}` | — |

### apps/server — controllers

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/server/src/rest/controllers/space/stars/VerifyStarAccessController.ts` | Create | `VerifyStarAccessController` | Lê `starId` da rota e `completedStarsIds`/`openedPlanetsIds` do corpo estendido; executa `GetStarCompletionUseCase` (`StarNotFoundError` → `404`, `StarLockedError` → `403`); `http.pass()` sem estender o corpo | AV-05 |
| `apps/server/src/rest/controllers/space/stars/tests/VerifyStarAccessController.test.ts` | Create | teste | Passa com estrela acessível; repassa os dois erros | AV-05 |
| `apps/server/src/rest/controllers/space/stars/index.ts` | Modify | barrel | Exporta o controller | — |
| `apps/server/src/rest/controllers/lesson/FetchStoryAttemptController.ts` | Create | `FetchStoryAttemptController` | `getRouteParams().starId` e `getAccountId()` → `GetStoryAttemptUseCase` → `statusOk().send(dto)` | AV-05 |
| `apps/server/src/rest/controllers/lesson/AdvanceStoryAttemptController.ts` | Create | `AdvanceStoryAttemptController` | Corpo `{ position }` → `AdvanceStoryAttemptUseCase` → `200` | AV-05 |
| `apps/server/src/rest/controllers/lesson/RegisterStoryAttemptIncorrectAnswerController.ts` | Create | `RegisterStoryAttemptIncorrectAnswerController` | Corpo `{ questionPosition }` → caso de uso → `200` | AV-05 |
| `apps/server/src/rest/controllers/lesson/RegisterStoryAttemptApprovedAnswerController.ts` | Create | `RegisterStoryAttemptApprovedAnswerController` | Corpo `{ questionPosition, answer }` → caso de uso → `200` | AV-05 |
| `apps/server/src/rest/controllers/lesson/RestartStoryAttemptController.ts` | Create | `RestartStoryAttemptController` | → `RestartStoryAttemptUseCase` → `statusNoContent().send()` | AV-05 |
| `apps/server/src/rest/controllers/lesson/CompleteStoryAttemptController.ts` | Create | `CompleteStoryAttemptController` | → `CompleteStoryAttemptUseCase` → `200` com `StoryAttemptCompletionDto` | AV-05 |
| `apps/server/src/rest/controllers/lesson/tests/FetchStoryAttemptController.test.ts` | Create | teste | Repassa conta e estrela; responde `200` | AV-05 |
| `apps/server/src/rest/controllers/lesson/tests/AdvanceStoryAttemptController.test.ts` | Create | teste | idem com `position` | AV-05 |
| `apps/server/src/rest/controllers/lesson/tests/RegisterStoryAttemptIncorrectAnswerController.test.ts` | Create | teste | idem com `questionPosition` | AV-05 |
| `apps/server/src/rest/controllers/lesson/tests/RegisterStoryAttemptApprovedAnswerController.test.ts` | Create | teste | idem com `answer` | AV-05 |
| `apps/server/src/rest/controllers/lesson/tests/RestartStoryAttemptController.test.ts` | Create | teste | Responde `204` | AV-05 |
| `apps/server/src/rest/controllers/lesson/tests/CompleteStoryAttemptController.test.ts` | Create | teste | Responde `200` com as contagens | AV-05 |
| `apps/server/src/rest/controllers/lesson/index.ts` | Modify | barrel | Exporta os seis controllers | — |

### apps/server — testes de rota

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/server/src/tests/fixtures/LessonFixture.ts` | Create | `LessonFixture` | Cria textos e questões de uma estrela; insere, lê e apaga linhas de `story_attempts` direto no banco (energia, continuação e listas definidas pelo teste) | AV-06 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/FetchStoryAttemptRoute.test.ts` | Create | teste | CA-03, CA-04, CA-05; mesma tentativa no segundo `GET`; conta B cria a própria | AV-06 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/AdvanceStoryAttemptRoute.test.ts` | Create | teste | CA-06, CA-07; `401` e `400` | AV-06 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptIncorrectAnswerRoute.test.ts` | Create | teste | CA-08, CA-09, CA-13 | AV-06 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptApprovedAnswerRoute.test.ts` | Create | teste | CA-09, CA-10, CA-11 | AV-06 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RestartStoryAttemptRoute.test.ts` | Create | teste | CA-14; `404` sem tentativa | AV-06 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/CompleteStoryAttemptRoute.test.ts` | Create | teste | CA-12 | AV-06 |

### apps/backoffice — REST

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/backoffice/src/rest/services/LessonService.ts` | Modify | `LessonService` | Implementa os seis métodos novos do port com as mesmas rotas e verbos da Web, enviando a resposta por `StoryAttempt.serializeAnswer`; nenhuma tela os usa | AV-10 |

### apps/web — rota, RPC e REST

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/src/app/lesson/[starSlug]/page.tsx` | Modify | `Page` | `accessStarPage` → `{ star, planet }`; `fetchLessonStoryAndQuestions` → `{ questions, textsBlocks, storyAttempt }`; renderiza `LessonPage` com `starId`, `starName`, `starNumber`, `planet`, `questionsDto`, `textsBlocksDto`, `storyAttemptDto` | AV-07 |
| `apps/web/src/app/lesson/[starSlug]/tests/page.test.tsx` | Create | teste | Mocka as duas actions; confere props entregues ao widget e o retorno vazio quando uma action não devolve dados | AV-07 |
| `apps/web/src/rpc/actions/lesson/FetchLessonStoryAndQuestionsAction.ts` | Modify | `FetchLessonStoryAndQuestionsAction(service: LessonService)` | Busca questões, textos e `fetchStoryAttempt` em paralelo; resposta `{ questions, textsBlocks, storyAttempt: StoryAttemptDto }`; qualquer falha lança | AV-07 |
| `apps/web/src/rpc/actions/lesson/tests/FetchLessonStoryAndQuestionsAction.test.ts` | Modify | teste | Inclui a tentativa e a falha dela (CA-26) | AV-07 |
| `apps/web/src/rpc/actions/space/AccessStarPageAction.ts` | Modify | `AccessStarPageAction(service: SpaceService)` | Resposta `{ star: StarDto; planet: { name: string; image: string; concept: string \| null } \| null }`, com o planeta que contém a estrela na trilha já carregada (`null` quando ela não está nela, por exemplo uma estrela revisitada de outra galáxia); `notFound` como hoje | AV-07 |
| `apps/web/src/rpc/actions/space/tests/AccessStarPageAction.test.ts` | Modify | teste | CA-33 | AV-07 |
| `apps/web/src/rest/services/LessonService.ts` | Modify | `LessonService(restClient)` | Implementa os seis métodos: `GET`, `PATCH …/continuation { position }`, `POST …/incorrect-answers { questionPosition }`, `POST …/approved-answers { questionPosition, answer: StoryAttempt.serializeAnswer(answer) }`, `DELETE`, `POST …/completion`, todos em `/lesson/attempts/star/${starId.value}` | AV-08, AV-09 |

### apps/web — estado da lição

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/stores/LessonStore/index.ts` | Modify | `useLessonStore`, `lessonStore` | Fatias `getSequenceSlice`, `getAttemptSlice`, `getUserAnswerSlice`, `resetStore` (conceito "Store da lição") | AV-08 |
| `apps/web/src/ui/lesson/stores/LessonStore/getCurrentStoryItem.ts` | Create | `getCurrentStoryItem`, `isAnswerApproved` | Item atual da história, compartilhado pelo `useLessonPage` e pelos widgets `StoryFooter`, `StoryHistory` e `StoryQuestion`; uma questão aprovada continua atual até "Continuar" | AV-08 |
| `apps/web/src/ui/lesson/stores/LessonStore/types/LessonState.ts` | Modify | `LessonState` | `{ sequence: StorySequence \| null; attempt: StoryAttempt \| null; userAnswer: UserAnswer }` | — |
| `apps/web/src/ui/lesson/stores/LessonStore/types/LessonActions.ts` | Modify | `LessonActions` | `setSequence`, `setAttempt`, `setUserAnswer` | — |
| `apps/web/src/ui/lesson/stores/LessonStore/constants/initial-lesson-state.ts` | Modify | `INITIAL_LESSON_STATE` | `sequence` e `attempt` nulos; `userAnswer` vazio | — |
| `apps/web/src/ui/lesson/stores/zustand/useZustandLessonStore.ts` | Modify | `useZustandLessonStore` | Implementa o estado e as ações novas | — |

### apps/web — página Lesson

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/index.tsx` | Modify | `LessonPage` | Props `{ starId; starName; starNumber; planet: { name; image; concept } \| null; questionsDto; textsBlocksDto; storyAttemptDto }`; resolve contexts e passa a `useLessonPage`; liga `isRestarting` e `handleRestart` ao `LessonPageView` | AV-08, CA-37 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonPageView.tsx` | Modify | `LessonPageView` | Transição de página, `LessonHeader`, `StoryHistory`, `StoryHighlight` (quando o bloco atual tem destaque), `StoryQuestion` (quando o atual é questão), `StoryFooter`, região `polite` e `EnergyDepletedDialog`; repassa `isBusy` (reinício ou conclusão) e `onRestart` ao `LessonHeader` | AV-08, CA-37 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useLessonPage.ts` | Modify | `useLessonPage(params)` | Params: `starId`, DTOs, `lessonService`, `storageService`, `toast`, `goTo`, `setCookie`. Retorno: `isTransitionVisible`, `isEnergyDialogOpen`, `isRestarting`, `isCompleting`, `handleContinue`, `handleVerify`, `handleRetry`, `handleRestart`, `handleLeave`. Monta `sequence` e `attempt` na store, fila de escritas, `409`, toast, conclusão, contador | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useLessonPage.test.ts` | Create | teste | CA-16, CA-18, CA-19, CA-21–CA-25, CA-32; CA-37: reinício de história em andamento, falha na releitura (`GET`) e segundo reinício ignorado; a falha do `DELETE` segue no teste de CA-21 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/LessonPageView.test.tsx` | Create | teste | Composição por estado; diálogo; região `polite`; CA-37: o reinício do cabeçalho chama `onRestart` e fica desabilitado com reinício ou conclusão | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/index.tsx` | Modify | `LessonHeader` | Props `{ planet; isBusy; onLeave; onRestart }`; lê `sequence` e `attempt` da store e o breakpoint | AV-08, CA-37 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/LessonHeaderView.tsx` | Create | `LessonHeaderView` | Saída, planeta (Desktop), barra e "N de M" (Desktop), o `EnergyCounter`, botão de anotações (`NotesDrawer`) e o `RestartStoryButton` (Q20, D13); sem botão de áudio (D1); sem `AlertDialog` de saída | AV-08, CA-37 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/useLessonHeader.ts` | Modify | `useLessonHeader({ sequence, attempt })` | `progress` (0–100), `passedBlocksCount`, `blocksCount`, `livesCount` (CA-27) | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/tests/useLessonHeader.test.ts` | Create | teste | CA-15, CA-27 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/tests/LessonHeaderView.test.tsx` | Create | teste | CA-15: "N de M" no Desktop e sem contagem no Mobile; CA-33: sem planeta quando `planet` é nulo; Desktop e Mobile; saída chama `onLeave` sem diálogo; CA-37: o botão de recomeçar chama `onRestart` e fica desabilitado com `isBusy` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/EnergyCounter/index.tsx` | Create | `EnergyCounter` | Alias da View; sai do `LessonHeaderView` para respeitar o limite de complexidade | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/EnergyCounter/EnergyCounterView.tsx` | Create | `EnergyCounterView` | Raio, rótulo "Energia" (só no Desktop) e a energia restante; mesmo desenho de antes | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/EnergyCounter/tests/EnergyCounterView.test.tsx` | Create | teste | Rótulo e valor da energia | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/RestartStoryButton/index.tsx` | Create | `RestartStoryButton` | Alias da View | AV-08, CA-37 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/RestartStoryButton/RestartStoryButtonView.tsx` | Create | `RestartStoryButtonView` | Botão com ícone `reload` e nome acessível "Recomeçar história", desabilitado com `isBusy` (reinício ou conclusão em andamento); abre o `AlertDialog` global ("Recomeçar história?", "Recomeçar" e "Cancelar"); sem frame (D13) | AV-08, CA-37 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonHeader/RestartStoryButton/tests/RestartStoryButtonView.test.tsx` | Create | teste | CA-37: confirmar chama `onRestart`; cancelar não chama; desabilitado com `isBusy`; o `AlertDialog` global é substituído por um dublê, e o diálogo real é coberto pela jornada de AV-09 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/index.tsx` | Create | `StoryBlock` | Props `{ textBlock?; question?; audioFile?; isHighlighted? }`; resolve a imagem do bloco | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/StoryBlockView.tsx` | Create | `StoryBlockView` | Componente `StoryBlock` do Doop por tom; conteúdo pelo `Mdx` global, código pelo `CodeSnippet`, narração pelo `Speaker` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/useStoryBlock.ts` | Create | `useStoryBlock(textBlock, { question, sequence, student })` | Tom por tipo (Q8), rótulo, título (`default`, `quote`, `alert`), presença de avatar e de áudio | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/useStoryBlock.test.ts` | Create | teste | CA-17 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/StoryBlockView.test.tsx` | Create | teste | CA-17 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/index.tsx` | Create | `StoryHistory` | Props `{ starName; starNumber; audioFiles }`; lê `sequence` e `attempt` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StoryHistoryView.tsx` | Create | `StoryHistoryView` | `StoryHeading` quando não há destaque; blocos passados (`StoryBlock`, `StudentAnswer` para questões aprovadas) | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/useStoryHistory.ts` | Create | `useStoryHistory({ sequence, attempt, userAnswer })` | Itens visíveis até a continuação; bloco atual; rolagem até o bloco novo | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/useStoryHistory.test.ts` | Create | teste | CA-15, CA-16, CA-20, CA-28 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/tests/StoryHistoryView.test.tsx` | Create | teste | CA-15, CA-20 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/index.tsx` | Create | `StudentAnswer` | Alias da View; props `{ question; answer: UserAnswer }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/StudentAnswerView.tsx` | Create | `StudentAnswerView` | Invólucro "Você respondeu" com o widget do tipo em `isReadOnly` (D4) | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/tests/StudentAnswerView.test.tsx` | Create | teste | Um caso por tipo; sem interação | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/index.tsx` | Create | `StoryHighlight` | Alias da View; props `{ textBlock; audioFile? }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/StoryHighlightView.tsx` | Create | `StoryHighlightView` | Layout dos frames de destaque com `StoryBlock` (D7) | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHighlight/tests/StoryHighlightView.test.tsx` | Create | teste | CA-28 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/index.tsx` | Create | `StoryQuestion` | Lê a questão atual e `userAnswer` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/StoryQuestionView.tsx` | Create | `StoryQuestionView` | Enunciado como `StoryBlock` panda, código da questão e o widget do tipo | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/useStoryQuestion.ts` | Create | `useStoryQuestion({ question })` | Escolhe o widget por tipo; `key` por posição para zerar o estado ao trocar de questão | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/useStoryQuestion.test.ts` | Create | teste | Um caso por tipo | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/StoryQuestionView.test.tsx` | Create | teste | Enunciado, código e widget | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/index.tsx` | Create | `StoryFooter` | Props `{ onContinue; onVerify; onRetry; isBusy }`; lê o bloco atual e `userAnswer` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/StoryFooterView.tsx` | Create | `StoryFooterView` | `LessonFooter` (`continue`, `check`, `disabled`) ou `FeedbackFooter` (`success`, `danger` com "Tentar novamente"); Enter aciona a ação principal | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/useStoryFooter.ts` | Create | `useStoryFooter({ currentItem, userAnswer, ... })` | Estado do rodapé só a partir do item atual e de `userAnswer` (`value`, `isVerified`, `isCorrect`): sem resposta → `disabled`; resposta não verificada → `check`; certa → `success`; errada na seleção → `disabled` até nova escolha (a escolha nova limpa `isVerified`); errada nos outros tipos → `danger` (CA-18, CA-19). As alternativas travadas pertencem só ao estado local de `useSelectionQuestion` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/useStoryFooter.test.ts` | Create | teste | CA-18, CA-19, CA-29 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/StoryFooterView.test.tsx` | Create | teste | Os cinco estados | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/index.tsx` | Create | `EnergyDepletedDialog` | Entry Point: só resolve o contexto de áudio e liga `useEnergyDepletedDialog`; props `{ isOpen; isRestarting; onRestart; onLeave }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/EnergyDepletedDialogView.tsx` | Create | `EnergyDepletedDialogView` | Frame do diálogo sobre o `Dialog` global; "Recomeçar história" e "Sair"; refluxo no Mobile (D6) | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/tests/EnergyDepletedDialogView.test.tsx` | Create | teste | CA-21, CA-29 | AV-08 |

### apps/web — widgets de questão (`QuizStage/`)

Sem `index.tsx` e `useQuizStage.ts`, `QuizStage/` passa a ser só uma pasta de agrupamento, não um
widget; o renome fica para depois. Os dois donos, `StoryQuestion` e `StoryHistory/StudentAnswer`,
importam cada widget de questão só pelo `index.tsx` dele, nunca arquivos internos.

Cada widget alterado ganha View e passa a aceitar `isReadOnly` e `answer?: UserAnswer` (resposta
aprovada). Em `isReadOnly`, mostra a resposta aprovada sem interação e não lê nem escreve
`userAnswer`; fora dele, escreve `userAnswer` na store como hoje. Nenhum desconto de energia acontece
nos widgets.

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/index.tsx` | Remove | — | Contêiner da etapa de quiz | AV-10 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/useQuizStage.ts` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/AnimatedQuestionContainer/index.tsx` | Remove | — | Animação entre questões da etapa | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/QuestionStem/index.tsx` | Remove | — | Enunciado passa a ser `StoryBlock` panda | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/index.tsx` | Modify | `SelectionQuestion` | Props `{ question; isReadOnly?; answer? }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/SelectionQuestionView.tsx` | Create | `SelectionQuestionView` | Lista de `Option` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/useSelectionQuestion.ts` | Modify | `useSelectionQuestion` | Seleção, alternativas travadas locais (não salvas), troca direta após erro | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/tests/useSelectionQuestion.test.ts` | Create | teste | CA-18 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/tests/SelectionQuestionView.test.tsx` | Create | teste | CA-18, modo somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/index.tsx` | Modify | `Option` | Props `{ label; state: 'idle' \| 'selected' \| 'incorrect' \| 'correct' \| 'approved'; isDisabled; onSelect }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/OptionView.tsx` | Create | `OptionView` | Estados do `ChoiceOption`; travada com "Incorreta · a nave perdeu 1 de energia" e `aria-disabled` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/useOption.ts` | Modify | `useOption` | Seleção por clique e teclado; ignora travada | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/tests/useOption.test.ts` | Create | teste | Travada não seleciona | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/tests/OptionView.test.tsx` | Create | teste | Cinco estados; CA-29 | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/AnimatedLabel/index.tsx` | Remove | — | Substituído pelo `ChoiceOption` | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/SelectionQuestion/Option/LabelColor.ts` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/index.tsx` | Modify | `CheckboxQuestion` | Props `{ question; isReadOnly?; answer? }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/CheckboxQuestionView.tsx` | Create | `CheckboxQuestionView` | Aparência atual (D5) | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/useCheckboxQuestion.ts` | Modify | `useCheckboxQuestion` | Sem `getQuizSlice`; resposta por `userAnswer` ou `answer` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/tests/useCheckboxQuestion.test.ts` | Create | teste | CA-19, somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/tests/CheckboxQuestionView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/index.tsx` | Modify | `Checkbox` | Recebe `isReadOnly` e estado verificado por props | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/CheckboxView.tsx` | Create | `CheckboxView` | Aparência atual | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/useCheckbox.ts` | Modify | `useCheckbox` | Sem `quiz`; bloqueia mudança em somente leitura e depois de verificado | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/tests/useCheckbox.test.ts` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/CheckboxQuestion/Checkbox/tests/CheckboxView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/index.tsx` | Modify | `DragAndDropListQuestion` | Props `{ question; isReadOnly?; answer? }`; em somente leitura, ordena os itens pelas posições salvas | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/DragAndDropListQuestionView.tsx` | Create | `DragAndDropListQuestionView` | Aparência atual | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/useDragAndDropListQuestion.ts` | Modify | `useDragAndDropListQuestion` | Sem `quiz`; resposta `SortableList` em `userAnswer` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/tests/useDragAndDropListQuestion.test.ts` | Create | teste | CA-19, somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/tests/DragAndDropListQuestionView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/index.tsx` | Modify | `Item` | Recebe `isReadOnly` e estado verificado por props | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/ItemView.tsx` | Create | `ItemView` | Aparência atual | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/useItem.ts` | Modify | `useItem` | Sem `quiz`; sem arraste em somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/tests/useItem.test.ts` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropListQuestion/Item/tests/ItemView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/index.tsx` | Modify | `DragAndDropQuestion` | Props `{ question; isReadOnly?; answer? }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DragAndDropQuestionView.tsx` | Create | `DragAndDropQuestionView` | Aparência atual | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/useDragAndDropQuestion.ts` | Modify | `useDragAndDropQuestion` | Sem `quiz`; resposta em `userAnswer` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/tests/useDragAndDropQuestion.test.ts` | Create | teste | CA-19, somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/tests/DragAndDropQuestionView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/index.tsx` | Modify | `DropZoneSlot` | Recebe `isReadOnly` e estado verificado por props | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/DropZoneSlotView.tsx` | Create | `DropZoneSlotView` | Aparência atual | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/useDropZoneSlot.ts` | Modify | `useDropZoneSlot` | Sem `quiz` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/tests/useDropZoneSlot.test.ts` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/DropZoneSlot/tests/DropZoneSlotView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/index.tsx` | Modify | `Item` | Recebe `isReadOnly` e estado verificado por props | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/ItemView.tsx` | Create | `ItemView` | Aparência atual | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/useItem.ts` | Modify | `useItem` | Sem `quiz`; sem arraste em somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/tests/useItem.test.ts` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/DragAndDropQuestion/Item/tests/ItemView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/index.tsx` | Modify | `OpenQuestion` | Props `{ question; isReadOnly?; answer? }` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/OpenQuestionView.tsx` | Create | `OpenQuestionView` | Aparência atual | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/useOpenQuestion.ts` | Modify | `useOpenQuestion` | Sem `quiz`; resposta em `userAnswer` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/tests/useOpenQuestion.test.ts` | Create | teste | CA-19, somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/tests/OpenQuestionView.test.tsx` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/index.tsx` | Modify | `Input` | Recebe `isReadOnly` e estado verificado por props | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/InputView.tsx` | Create | `InputView` | Aparência atual; `readOnly` em somente leitura | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/useInput.ts` | Modify | `useInput` | Sem `quiz` | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/tests/useInput.test.ts` | Create | teste | idem | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/OpenQuestion/Input/tests/InputView.test.tsx` | Create | teste | idem | AV-08 |

### apps/web — ajustes da revisão 2

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/src/rpc/next-safe-action/lessonActions.ts` | Modify | `NextServerRestClient` | Sem cache nas actions da lição, para a retomada ler a tentativa atual; sem teste de unidade (raiz de composição), coberto por MV-01 e AV-09 | AV-07, AV-09 |
| `apps/web/src/ui/global/hooks/useSecondsCounter.ts` | Modify | `useSecondsCounter(isEnabled, storageKey?)` | Chave opcional (padrão: a dos desafios); a história usa uma chave por estrela. Sem teste dedicado (Rule de hooks globais): coberto por `useLessonPage.test.ts` e pelas jornadas | AV-08, AV-09 |
| `apps/web/src/ui/global/widgets/components/Dialog/DialogContent.tsx` | Modify | `DialogContent` | Repassa `onCloseAutoFocus` ao conteúdo; o foco devolvido à página é coberto por `useEnergyDepletedDialog.test.ts` e pela jornada de reinício | AV-08, AV-09 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/useEnergyDepletedDialog.ts` | Create | `useEnergyDepletedDialog({ isOpen, playAudio })` | Som de energia esgotada na abertura, reabertura ao tentar fechar e foco devolvido à página | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/EnergyDepletedDialog/tests/useEnergyDepletedDialog.test.ts` | Create | teste | Som uma vez, reabertura e foco | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHeading/index.tsx` | Create | `StoryHeading` | Alias da View | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHeading/StoryHeadingView.tsx` | Create | `StoryHeadingView` | Estrela e nome da estrela como `h1`; fica sobre as duas colunas no layout de destaque | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHeading/tests/StoryHeadingView.test.tsx` | Create | teste | Nome acessível "Estrela N: nome" | AV-08 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/CurrentQuestion/index.tsx` | Create | `CurrentQuestion` | Liga `useStoryQuestion` à View de `StoryQuestion`; a `key` zera o estado (desvio da View própria registrado na matriz estrutural) | AV-08 |
| `apps/web/src/ui/reporting/widgets/layouts/FeedbackLayout/useFeedbackLayout.ts` | Modify | `useFeedbackLayout` | Sem o botão flutuante em `/lesson/[starSlug]` (Q18) | AV-08, CA-36 |
| `apps/web/src/ui/reporting/widgets/layouts/FeedbackLayout/tests/useFeedbackLayout.test.ts` | Modify | teste | CA-36: botão visível em `/space` e em `/lesson/ending`; oculto em `/lesson/<estrela>` | AV-08 |

### apps/web — ajustes da revisão 4

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/public/lotties/feedback-success.json` | Create | animação Lottie 100×100, 60 quadros a 30 fps | Círculo `--theme-success` que cresce e o check que se desenha; sem teste próprio (ativo estático), coberto por MV-03 | MV-03 |
| `apps/web/public/lotties/feedback-danger.json` | Create | animação Lottie 100×100, 60 quadros a 30 fps | Círculo `--theme-danger` que cresce e o X que se desenha; sem teste próprio, coberto por MV-03 | MV-03 |
| `apps/web/src/ui/global/widgets/components/Animation/types/AnimationName.ts` | Modify | `AnimationName` | Ganha `'feedback-success'` e `'feedback-danger'`; sem teste dedicado (tipo) | AV-08 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/lotties.ts` | Modify | `LOTTIE_PATHS` | Dois caminhos novos para os JSON acima; sem teste dedicado (constante), coberto por `check:types` (o `Record` exige os dois nomes) e MV-03 | AV-08 |

Mudanças de contrato em linhas já mapeadas (sem path novo):

- `StoryHistory/useStoryHistory.ts` devolve também `topRef` e `isScrolled` (Q22): `isScrolled` é verdadeiro só enquanto o marcador do topo está fora da vista; observa com `IntersectionObserver` e desconecta ao desmontar. `StoryHistoryView.tsx` recebe `topRef` e `isScrolled`, desenha o marcador de 1 px e aplica a sombra do título só com `isScrolled`; `StoryHistory/index.tsx` liga os dois. Testes: `useStoryHistory.test.ts` (alternância de `isScrolled` e desconexão ao desmontar) e `StoryHistoryView.test.tsx` (classes da sombra só com `isScrolled`, marcador renderizado) (AV-08).
- `StoryBlock/StoryBlockView.tsx`: o `article` é um `motion.article` com a entrada de Q23 dentro de `MotionConfig reducedMotion='user'`; sem teste de unidade do movimento (cobertura por MV-03).
- `StoryFooter/StoryFooterView.tsx`: o ícone de `Feedback` é `Animation` (`feedback-success`/`feedback-danger`, `hasLoop={false}`, 48 px; a caixa do ícone repassa o tamanho de 40 px no Mobile); sem movimento próprio no texto e no botão. Testes: `StoryFooterView.test.tsx` (nome da animação, sem loop, ausente sem feedback; AV-08).
- `QuizStage/DragAndDropQuestion/DragAndDropQuestionView.tsx`: o banco renderiza `DropZoneBank` direto dentro do `<ul>`, com a `key` nele (Q25). Teste: `DragAndDropQuestionView.test.tsx` (sem `<li>` aninhado; AV-08).

### apps/web — remoção da etapa de história

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/index.tsx` | Remove | — | Etapa substituída por `StoryHistory` | AV-10 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryStageView.tsx` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/useStoryStage.ts` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryChunk/index.tsx` | Remove | — | Substituído por `StoryBlock` | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryChunk/StoryChunkView.tsx` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/StoryChunk/useStoryChunk.ts` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/TextBlockMdx/index.tsx` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/TextBlockMdx/TextBlockMdxView.tsx` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/TextBlockMdx/useTextBlockMdx.ts` | Remove | — | idem | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/Title/index.tsx` | Remove | — | Substituído pelo `PageHeading` em `StoryHistory` | — |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryStage/Title/TitleView.tsx` | Remove | — | idem | — |

### apps/web — tokens e integração

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/styles/global.css` | Modify | variáveis de tema | `--theme-story-<panda\|info\|tip\|warning\|student>-<background\|border\|text\|emphasis\|muted>` em `:root[data-theme='stardust-dark']`, com os valores dos tokens Doop correspondentes | VV-01–VV-06 |
| `apps/web/tailwind.config.js` | Modify | `theme.story.*` | Cores que apontam para as variáveis novas | VV-01–VV-06 |
| `apps/web/tests/lesson/pages/lesson.page.test.ts` | Modify | jornadas Playwright | Mantém navegação pelo mapa e redirecionamento sem sessão; acrescenta as jornadas de AV-09 com as rotas da tentativa no `ServerMock` | AV-09 |

### scripts e documentação

| Path | Change | Declaration | Contract | Tests |
| --- | --- | --- | --- | --- |
| `scripts/web-quality.config.json` | Modify | rota `lesson` | `path: /lesson/logica-de-programacao`, `auth: true`, presets Mobile e Desktop com os mesmos mínimos de `galaxies` e `galaxy` | AV-11 |
| `documentation/design.md` | Modify | seção 10 | Linhas da tabela de correspondência para os tokens de tom da história | — |

## Detalhamento técnico por camada afetada

- **Core:** structures imutáveis e entity com métodos de transição; casos de uso recebem ids em
  `string`, convertem com `Id.create`/`Integer.create` e devolvem DTOs (referência:
  `RunChallengeCodeUseCase`). Erros novos estendem `NotFoundError` e `ConflictError` de
  `packages/core/src/global/domain/errors/`. O Core não conhece HTTP nem Drizzle.
- **Validation:** um schema por arquivo, em camelCase, reaproveitando os schemas globais de inteiro;
  só o corpo é validado aqui; o `starId` usa `idSchema` no router.
- **Server:** router e middlewares no padrão de `ChallengeCodeExecutionsRouter` e `QuestionsRouter`;
  controllers com `http.getRouteParams()`, `await http.getBody()` e `await http.getAccountId()`; a
  conta nunca vem do corpo. `ValidationMiddleware` responde `400`; os erros do Core viram
  `401/403/404/409` pelo tratamento existente.
- **Database:** tabela nova, sem dados para migrar; cascata em `users` e `stars`; sem índice além do
  único (a busca é sempre por conta e estrela); acesso só pelo Server, como as demais tabelas desde
  `0002`. Sem testes dedicados de model, mapper, tipo ou fixture; a cobertura vem das rotas.
- **Web RPC e REST:** actions recebem o serviço por parâmetro e não leem contexto; o serviço não
  guarda estado.
- **Web UI:** Entry resolve contexts, store e serviços; o hook recebe tudo por parâmetro; a View só
  desenha. Responsividade pelo breakpoint `lg`; alvos de 44 px no Mobile; textos em PT-BR dos frames.
  Estados: carregando (transição atual da página), conteúdo, questão, verificação, diálogo; o erro da
  carga é o do App Router. Narração por bloco com `useStoryAudioFiles` inalterado.

## Runtime Flow

1. **Entrada (SSR):** `/lesson/[starSlug]` chama `accessStarPage` (sessão, trilha, `notFound` se
   bloqueada; devolve estrela e planeta) e `fetchLessonStoryAndQuestions`, que busca questões, textos
   e `GET /lesson/attempts/star/:starId` com o token da sessão.
2. **Server no `GET`:** autenticação → validação do `param` → `appendUserTrailFactsToBody` (fatos da
   conta) → `verifyStarAccess` (`404`/`403`) → `GetStoryAttemptUseCase`: monta a sequência, busca a
   tentativa por `(conta, estrela)`, cria se faltar (inserção sem erro em corrida, depois releitura) e
   recria se `isBeyond`.
3. **Primeiro desenho:** `useLessonPage` monta `StorySequence.createFromContent` e `StoryAttempt` na
   store; mostra os blocos até a continuação; energia 0 abre o diálogo.
4. **Leitura:** "Continuar" num texto aumenta a continuação local e enfileira
   `PATCH …/continuation`.
5. **Questão:** o widget escreve `userAnswer`; "Verificar" chama `question.verifyUserAnswer`.
   Errada: energia −1 local e `POST …/incorrect-answers`. Certa: aprovação local e
   `POST …/approved-answers`; o "Continuar" seguinte é só local.
6. **Respostas do Server:** cada resposta substitui `attempt`; `409` relê e redesenha; outro erro
   mostra toast.
7. **Fim:** com a continuação igual ao total, "Continuar" espera a fila, chama
   `POST …/completion` (remove a linha e devolve as contagens), grava o cookie de recompensa, limpa o
   contador e navega para `/rewarding/star`.
8. **Diálogo:** "Recomeçar história" → `DELETE` (um `404` conta como já reiniciado) e `GET`, store
   trocada, contador zerado. "Sair" → `/space`. O botão "Recomeçar história" do cabeçalho (Q20),
   depois da confirmação, segue o mesmo `DELETE` e `GET`; fica desabilitado com reinício ou
   conclusão em andamento.
9. **Saída do cabeçalho:** `/space` direto; a tentativa fica no banco para a retomada.

```mermaid
sequenceDiagram
    participant A as Aluno
    participant W as Web (useLessonPage)
    participant S as Server (/lesson/attempts)
    participant C as Core (casos de uso)
    participant D as PostgreSQL (story_attempts)
    A->>W: abre /lesson/[starSlug]
    W->>S: GET /star/:starId (sessão)
    S->>S: autenticação, trilha (404/403)
    S->>C: GetStoryAttemptUseCase
    C->>D: busca, cria (ON CONFLICT DO NOTHING) ou recria
    D-->>W: StoryAttemptDto
    A->>W: Continuar / Verificar
    W->>W: muda o estado local (otimista)
    W->>S: PATCH continuation / POST incorrect-answers / POST approved-answers (em fila)
    S->>C: caso de uso com regra de posição e energia
    C->>D: UPDATE … WHERE version = v
    alt version mudou ou regra violada
        S-->>W: 409
        W->>S: GET /star/:starId
        W->>W: redesenha (diálogo se energia 0)
    else aceito
        S-->>W: 200 StoryAttemptDto
    end
    A->>W: Continuar no fim
    W->>S: POST completion
    C->>D: DELETE
    S-->>W: questionsCount, incorrectAnswersCount
    W->>W: cookie e /rewarding/star
```

# Verification Contract

## Shared setup

- **Core e Web (Jest):** sem serviços. Fakers do Core (`StoryAttemptsFaker`, `TextBlocksFaker`,
  `SelectionQuestionsFaker` e os demais de questão).
- **Server:** Docker local e `pnpm --filter @stardust/server run db:test`. Rotas usam `HonoFixture`,
  `AuthFixture` (contas A e B), `SpaceFixture` (estrela acessível num planeta aberto e estrela
  bloqueada) e `LessonFixture` (conteúdo da estrela e linhas de `story_attempts`). Cada teste apaga
  as linhas que criou.
- **Web integração:** `apps/web/playwright.config.ts`; `ServerMock` com as rotas atuais da página e as
  seis rotas da tentativa (respostas montadas com `StoryAttemptsFaker`).
- **Manual e visual:** `.env.local` raiz; `db:test` e `db:seed`; Server em `http://localhost:3334` e
  Web em `http://localhost:3000`, em terminais separados. Conta de aluno por
  `eval "$(node ./scripts/export-web-app-e2e-env.mjs --seed)"`; conta do Backoffice por
  `eval "$(node ./scripts/export-backoffice-app-e2e-env.mjs --seed)"`. Nenhuma credencial é escrita.
- **Conteúdo do teste manual:** a estrela `logica-de-programacao` do seed tem só um texto. Antes de
  MV-01, o conteúdo original é anotado e a estrela recebe pelos editores do Backoffice ao menos 4 textos,
  1 questão `selection` e 1 `checkbox`; depois de MV-01, o conteúdo original volta pelos mesmos
  editores.
- **Doop:** Doop MCP conectado ao canvas `StarDust` (`get_canvas`).
- **Qualidade web:** depende da forma de build e serviço próprio de `check:web-quality`, entregue pela
  mudança de tooling separada (Q15).

## Automated

### AV-01 — Sequência da história

**Criteria:** CA-01, CA-02
**Target / boundary:** `packages/core/src/lesson/domain/structures/tests/StorySequence.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/lesson/domain/structures/tests/StorySequence.test.ts`
**Approval condition:** O arquivo executa e passa, com ordem, posições, contagens, destaque e posição
inválida cobertos.

### AV-02 — Tentativa da história

**Criteria:** CA-04, CA-07, CA-08, CA-09, CA-10, CA-12
**Target / boundary:** `packages/core/src/lesson/domain/entities/tests/StoryAttempt.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/lesson/domain/entities/tests/StoryAttempt.test.ts`
**Approval condition:** Passa cobrindo a regra de posição alcançável, idempotência, energia nunca
abaixo de 0, recusa com energia 0, `isBeyond`, progresso e conclusão só no fim.

### AV-03 — Casos de uso

**Criteria:** CA-03, CA-04, CA-07, CA-08, CA-09, CA-10, CA-12, CA-14
**Target / boundary:** os seis arquivos de `packages/core/src/lesson/use-cases/tests/`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/lesson/use-cases/tests/GetStoryAttemptUseCase.test.ts src/lesson/use-cases/tests/AdvanceStoryAttemptUseCase.test.ts src/lesson/use-cases/tests/RegisterStoryAttemptIncorrectAnswerUseCase.test.ts src/lesson/use-cases/tests/RegisterStoryAttemptApprovedAnswerUseCase.test.ts src/lesson/use-cases/tests/RestartStoryAttemptUseCase.test.ts src/lesson/use-cases/tests/CompleteStoryAttemptUseCase.test.ts`
**Approval condition:** Os seis passam, com valores fixos, asserções assíncronas aguardadas e cada erro
(`404` e os quatro `409`) verificado.

### AV-04 — Mutação dos casos de uso

**Criteria:** CA-03, CA-07, CA-08, CA-10, CA-12, CA-14
**Target / boundary:** os seis casos de uso novos
**Command:** `pnpm --filter @stardust/core run test:mutation --files src/lesson/use-cases/<CasoDeUso>.ts`,
uma execução por caso de uso
**Approval condition:** Cada arquivo atinge ao menos 70% de mutation score.

### AV-05 — Controllers

**Criteria:** CA-05, CA-03, CA-12, CA-14
**Target / boundary:** os seis testes de `apps/server/src/rest/controllers/lesson/tests/` e
`apps/server/src/rest/controllers/space/stars/tests/VerifyStarAccessController.test.ts`
**Command:** `pnpm --filter @stardust/server run test:unit -- src/rest/controllers/lesson/tests/FetchStoryAttemptController.test.ts src/rest/controllers/lesson/tests/AdvanceStoryAttemptController.test.ts src/rest/controllers/lesson/tests/RegisterStoryAttemptIncorrectAnswerController.test.ts src/rest/controllers/lesson/tests/RegisterStoryAttemptApprovedAnswerController.test.ts src/rest/controllers/lesson/tests/RestartStoryAttemptController.test.ts src/rest/controllers/lesson/tests/CompleteStoryAttemptController.test.ts src/rest/controllers/space/stars/tests/VerifyStarAccessController.test.ts`
**Approval condition:** Os sete passam; a conta vem de `getAccountId`, nunca do corpo.

### AV-06 — Rotas da tentativa

**Criteria:** CA-03–CA-14
**Target / boundary:** os seis arquivos de `apps/server/src/tests/hono/routes/lesson/story-attempts/`
**Command:** `pnpm --filter @stardust/server run db:test`, depois `pnpm --filter @stardust/server run test:hono src/tests/hono/routes/lesson/story-attempts/FetchStoryAttemptRoute.test.ts src/tests/hono/routes/lesson/story-attempts/AdvanceStoryAttemptRoute.test.ts src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptIncorrectAnswerRoute.test.ts src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptApprovedAnswerRoute.test.ts src/tests/hono/routes/lesson/story-attempts/RestartStoryAttemptRoute.test.ts src/tests/hono/routes/lesson/story-attempts/CompleteStoryAttemptRoute.test.ts`
**Approval condition:** Os seis passam contra o banco real, cobrindo `401`, `400`, `403`, `404`,
`409`, isolamento entre contas, o que foi gravado (lido por `LessonFixture`), recriação por conteúdo
encolhido, os dois erros paralelos com energia 1 e a remoção na conclusão e no reinício.

### AV-07 — RPC e página

**Criteria:** CA-15, CA-26, CA-33
**Target / boundary:** `apps/web/src/rpc/actions/lesson/tests/FetchLessonStoryAndQuestionsAction.test.ts`,
`apps/web/src/rpc/actions/space/tests/AccessStarPageAction.test.ts`,
`apps/web/src/app/lesson/[starSlug]/tests/page.test.tsx`
**Command:** `pnpm --filter @stardust/web run test:unit -- src/rpc/actions/lesson/tests/FetchLessonStoryAndQuestionsAction.test.ts src/rpc/actions/space/tests/AccessStarPageAction.test.ts "src/app/lesson/\[starSlug\]/tests/page.test.tsx"`
**Approval condition:** Os três passam; o planeta certo é devolvido; a falha da tentativa lança.

### AV-08 — Widgets da página

**Criteria:** CA-15–CA-25, CA-27–CA-29, CA-32, CA-36–CA-38, CA-40, CA-41
**Target / boundary:** todos os testes novos sob `apps/web/src/ui/lesson/widgets/pages/Lesson/` e o teste de `FeedbackLayout`
**Command:** `pnpm --filter @stardust/web run test:unit -- src/ui/lesson/widgets/pages/Lesson src/ui/reporting/widgets/layouts/FeedbackLayout`
**Approval condition:** Todos passam (contagem conferida, não vazia), incluindo a ordem da fila, o
`409` com releitura, o toast, a conclusão com o cookie das contagens do Server, o reinício com
contador zerado, o modo somente leitura de cada tipo e a alternativa travada, e o botão de
recomeçar do cabeçalho (CA-37): confirmar chama o reinício, cancelar não, desabilitado com reinício ou
conclusão em andamento, e o reinício de uma história em andamento, a falha na releitura e o segundo
reinício ignorado no hook; e a sombra do título só com rolagem (CA-38), o nome da animação do rodapé e
sem loop (CA-40) e o banco do arrastar e soltar sem `<li>` aninhado (CA-41).

### AV-09 — Jornadas no navegador

**Criteria:** CA-15, CA-16, CA-18–CA-23, CA-29, CA-31, CA-37
**Target / boundary:** `apps/web/tests/lesson/pages/lesson.page.test.ts`
**Command:** `pnpm --filter @stardust/web run test:integration tests/lesson/pages/lesson.page.test.ts`; as capturas só são feitas com `CAPTURE_STORY_SCREENSHOTS=1`, para que a troca de viewport não interfira nas jornadas do CI
**Approval condition:** Passam a navegação pelo mapa e o redirecionamento sem sessão, e as jornadas:
leitura; erro com energia de 10 para 9 seguido de aprovação; retomada com `StudentAnswer`; diálogo
com "Recomeçar história" e "Sair"; "Recomeçar história" do cabeçalho com confirmação e com cancelamento (CA-37, captura sem frame, D13; cancelar sem `DELETE` e confirmar com `DELETE`, energia 10 e "0 de N", com o diálogo real); conclusão até `/rewarding/star`; saída direta para a Galáxia. Sem
"Bora!". Capturas em 1440×900 e 390×844 dos estados de VV-01–VV-06. O teste da barra de
progresso por etapas é reescrito para o progresso por blocos; o arquivo não fica com menos casos (3)
nem com menos `expect` (7) que a base, como exige `check:test-integrity`.

### AV-10 — Checagens de base

**Criteria:** CA-31, CA-35
**Scope:** `@stardust/core`, `@stardust/validation`, `@stardust/server`, `@stardust/web` e
`@stardust/backoffice`.
**Checks:** `pnpm run check:code -w <workspace>` e `pnpm run check:types -w <workspace>` nos cinco;
`git fetch origin` e `pnpm --filter @stardust/<workspace> run check:complexity` nos cinco;
`pnpm run check:architecture`; `pnpm run check:test-integrity`;
`pnpm run check:spec-implementation documentation/features/lesson/interactive-stories/spec.md`;
`pnpm run check:changed` por último, agindo sobre o que ele pular. No CI: cobertura de linhas
alteradas (80% linhas, 70% ramos) em Core, Server e Web, e o gate de mutação.
**Approval condition:** Todos passam; nenhuma função nova ou alterada acima do limite de erro de
complexidade; nenhuma referência restante a `Quiz`, `Story`, `LessonProgress` ou `LessonStage`.

### AV-11 — Qualidade web da lição

**Criteria:** CA-34
**Target / boundary:** rota `lesson` de `scripts/web-quality.config.json`
**Command:** `pnpm run check:web-quality --route lesson`, na forma de build e serviço próprio da
mudança de tooling separada, com a conta de aluno carregada pelo exportador `--seed`
**Approval condition:** Executa uma vez, com a página pronta, contra build de produção, e cada métrica
atinge o mínimo. Dispensa registrada (Q16 B): a rota nunca foi medida, então não há medição anterior
à mudança. Se a mudança de tooling não estiver integrada, a checagem fica Blocked com o motivo, e não
conta como aprovada; uma métrica abaixo é registrada com os números, sem baixar mínimos.

## Manual

### MV-01 — História completa com retomada

**Criteria:** CA-16, CA-18, CA-20, CA-22
**Tool / setup:** Playwright CLI, Desktop 1440×900; stack local e conteúdo preparado do Shared setup.
**Procedure:** Entrar com a conta de aluno; abrir `/lesson/logica-de-programacao`; ler dois blocos;
errar a questão de seleção (energia 9); aprovar; continuar; recarregar; conferir a retomada depois da
questão, com a resposta no histórico e energia 9; terminar a história; chegar ao resultado. Restaurar o
conteúdo original da estrela.
**Approval condition:** Fluxo completo sem erro de console; `2xx` em `GET` da tentativa,
`PATCH …/continuation`, `POST …/incorrect-answers`, `POST …/approved-answers`, `POST …/completion` e
o `PUT` de recompensa existente.

### MV-02 — Botão de recomeçar no cabeçalho

**Criteria:** CA-37
**Tool / setup:** Playwright CLI, 1440×900 e 390×844; stack local e conteúdo preparado do Shared setup.
**Procedure:** Entrar com a conta de aluno; abrir `/lesson/logica-de-programacao`; avançar alguns
blocos; tocar em "Recomeçar história" e cancelar (a contagem não muda e o Server não é chamado);
tocar de novo e confirmar; recarregar a página; conferir o primeiro bloco, energia 10 e "0 de N";
no Mobile, medir a caixa do botão.
**Approval condition:** `DELETE` e `GET` da tentativa com `2xx`; depois de recarregar, a história
continua do início com energia 10; o botão tem pelo menos 44×44 px no Mobile. A captura registra o
resultado sem comparação com frame (D13).

### MV-03 — Rolagem, entrada dos blocos e ícones do rodapé

**Criteria:** CA-38, CA-39, CA-40
**Tool / setup:** Playwright CLI, 1440×900; stack local e conteúdo preparado do Shared setup.
**Procedure:** Entrar com a conta de aluno; abrir `/lesson/logica-de-programacao` e recomeçar a
história; conferir que o título não tem sombra com os primeiros blocos à vista; tocar em "Continuar" e
ler a opacidade e a transformação do último `article` aos ~50, ~250 e ~900 ms (e, com `reducedMotion: 'reduce'` no contexto, aos ~30, ~150 e ~300 ms); avançar até a
primeira questão, responder errado e conferir o ícone do rodapé; avançar o bastante para o histórico
passar da área e conferir a sombra sob o título.
**Approval condition:** sem sombra no início e com sombra depois da rolagem; o bloco novo vai de
opacidade 0 e 16 px abaixo para opacidade 1 sem deslocamento, e com movimento reduzido só a opacidade muda (transformação `none`); o rodapé mostra o ícone Lottie (um `svg`
com as formas da animação) e o console sem erros. A captura registra o resultado sem comparação com
frame (D14).

## Visual

D14 vale para todas as capturas desta seção (sombra do título só com rolagem, movimento de entrada, ícone do rodapé em Lottie no estado final).

D13 vale para as capturas desta seção que incluem o cabeçalho: o botão "Recomeçar história" é desvio aceito nelas (sem frame), além dos desvios listados em cada VV.

### VV-01 — Leitura

**Criteria:** CA-15, CA-17, CA-30
**Reference / setup:** `Lição / História / Leitura sem destaque / Desktop` e `/ Mobile`; 1440×900 e
390×844; capturas de AV-09.
**Capture / comparison:** `get_frame_screenshot` de cada frame contra a captura Playwright do mesmo
estado e viewport.
**Approval condition:** Composição, hierarquia, medidas, espaçamentos, tipografia, cores, bordas,
ícones e estados iguais; desvios aceitos só D1 e D3 (Desktop) e D1 e D10 (Mobile).

### VV-02 — Questão sem escolha e com escolha

**Criteria:** CA-18, CA-30
**Reference / setup:** `Lição / História / Questão / sem seleção / …` e `… / alternativa selecionada / …`,
Desktop e Mobile; capturas de AV-09.
**Capture / comparison:** idem.
**Approval condition:** Iguais; desvios D1, D3, D9 e D11 (Desktop) e D1, D9, D10 e D11 (Mobile).

### VV-03 — Erro e nova escolha

**Criteria:** CA-18, CA-30
**Reference / setup:** `Lição / História / Questão / resposta incorreta / …` e `… / nova tentativa / …`,
Desktop e Mobile; capturas de AV-09.
**Capture / comparison:** idem.
**Approval condition:** Iguais; desvios D1, D2, D3, D9 e D11 (Desktop) e D1, D2, D9, D10 e D11 (Mobile).

### VV-04 — Resposta certa

**Criteria:** CA-18, CA-30
**Reference / setup:** `Lição / História / Questão / resposta correta / …`, Desktop e Mobile; capturas
de AV-09.
**Capture / comparison:** idem.
**Approval condition:** Iguais; desvios D1, D3, D9 e D11 (Desktop) e D1, D9, D10 e D11 (Mobile).

### VV-05 — Consulta no histórico

**Criteria:** CA-20, CA-30
**Reference / setup:** `Lição / História / Questão / consulta no histórico / …`, Desktop e Mobile;
capturas de AV-09 e MV-01.
**Capture / comparison:** idem.
**Approval condition:** Iguais; desvios D1, D3, D4, D7, D9 e D11 (Desktop) e D1, D4, D7, D9, D10 e D11 (Mobile).

### VV-06 — Energia esgotada

**Criteria:** CA-21, CA-30
**Reference / setup:** `Lição / História / Diálogo de energia esgotada / Desktop`; capturas de AV-09 em
1440×900 e 390×844.
**Capture / comparison:** frame contra a captura Desktop; captura Mobile conferida contra o mesmo frame
refluído.
**Approval condition:** Desktop igual ao frame (desvios D1 e D3); Mobile sem rolagem horizontal, com
a mesma ordem, textos e botões em alvos de 44 px (D6 e D10).

### VV-07 — Destaque (só Doop)

**Criteria:** CA-28
**Reference / setup:** `Lição / História / Leitura com destaque / …` e `… / Leitura após destaque / …`,
Desktop e Mobile, lidos por `get_frame`.
**Capture / comparison:** a View de `StoryHighlight` e o histórico depois do destaque são conferidos
contra a estrutura e os tokens dos frames; sem captura de runtime, porque nenhum conteúdo liga o
destaque (D7).
**Approval condition:** Estrutura e tokens da View correspondem aos frames; a captura de runtime fica
registrada como adiada para #614.

# Documentation alignment and revision history

## Alinhamento documental

- `documentation/design.md`: linhas novas na tabela da seção 10 para os tokens de tom da história
  (no mapa de paths).
- `documentation/architecture.md`: conflito registrado em DT-11 (descrição por PostgREST contra o
  código em Drizzle), sem correção nesta entrega.
- `documentation/tooling.md`: sem mudança (Q16 B); a forma nova do `check:web-quality` chega pela
  mudança de tooling separada.
- PRD da página de lição e registro de revisão de design: sem mudança nesta entrega; RF-14/CA-37 vêm de pedido direto, e o requisito no PRD e o frame Doop do botão ficam como pendência para os fluxos `create-prd` e `design` (D13).
- Revisão 4: o Doop não ganha frame nem animação para a sombra só com rolagem, a entrada dos blocos e os Lottie do rodapé (D14); pendência do fluxo `design`. `design.md` e o PRD seguem sem mudança.
- Depois desta entrega, a Spec de #614 pode ser retomada sobre o modelo de sequência e destaque.

## Rule Pack

`documentation/rules/core-package-rules.md`, `domain-objects-testing-rules.md`,
`use-cases-testing-rules.md`, `validation-layer-rules.md`, `database-rules.md`,
`server-application-rules.md`, `rest-layer-rules.md`, `handlers-testing-rules.md`,
`server-routes-testing-rules.md`, `rpc-layer-rules.md`, `ui-layer-rules.md`,
`widget-tests-rules.md`, `web-app-routes-testing-rules.md`, `web-application-rules.md`,
`backoffice-application-rules.md`, `code-conventions-rules.md`.

## Histórico de revisões

| Revisão | Data | Mudança |
| ------- | ---- | ------- |
| 1 | 2026-12-14 | Criação a partir da Issue #720, do PRD da página de lição (2026-11-14), do registro de revisão de design e das decisões Q1–Q16, com a revisão de design em cinco seções aprovada pelo usuário. |
| 1 | 2026-12-14 | Spec Reviewer sobre a revisão 1: um finding bloqueante e cinco não bloqueantes, todos verificados no código e resolvidos na mesma revisão. Ownership no repositório (filtro e autorização pela conta verificada, como em `DrizzleNotesRepository`); conversão da resposta no Core (`StoryAttempt.serializeAnswer`), usada pelos dois serviços; mapper com `toDrizzle`; erro próprio para conflito de `version` (`StoryAttemptVersionConflictError`); travas da seleção só no estado local de `useSelectionQuestion`; `QuizStage/` declarado como pasta de agrupamento importada só pelos `index.tsx`. Também foi registrada a base de `check:test-integrity` do teste Playwright. Resultado do mesmo Reviewer após as correções: `clear`. |
| 1 | 2026-12-14 | Aprovada pelo usuário e passada para `open`. |
| 2 | 2026-12-15 | Decisões do usuário após os reviews da implementação: CA-15 passa a "2 de N" (Q17); títulos também em `default` e `alert` (Q8); sem o botão flutuante de feedback na página da história (Q18); divergências D8–D12 aceitas (D11 e D12 registradas após o Visual Reviewer) e os arquivos criados ou alterados nos reviews entram no mapa (Q19). Ajustes do Spec Reviewer: CA-36 para Q18, CA-17 reescrito, planeta nulo em CA-33, limite conhecido em CA-25, matriz estrutural e desvios por linha. |
| 3 | 2026-12-15 | Pedido do usuário depois da implementação: botão "Recomeçar história" no cabeçalho da lição com confirmação (Q20, RF-14, CA-37, divergência D13 sem frame). Entram os arquivos já contratados de `Lesson/index.tsx`, `LessonPageView.tsx` e `LessonHeader/`, os testes de AV-08 e AV-09, o MV-02, e seis paths novos: `LessonHeader/RestartStoryButton/` (alias, View e teste) e `LessonHeader/EnergyCounter/` (alias, View e teste; extraído do cabeçalho só para o limite de complexidade, fora de Q20). |
| 4 | 2026-12-15 | Aprovada pelo usuário e devolvida a `in_progress`. Spec Reviewer sobre a revisão 4: `clear`, sem bloqueios; quatro itens não bloqueantes resolvidos (D14 nas duas linhas de VV-01 e no alcance "VV-01 a VV-07"; passo de movimento reduzido em MV-03; assinatura de `useStoryHistory` com `userAnswer`). Pedidos do usuário depois da implementação da revisão 3: sombra do título só com rolagem (Q22), entrada animada dos blocos (Q23), ícones Lottie `feedback-success` e `feedback-danger` no rodapé de feedback, uma reprodução (Q24), e correção do `<li>` aninhado no banco do arrastar e soltar (Q25); RF-15, CA-38 a CA-41, MV-03 e divergência D14 (sem frame). O histórico começando sob o título (Q21) já estava na revisão 3. Entram no mapa os dois JSON e as duas linhas de `Animation`; as demais mudanças são de contrato de linhas já mapeadas. |
