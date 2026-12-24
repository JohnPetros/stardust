---
title: Questões e exemplos de programação em blocos na história
status: completed
revision: 8
source:
  - type: issue
    ref: https://github.com/JohnPetros/stardust/issues/729
  - type: prd
    ref: documentation/prds/lesson/block-programming-prd.md
    revision: last_updated_at 2026-12-19
    requirements: [RP-01, RP-02, RP-03, RP-04, RP-05, RP-06, RP-07, RP-08, RP-09, RP-10]
    journeys: [JN-01, JN-02, JN-03, JN-04, JN-05, JN-06, JN-07]
  - type: prd
    ref: documentation/prds/lesson/visual-blocks-prd.md
    revision: last_updated_at 2026-12-16
    requirements: [RP-05, RP-08]
    journeys: [JN-03, JN-07]
  - type: direct-request
    ref: Decisões de grilling Q1–Q9 e revisão de design em cinco seções, aprovadas nesta task em 2026-12-21
scope:
  - packages/core/src/global
  - packages/core/src/lesson
  - packages/lsp/src
  - packages/validation/src/modules/lesson
  - apps/server
  - apps/web
  - apps/backoffice/src
  - packages/studio/public/projects/story
  - scripts
  - documentation/architecture.md
  - documentation/infrastructure.md
  - documentation/tooling.md
last_updated_at: 2026-12-22
---

# Context and scope

## Resultado

O aluno encontra, dentro da história de uma estrela, exemplos e questões montados com blocos. Os
exemplos ficam no histórico, somente leitura, e podem ser executados quando a história permite. As
questões de montagem avaliam a estrutura da montagem. As questões de execução executam o programa em
Delégua e avaliam a saída, com uma cena que reage ao programa. A montagem em andamento acompanha a
tentativa e a conta. A verificação consome energia só quando a resposta é avaliada como incorreta.

## Dentro do escopo

- Catálogo de 28 blocos em sete categorias: Mensagens, Texto, Variáveis, Números e operações, Lógica
  e comparações, Condições e repetições, e Listas.
- Exemplo de montagem e exemplo executável, como bloco de texto do tipo `blocks`.
- Questão de montagem (`block-assembly`) e questão de execução (`block-execution`).
- Banco de blocos por atividade, com limites por bloco e campos fixos.
- Abas Blocos e Código, com o Delégua gerado somente para leitura.
- Executar e Saída.
- Verificação determinística, orientação para blocos soltos, erro do programa e falha técnica.
- Restaurar a montagem inicial.
- Rascunho salvo por questão na tentativa.
- Cena de imagem ou Lottie que reage às saídas do programa.
- Consulta da montagem aprovada no histórico.
- Resumo somente leitura dos novos conteúdos no Studio (Backoffice).
- Conteúdo de demonstração no seed local e no de staging, com um Lottie provisório.

## Fora do escopo

- Blocos de Funções e de Dicionários do catálogo do PRD (RP-03, parte de funções). A issue limita o
  catálogo a sete categorias.
- Criar ou editar exemplos e questões de blocos no Studio. Ele só move, remove e mostra um resumo.
- Reavaliação da resposta no Server e avaliação por modelo. O Server continua confiando no veredito do
  cliente, como define `interactive-stories` (DT-05 daquela Spec).
- Editar o Delégua gerado ou converter código em blocos (RP-04).
- Blocos fora da história, por exemplo nos desafios.
- Editor de animações e comandos de animação para o aluno.
- Conteúdo de produção. Nenhuma história de produção recebe blocos nesta entrega.
- XP, StarCoins, sequência e demais recompensas, que seguem as regras atuais da conclusão da história.
- Questões intercaladas entre os textos. `StorySequence.createFromContent` continua pondo todos os
  textos antes de todas as questões.
- Alterar o texto da issue #729 no GitHub.

## Classificação

Modo **full**:
- uma dependência nova na Web (`blockly`);
- conteúdo persistido novo, lido por três apps;
- migration nova em `story_attempts`;
- uma rota nova de escrita, com regra de concorrência própria;
- mudança no interpretador Delégua;
- arquivos novos no storage de staging.

## Decisões de grilling registradas

| ID | Decisão |
| --- | --- |
| Q1 A | `blockly` v13 entra só em `apps/web`, carregado apenas no cliente, sob um hook próprio. `documentation/infrastructure.md` registra a dependência. |
| Q2 A | Exemplos são o tipo de bloco de texto `blocks` em `stars.texts`. Questões são os tipos `block-assembly` e `block-execution` em `stars.questions`, depois dos textos. O Studio mostra resumos somente leitura dos dois (mover e remover) e para de quebrar ao abrir questões desses tipos. |
| Q3 A | Coluna nova `story_attempts.block_drafts` (`jsonb`, chave pela posição da questão). Rota própria para salvar, sem incrementar a versão (vale a última escrita). Recomeçar e concluir apagam a linha e, com ela, os rascunhos. O isolamento por conta vem da leitura atual da tentativa pelo usuário autenticado. |
| Q4 A | A resposta aprovada ganha o formato `{ assembly }`, com schema próprio e limite de tamanho. |
| Q5 A | O widget de blocos possui as ações do cabeçalho da atividade (Restaurar, Executar e Verificar resposta). Ao verificar, ele trava a montagem, executa quando a questão pede, põe `{ assembly }` ou `{ assembly, outputs, hasProgramError }` na resposta do aluno e aciona a verificação síncrona da página. A entidade do Core compara com as soluções aceitas. Aprovação, reprovação e banner do rodapé seguem os fluxos atuais. |
| Q6 A | Os eventos da cena são as saídas do programa. A questão define as reações (qualquer saída ou saída igual a um valor). Uma reação toca um trecho do Lottie ou troca a imagem, e pode mostrar o valor. O Lottie ganha a ação de tocar um trecho; o interpretador não muda para isso. |
| Q7 A | Um limite de passos de repetição encerra o programa com erro do programa, com a mensagem "O programa repetiu passos demais e foi interrompido" no bloco que repetia. Em Executar não custa nada; em Verificar conta como resposta incorreta e custa 1 de energia. |
| Q8 A | A atividade define em ordem os valores das entradas de `leia`. Executar e Verificar usam esses valores, e a Saída mostra "pergunta → valor". |
| Q9 A | Demonstração em `logica-de-programacao`: dois exemplos entre os textos e uma questão de montagem e uma de execução depois deles. Cena reativa com um Lottie provisório novo em `packages/studio/public/projects/story/`, enviado pelos scripts atuais de assets do seed local e de staging. A Web desenha o valor da saída sobre ele. Só seed local e staging; produção não muda. |
| Premissa aceita | Posições de listas e de letras em textos começam em 0, como em Delégua. |
| Revisão de design | Seções 1 a 5 aprovadas em 2026-12-21. A seção 2a fixou o Core como dono do catálogo, do gerador de Delégua, do mapa de linhas para blocos e do avaliador. A seção 4 aprovou a divergência D20 (geometria do renderizador do Blockly). |

# Implementation Contract

## Requisitos funcionais

| RF | Requisito | Origem |
| --- | --- | --- |
| RF-01 | O conteúdo da história aceita exemplos `blocks` com montagem, descrição, indicação de executável e entradas, e rejeita dados inválidos. | RP-01, Q2 |
| RF-02 | O conteúdo aceita questões `block-assembly` e `block-execution` com atividade, soluções aceitas, explicações de feedback, cena opcional e, na execução, entradas, e rejeita dados inválidos. | RP-01, RP-02, RP-06, RP-10, Q2, Q6, Q8 |
| RF-03 | O Core gera o Delégua de cada um dos 28 blocos, liga cada linha ao bloco que a gerou, detecta blocos soltos, conta os blocos por tipo e compara montagens equivalentes. | RP-02, RP-03, RP-04, RP-06 |
| RF-04 | A atividade oferece só os blocos da questão, agrupados por categoria, com limite por bloco e campos fixos, em Desktop e Mobile, por mouse, toque e teclado. | RP-02, RP-10 |
| RF-05 | As abas Blocos e Código mostram a mesma montagem; o código é somente leitura e alternar abas não altera nada. | RP-04 |
| RF-06 | Executar roda a montagem atual com as entradas da atividade, sem avaliar nem custar energia, e mostra a saída ou o erro na Saída. | RP-05, Q7, Q8 |
| RF-07 | Verificar resposta avalia a montagem atual de forma determinística: estrutura na questão de montagem, saída de uma execução nova na questão de execução. | RP-06, Q5 |
| RF-08 | Só uma resposta avaliada como incorreta custa energia; blocos soltos geram orientação e falha técnica gera aviso, ambos sem custo; o erro do programa durante a verificação conta como incorreta. | RP-07, Q7 |
| RF-09 | Aprovada a resposta, a montagem fica bloqueada, a questão de execução mantém Executar e o histórico mostra exatamente a montagem aprovada. | RP-06, JN-07 |
| RF-10 | Restaurar volta à montagem inicial, com confirmação quando há alterações, sem mexer na energia. | RP-08, JN-05 |
| RF-11 | A montagem em andamento é salva na tentativa da conta e retomada em outra sessão ou dispositivo; falha ao salvar avisa e permite tentar de novo; recomeçar e concluir a apagam. | RP-09, JN-06, Q3 |
| RF-12 | A resposta aprovada de uma questão de blocos é guardada como `{ assembly }`, com limite de tamanho. | Q4 |
| RF-13 | A cena da questão reage às saídas de cada execução segundo as reações da questão, recomeça a cada execução, respeita movimento reduzido e, se falhar ao carregar, bloqueia a verificação sem custo e oferece nova tentativa. | RP-10, RP-05 e RP-08 de `visual-blocks-prd.md`, JN-07 de `visual-blocks-prd.md`, Q6 |
| RF-14 | Os exemplos aparecem no histórico, somente leitura e sem cena; o executável oferece Executar e Saída, sem falar com o Server. | RP-01, RP-05, RP-10, JN-01, JN-02 |
| RF-15 | `LspProvider.run` aceita entradas definidas e um limite de passos, sem mudar o comportamento dos chamadores atuais. | Q7, Q8 |
| RF-16 | O Studio preserva exemplos e questões de blocos ao salvar, mostra um resumo somente leitura e permite só mover e remover. | Q2 |
| RF-17 | O seed local e o de staging trazem a demonstração em `logica-de-programacao`, com o Lottie provisório no storage correspondente. | Q9 |
| RF-18 | A rota da lição continua dentro dos mínimos de qualidade web. | `documentation/tooling.md`, "Qualidade web" |

## Critérios de aceitação

| CA | RF | Given | When | Then | Expected evidence |
| --- | --- | --- | --- | --- | --- |
| CA-01 | RF-01 | Bloco `blocks` com descrição, montagem válida, `isRunnable` verdadeiro e duas entradas | `TextBlock.create(dto)` e `.dto`; também `setTitle` e a cópia interna | Os dados de blocos são preservados; `isBlocks` verdadeiro; `canHaveAudio` falso; sem entradas, `inputs` não aparece no DTO | AV-01 |
| CA-02 | RF-01 | Bloco `blocks` sem dados de blocos, com descrição vazia ou com `picture`, `isRunnable` de topo, `audio` ou `lottie`; dados de blocos em outro tipo; montagem inválida | `TextBlock.create(dto)` | `ValidationError` em cada caso | AV-01 |
| CA-03 | RF-01 | Conta God e uma estrela | `PUT /lesson/text-blocks/star/:starId` com um bloco `blocks` válido; depois com cada caso inválido de CA-02 | `200` e `stars.texts` com os mesmos dados; `400` em cada inválido, sem mudar `stars.texts` | AV-05 |
| CA-04 | RF-02 | DTO de cada tipo novo de questão, completo | `BlockAssemblyQuestion.create(dto)` e `BlockExecutionQuestion.create(dto)` com `.dto`; pelas rotas, `QuestionFactory.produce(dto)` | Produz a entidade do tipo certo e devolve o DTO igual ao recebido | AV-02, AV-05 |
| CA-05 | RF-02 | Questão de blocos sem solução aceita; solução ou montagem inicial com bloco fora do banco ou acima do limite; feedback vazio; questão de execução sem saída aceita ou sem `feedback.programError`; reação em questão de montagem; reação incompatível com o tipo da cena | `create(dto)` da entidade | `ValidationError` em cada caso | AV-02 |
| CA-06 | RF-02 | Conta God | `PUT /lesson/questions/star/:starId` com uma questão de cada tipo novo e depois `GET` das questões | `200`; `stars.questions` e a leitura devolvem os mesmos dados; um DTO inválido de CA-05 dá `400` sem mudar nada | AV-05 |
| CA-07 | RF-03 | Uma montagem por bloco do catálogo, com campos e encaixes preenchidos | `BlockProgram.create(assembly).code` | O código de cada bloco segue a tabela de "Catálogo de blocos", uma instrução por linha, corpo indentado com quatro espaços, texto com `"` e `\` escapados, encaixe vazio como `nulo` | AV-01 |
| CA-08 | RF-03 | O código gerado de cada um dos 28 blocos, em programas mínimos válidos | Executado pelo `DeleguaProvedorLsp` real | Executa sem erro e com a saída esperada, inclusive posições a partir de 0 em listas e textos | AV-04 |
| CA-09 | RF-03 | Programa com um `se` contendo dois blocos e um `enquanto` | `getBlockIdAtLine(n)` para cada linha, e para uma linha inexistente | Cada linha devolve o id do bloco que a gerou; a linha de fechamento `}` devolve o bloco que a abriu; linha inexistente devolve `null` | AV-01 |
| CA-10 | RF-03 | Montagens com uma pilha, com duas pilhas e vazia | `hasLooseBlocks` e `isEmpty` | Uma pilha: sem soltos; duas ou mais: com soltos; nenhuma: vazia | AV-01 |
| CA-11 | RF-03 | Duas montagens iguais exceto ids, posições `x`/`y`, `lockedFields` e `isLocked`; e duas que diferem em ordem, campo, encaixe ou operador | `isEquivalentTo` | Verdadeiro no primeiro caso, falso em cada diferença | AV-01 |
| CA-12 | RF-04 | Atividade com `create-variable` limitado a 2 e `number` sem limite, e montagem com 2 `create-variable` | `remainingCount(type, assembly)` e `isWithinLimits` | `create-variable` 0, `number` `null`; dentro do limite; com 3 fica fora | AV-01 |
| CA-13 | RF-04 | Questão em montagem, Desktop 1440×900 e Mobile 390×844 | O aluno abre a questão | O banco mostra só os blocos da atividade, agrupados por categoria, com `×N` quando há limite; no Mobile, trilho de categorias e painel sobreposto; campos fixos com cadeado não editam; blocos travados não movem nem saem | AV-07, AV-08, VV-02 |
| CA-14 | RF-04 | Um bloco com limite usado até o fim | O aluno tenta arrastar outro | O bloco do banco fica indisponível, com `aria-disabled="true"` e nome acessível terminado em "esgotado"; nenhum bloco novo entra | AV-07, AV-08, VV-02 |
| CA-15 | RF-04 | Questão em montagem | O aluno monta, move, liga, desliga e apaga blocos só com o teclado | As operações funcionam pela navegação de teclado do Blockly v13, com foco visível; Enter dentro da área de blocos não aciona o rodapé | AV-07, AV-08 |
| CA-16 | RF-04 | Mobile 390×844, nomes e valores mais largos que o bloco | A montagem é exibida | O texto é cortado com reticências dentro do bloco; o nome acessível do bloco traz o texto completo; a aba Código mostra o texto completo; sem rolagem horizontal da página | AV-07, AV-08, VV-02 |
| CA-17 | RF-05 | Montagem com blocos | O aluno alterna Blocos e Código, inclusive durante uma execução | A aba Código mostra o `code` do Core em leitura, sem cadeado na aba; a montagem não muda; as abas funcionam com a montagem travada | AV-07, AV-08, VV-07 |
| CA-18 | RF-06 | Questão de execução e exemplo executável | O aluno aciona Executar | A montagem trava durante a execução; a Saída mostra as saídas em ordem (com mais de 200 linhas, só as últimas 200, depois de um aviso; o erro continua na primeira linha e a cena recebe todas); nenhuma escrita vai ao Server; a energia não muda; ao terminar, Executar e a edição voltam | AV-07, AV-08, MV-01, VV-05 |
| CA-19 | RF-06 | Programa com `leia` e a atividade com as entradas `["Ana"]` | Executar | `leia` recebe "Ana"; a Saída mostra `<pergunta> → Ana` antes das saídas seguintes; sem entrada definida para um `leia`, ele recebe texto vazio | AV-04, AV-07 |
| CA-20 | RF-06 | Programa com erro em Delégua (por exemplo, variável inexistente) | Executar | A Saída mostra o erro, com o nome do bloco antes da mensagem; o bloco da linha do erro fica com o contorno de erro; nenhuma energia é gasta | AV-04, AV-07, AV-08, VV-05 |
| CA-21 | RF-06, RF-08 | `enquanto verdadeiro` sem saída | Executar e, em outra tentativa, Verificar resposta | O programa para com "O programa repetiu passos demais e foi interrompido", marcando o bloco `while`. Em Executar não custa nada. Em Verificar conta como erro do programa: resposta incorreta, `feedback.programError` e menos 1 de energia | AV-04, AV-07, AV-08 |
| CA-22 | RF-07 | Questão de montagem com duas soluções aceitas | Verificar com uma montagem equivalente à segunda | Aprovada; `POST approved-answers` com `{ assembly }`; banner de acerto com `feedback.approved`; status "Resposta aprovada" no cabeçalho da atividade | AV-02, AV-07, AV-08, MV-01, VV-04 |
| CA-23 | RF-07 | Questão de montagem | Verificar com uma montagem não equivalente | Reprovada; `POST incorrect-answers`; menos 1 de energia; banner de erro com título "Resposta incorreta", `feedback.incorrect` e "A nave perdeu 1 de energia."; status "Resposta incorreta" | AV-02, AV-07, AV-08, VV-04 |
| CA-24 | RF-07 | Questão de execução com entradas e saídas aceitas `[["45"]]`, e uma saída antiga na Saída | Verificar resposta | A montagem trava, a cena volta ao início e o programa roda de novo; a resposta leva as saídas desta execução; com `["45"]` aprova, com outra saída reprova | AV-02, AV-07, AV-08, MV-01, VV-03, VV-04 |
| CA-25 | RF-07 | Uma verificação em andamento | O aluno tenta editar, restaurar, executar ou verificar de novo | Edição, Restaurar, Executar e Verificar ficam bloqueados até o resultado; as abas continuam disponíveis | AV-07, VV-03 |
| CA-26 | RF-08 | Montagem com mais de uma pilha | Verificar resposta | Nenhuma avaliação e nenhuma escrita; o cabeçalho mostra a orientação "Encaixe os blocos soltos na sequência principal antes de verificar"; os blocos soltos ficam destacados; a energia não muda | AV-07, AV-08, VV-02 |
| CA-27 | RF-08 | O runtime do Blockly ou do Delégua lança algo que não é erro do programa, ou o Core não consegue gerar o código | Executar ou Verificar resposta | O cabeçalho mostra "Não foi possível verificar. A nave não perdeu energia." (em Executar, "Não foi possível executar."); nenhuma escrita; a energia não muda; Verificar resposta volta habilitado para nova tentativa | AV-07, AV-08, VV-06 |
| CA-28 | RF-08 | Banner de erro visível depois de uma resposta incorreta | O aluno edita, executa e restaura; depois aciona Tentar novamente no rodapé | Edição, Executar e Restaurar funcionam; Verificar fica desabilitado; Tentar novamente fecha o banner, volta o rodapé padrão e reabilita Verificar, mantendo a montagem | AV-07, AV-08 |
| CA-29 | RF-08 | Montagem vazia | O aluno olha o cabeçalho | Verificar resposta está desabilitado | AV-07 |
| CA-30 | RF-09 | Questão aprovada | O aluno tenta editar, e na questão de execução aciona Executar | A montagem é somente leitura e o banco some; Restaurar e Verificar ficam desabilitados; Executar repete o programa aprovado sem escrita e sem custo | AV-07, AV-08, VV-04 |
| CA-31 | RF-09, RF-12 | Questão de blocos aprovada e a leitura continuou | O histórico renderiza, inclusive depois de recarregar | Mostra a montagem de `getApprovedAnswer(posição).assembly`, na largura do histórico, só com as abas e "Resposta aprovada", sem Executar, banco ou cena | AV-07, AV-08, MV-01, VV-07 |
| CA-32 | RF-10 | Montagem diferente da inicial | Restaurar; depois Cancelar; depois Restaurar e Confirmar | Abre a confirmação do `AlertDialog` explicando que as alterações serão descartadas; Cancelar mantém a montagem; Confirmar volta à inicial e salva o rascunho; a energia não muda; montagem igual à inicial restaura sem confirmação | AV-07, AV-08, VV-07 |
| CA-33 | RF-11 | Questão de blocos atual, não aprovada | O aluno altera a montagem e para por 1 s; ou sai da questão | `PUT /lesson/attempts/star/:starId/block-drafts/:questionPosition` com a montagem, uma vez por pausa; ao sair, a última montagem não salva é enviada | AV-07, AV-08 |
| CA-34 | RF-11 | Rascunho salvo | O aluno recarrega a página ou abre em outro dispositivo com a mesma conta | O `GET` da tentativa traz `blockDrafts`; a questão abre com o rascunho; sem rascunho, abre com a montagem inicial | AV-05, AV-08, MV-01 |
| CA-35 | RF-11 | Uma gravação de rascunho falha | O aluno vê o aviso e aciona Tentar novamente | O cabeçalho mostra "Não foi possível salvar seu progresso" com Tentar novamente; a montagem continua na página e editável; a nova tentativa repete a última gravação e o aviso some no sucesso; nenhum texto diz que o trabalho está em outro dispositivo | AV-07, AV-08, VV-06 |
| CA-36 | RF-11 | Rota de rascunho | `PUT` válido na questão atual; na questão já aprovada; numa posição que não é a atual ou não é de blocos; sem tentativa; montagem inválida ou acima do limite; sem sessão | `204`, gravando só a chave da posição e sem mudar `version`; `409`; `409`; `404`; `400`; `401` | AV-03, AV-05, AV-06 |
| CA-37 | RF-11 | Duas contas com tentativa na mesma estrela | A conta B grava um rascunho | O rascunho de A não muda e não aparece para B; a gravação de B só vale para a tentativa de B | AV-05 |
| CA-38 | RF-11 | Tentativa com rascunhos | Recomeçar história; em outra tentativa, concluir a história | A tentativa nova começa sem rascunhos | AV-05 |
| CA-39 | RF-11 | Rascunho gravado durante uma resposta aprovada concorrente | As duas escritas terminam | A gravação do rascunho não muda a versão nem gera `409` para a resposta; `replace` não sobrescreve `block_drafts` | AV-05 |
| CA-40 | RF-12 | Questão de blocos atual | `POST approved-answers` com `{ answer: { assembly } }` válido; e com montagem acima de 200 blocos ou de 64 KB | `200` com a resposta guardada igual; `400` sem mudar a tentativa | AV-03, AV-05 |
| CA-41 | RF-13 | Questão de execução com cena Lottie e reações `any-output` e `{ output: "45" }` | Executar com saídas `["10", "45"]`; e Executar de novo | Os trechos das reações tocam na ordem das saídas, cada um depois do anterior; a cena mostra o último valor quando a reação pede; uma execução nova volta a cena ao início antes de reagir | AV-01, AV-07, AV-08, MV-01, VV-05 |
| CA-42 | RF-13 | Preferência por movimento reduzido | A cena reage | Mostra só o quadro final da última reação, sem animação | AV-07, AV-08 |
| CA-43 | RF-13 | O arquivo da cena falha ao carregar | A questão de execução é exibida | A cena mostra "Não foi possível carregar a cena", a descrição e Tentar novamente; Verificar resposta fica desabilitado com o aviso "A verificação aguarda a cena. A nave não perdeu energia."; Executar continua; nenhuma energia é gasta; Tentar novamente pede o arquivo de novo e, com sucesso, libera Verificar | AV-07, AV-08, VV-06 |
| CA-44 | RF-13 | Questão com cena | Leitor de tela percorre a atividade | A cena tem papel de imagem com a descrição como nome; o valor mostrado e o resultado são anunciados em região `polite`; a legenda é texto visível | AV-07 |
| CA-45 | RF-14 | Exemplo de montagem e exemplo executável no histórico | O aluno chega a eles | Aparecem na largura do histórico, sem destaque e sem cena, somente leitura, com as abas; o executável tem Executar com contorno e Saída; Continuar continua sendo a única ação principal; nenhuma escrita vai ao Server ao executar | AV-07, AV-08, MV-01, VV-01 |
| CA-46 | RF-15 | Chamadores atuais de `run(code)` | Executam código sem opções | Saídas, erro e linha do erro iguais aos de antes; sem limite de passos | AV-04 |
| CA-47 | RF-16 | Estrela com um `blocks` e textos comuns | O admin edita outro texto, move e remove o `blocks` e salva | O `PUT` leva o `blocks` com os mesmos dados enquanto existir; o card mostra etiqueta `blocks`, descrição, executável, número de blocos e de entradas e "Este bloco só pode ser movido ou removido."; `blocks` não aparece nos botões de adicionar; a prévia mostra a descrição | AV-09, MV-02 |
| CA-48 | RF-16 | Estrela com uma questão de cada tipo novo | O admin abre o quiz, seleciona cada uma, reordena e salva | A página abre sem erro; a lista mostra "Montagem com blocos" e "Execução com blocos"; o editor mostra o resumo (tipo, enunciado, blocos do banco com limites, número de soluções aceitas e, na execução, entradas, cena e número de reações) e "Esta questão só pode ser movida ou removida."; o banco não oferece os tipos novos; o `PUT` leva as questões com os mesmos dados | AV-09, MV-02 |
| CA-49 | RF-17 | MinIO e banco locais | `db:seed` e `storage:seed` | `logica-de-programacao` tem sete textos, com `blocks` nas posições 4 e 6 (ambas executáveis), e as questões `block-assembly` e `block-execution` nas posições 7 e 8; `lotties/story/provisional-ship-panel.json` tem leitura pública | MV-01 |
| CA-50 | RF-17 | Catálogo com Lottie de cena em questões | `buildStagingUploadPlan` | O plano inclui os Lotties de `stars[].questions[].scene` com `kind: 'lottie'`, além dos de texto, um item por arquivo distinto, em `lotties/story/`; nome inválido, arquivo ausente, JSON inválido ou sem `layers` recusam o plano antes de qualquer envio | AV-10 |
| CA-51 | RF-18 | Rota `lesson` em build de produção | `check:web-quality` antes da primeira edição e no fim | Cada métrica de cada preset atinge o mínimo na medição final; o Blockly não entra no carregamento de uma página sem blocos | AV-12 |
| CA-52 | RF-04, RF-05, RF-06, RF-07, RF-08, RF-09, RF-10, RF-11, RF-13, RF-14 | Os 44 frames da matriz visual | Capturas Playwright nos mesmos estados, 1440×900 e 390×844 | Composição, hierarquia, dimensões, tipografia, cores, bordas, ícones e estados iguais aos frames, só com as divergências aprovadas | VV-01–VV-08 |

## Design Contract

Fonte visual canônica: canvas Doop `StarDust` (https://doop.design/c/iTvx3bvEsu), página `📖 Lição`,
seções `Lição · História` e `Lição · Programação em blocos`. Registro de revisão:
[`documentation/design-reviews/lesson/block-programming-prd.md`](../../../design-reviews/lesson/block-programming-prd.md),
com `verdict: pass` e `prd_last_updated_at: 2026-12-19`. Os 46 frames abaixo foram conferidos com o
`updated_at` atual em 2026-12-21. Builders e reviewers inspecionam frames, componentes e tokens pelo
Doop MCP; esta Spec não copia medidas nem tokens.

Componentes do canvas e seus correspondentes na Web:

- `BlockWorkspace` (`kind`, `mode`, `status`, `bank`, `output`, `size`) → widget `BlockWorkspace`.
- `BlockPiece` e `CodeBlock` (`tone`, `state`, `lock`, `limit`) → blocos do Blockly com o tema e as
  constantes do renderizador de `blockTheme.ts`.
- `EditorTabs` → abas do `BlockWorkspace`.
- `TerminalOutput` → `Console` (componente global já usado no playground e nos desafios; D28).
- `SceneCard` (`state: idle | reacting | failed`) → `BlockSceneCard`.
- `AlertDialog` → `AlertDialog` global.
- `FeedbackFooter` e `LessonFooter` → `StoryFooter`, já existente.
- `LessonHeader`, `PageHeading` e `StoryBlock` → widgets atuais, sem mudança de aparência.

### Matriz de referências visuais

Todos os frames estão na página `📖 Lição`. Os de programação têm o prefixo
`Lição / História / Programação em blocos /`, omitido na tabela. A rota é sempre `/lesson/[starSlug]`.

| Surface / route | State / viewport | Doop page / frame / components | CA / VV | Allowed deviations |
| --- | --- | --- | --- | --- |
| Exemplo no histórico | Montagem, 1440×900 | `exemplo de montagem / Desktop` / `BlockWorkspace kind=example`, `StoryBlock` | CA-45 / VV-01 | D1, D3, D20, D24 |
| idem | Montagem, 390×844 | `exemplo de montagem / Mobile` | CA-45 / VV-01 | D1, D10, D20, D24 |
| idem | Executável antes de executar, 1440×900 | `exemplo executável · antes de executar / Desktop` / `BlockWorkspace kind=example-run`, `TerminalOutput` | CA-45 / VV-01 | D1, D3, D20, D24, D28 |
| idem | Executável antes de executar, 390×844 | `exemplo executável · antes de executar / Mobile` | CA-45 / VV-01 | D1, D10, D20, D24, D28 |
| idem | Executável executado, 1440×900 | `exemplo executável · executado / Desktop` | CA-18, CA-45 / VV-01 | D1, D3, D20, D24, D28 |
| idem | Executável executado, 390×844 | `exemplo executável · executado / Mobile` | CA-18, CA-45 / VV-01 | D1, D10, D20, D24, D28 |
| Questão de montagem | Em andamento, 1440×900 | `montagem · em andamento / Desktop` / `BlockWorkspace mode=assemble`, `SceneCard`, `LessonFooter` | CA-13 / VV-02 | D1, D3, D20, D24 |
| idem | Em andamento, 390×844 | `montagem · em andamento / Mobile` | CA-13 / VV-02 | D1, D10, D20, D24, D25 |
| idem | Banco aberto, 390×844 | `montagem · banco de blocos aberto / Mobile` | CA-13 / VV-02 | D1, D10, D20, D24, D25 |
| idem | Textos longos, 390×844 | `montagem · textos longos / Mobile` | CA-16 / VV-02 | D1, D10, D20, D23, D24, D25 |
| idem | Limites e campos fixos, 1440×900 | `montagem · limites e campos fixos / Desktop` / `BlockPiece lock, limit` | CA-13, CA-14 / VV-02 | D1, D3, D20, D24, D25 |
| idem | Limites e campos fixos, 390×844 | `montagem · limites e campos fixos / Mobile` | CA-13, CA-14 / VV-02 | D1, D10, D20, D24, D25 |
| idem | Blocos soltos, 1440×900 | `montagem · blocos soltos / Desktop` / `BlockPiece state=loose` | CA-26 / VV-02 | D1, D3, D20, D24 |
| idem | Blocos soltos, 390×844 | `montagem · blocos soltos / Mobile` | CA-26 / VV-02 | D1, D10, D20, D24, D25 |
| idem | Aprovada, 1440×900 | `montagem · aprovada / Desktop` / `FeedbackFooter tone=success` | CA-22, CA-30 / VV-04 | D1, D3, D20, D24 |
| idem | Aprovada, 390×844 | `montagem · aprovada / Mobile` | CA-22, CA-30 / VV-04 | D1, D10, D20, D24, D25 |
| idem | Reprovada, 1440×900 | `montagem · reprovada / Desktop` / `FeedbackFooter tone=danger` | CA-23 / VV-04 | D1, D3, D20, D24 |
| idem | Reprovada, 390×844 | `montagem · reprovada / Mobile` | CA-23 / VV-04 | D1, D10, D20, D24, D25 |
| idem | Falha ao salvar, 1440×900 | `montagem · falha ao salvar / Desktop` / `BlockWorkspace status=save` | CA-35 / VV-06 | D1, D3, D20, D24 |
| idem | Falha ao salvar, 390×844 | `montagem · falha ao salvar / Mobile` | CA-35 / VV-06 | D1, D10, D20, D24, D25 |
| Questão de execução | Executado, 1440×900 | `execução · executado / Desktop` / `BlockWorkspace mode=run`, `SceneCard`, `TerminalOutput` | CA-18 / VV-05 | D1, D3, D20, D24, D28 |
| idem | Executado, 390×844 | `execução · executado / Mobile` | CA-18 / VV-05 | D1, D10, D20, D24, D25, D28 |
| idem | Cena reagindo, 1440×900 | `questão de execução · cena reagindo / Desktop` / `SceneCard state=reacting` | CA-41 / VV-05 | D1, D3, D20, D24, D28 |
| idem | Cena reagindo, 390×844 | `questão de execução · cena reagindo / Mobile` | CA-41 / VV-05 | D1, D10, D20, D24, D25, D28 |
| idem | Erro do programa, 1440×900 | `execução · erro do programa / Desktop` / `BlockPiece state=error`, `TerminalOutput output=error` | CA-20 / VV-05 | D1, D3, D20, D24, D28 |
| idem | Erro do programa, 390×844 | `execução · erro do programa / Mobile` | CA-20 / VV-05 | D1, D10, D20, D24, D25, D28 |
| idem | Erro na verificação, 1440×900 | `execução · erro na verificação / Desktop` | CA-21 / VV-05 | D1, D3, D20, D24, D28 |
| idem | Erro na verificação, 390×844 | `execução · erro na verificação / Mobile` | CA-21 / VV-05 | D1, D10, D20, D24, D25, D28 |
| idem | Verificando, 1440×900 | `execução · verificando / Desktop` | CA-24, CA-25 / VV-03 | D1, D3, D20, D24, D28 |
| idem | Verificando, 390×844 | `execução · verificando / Mobile` | CA-24, CA-25 / VV-03 | D1, D10, D20, D24, D25, D28 |
| idem | Aprovada, 1440×900 | `execução · aprovada / Desktop` | CA-24, CA-30 / VV-04 | D1, D3, D20, D24, D28 |
| idem | Aprovada, 390×844 | `execução · aprovada / Mobile` | CA-24, CA-30 / VV-04 | D1, D10, D20, D24, D25, D28 |
| idem | Reprovada, 1440×900 | `execução · reprovada / Desktop` | CA-24 / VV-04 | D1, D3, D20, D24, D28 |
| idem | Reprovada, 390×844 | `execução · reprovada / Mobile` | CA-24 / VV-04 | D1, D10, D20, D24, D25, D28 |
| idem | Falha técnica, 1440×900 | `execução · falha técnica / Desktop` / `BlockWorkspace status=technical` | CA-27 / VV-06 | D1, D3, D20, D22, D24, D28 |
| idem | Falha técnica, 390×844 | `execução · falha técnica / Mobile` | CA-27 / VV-06 | D1, D10, D20, D22, D24, D25, D28 |
| idem | Aguardando a cena, 1440×900 | `questão aguardando a cena / Desktop` / `SceneCard state=failed`, `BlockWorkspace status=waiting` | CA-43 / VV-06 | D1, D3, D20, D24 |
| idem | Aguardando a cena, 390×844 | `questão aguardando a cena / Mobile` | CA-43 / VV-06 | D1, D10, D20, D24, D25 |
| Atividade, aba Código | Código, 1440×900 | `aba Código / Desktop` / `EditorTabs active=code` | CA-17 / VV-07 | D1, D3, D24 |
| idem | Código, 390×844 | `aba Código / Mobile` | CA-17 / VV-07 | D1, D10, D24, D25 |
| Histórico | Questão aprovada, 1440×900 | `consulta no histórico / Desktop` / `BlockWorkspace kind=question size=history` | CA-31 / VV-07 | D1, D3, D20, D24 |
| idem | Questão aprovada, 390×844 | `consulta no histórico / Mobile` | CA-31 / VV-07 | D1, D10, D20, D24 |
| Diálogo de restauração | Aberto, 1440×900 | `Diálogo · Confirmar restauração / Desktop` / `AlertDialog` | CA-32 / VV-07 | D21 |
| Banco e blocos | Catálogo das sete categorias, sem viewport | `Blocos de programação` / `BlockPiece`, `CodeBlock` | CA-13 / VV-08 | D20 |
| Diálogo de restauração | Aberto, 390×844 | Sem frame (D26) | CA-32 / — | D26 |
| Cena com movimento reduzido | Quadro final, qualquer viewport | Sem frame (D27) | CA-42 / — | D27 |

### Precedência e divergências

- Precedência:
  1. tokens e utilitários de `apps/web/tailwind.config.js` e `documentation/design.md`;
  2. comportamento dos componentes globais (`Button`, `AlertDialog`, `Animation`);
  3. frames e componentes do canvas.
- Herdadas das Specs de histórias interativas e de blocos visuais, com o mesmo sentido:
  - **D1:** sem botão de áudio no cabeçalho.
  - **D3:** imagem, nome e conceito reais do planeta e da estrela.
  - **D10:** escala global de 90,5% da raiz e alvos de toque globais no Mobile.
  - **D13:** botão "Recomeçar história" no cabeçalho.
  - **D14:** sombra do título só com rolagem e movimento de entrada dos blocos.
- Novas, aprovadas na seção 4 da revisão de design:
  - **D20 — Geometria do Blockly:** os blocos são SVG do renderizador do Blockly, com tema e constantes
    feitos dos tokens do canvas. Devem ser iguais aos frames:
    - cor por categoria, fonte e tamanho;
    - os três tipos de campo (campo editável, encaixe tracejado e valor encaixado);
    - cadeado, `×N` e aparência de esgotado;
    - contornos de `loose` e `error`.

    Aceito: o formato dos encaixes e conectores e o espaçamento interno seguem o renderizador e podem
    diferir alguns pixels de `BlockPiece`.
  - **D21:** a confirmação de restauração usa o `AlertDialog` global; o tamanho do título segue o
    componente, não os 20 px escritos no frame. Vale também para o layout: sem o círculo de ícone, com o
    divisor sob o título e com os botões lado a lado, como o componente desenha.
  - **D22:** na falha técnica não há botão próprio no cabeçalho. O aviso e o Verificar resposta
    habilitado são a nova tentativa. O "oferece Tentar novamente" da issue é cumprido por esse botão.
  - **D23:** no Mobile, nomes e valores longos são cortados com reticências dentro do bloco, com o texto
    completo no nome acessível e na aba Código. Não há toque para revelar. Se mesmo assim o bloco não
    couber, o canvas é desenhado menor, até 75% do tamanho; a partir daí os textos são cortados mais. Vale para qualquer estado Mobile em que
    um bloco não caiba.
  - **D24:** imagens de cena, Lottie, legendas, valores de energia, avatar e textos de enunciado vêm do
    conteúdo. A demonstração usa o Lottie provisório.
  - **D25:** acessibilidade que os frames não mostram:
    - "Fechar console" no controle da Saída;
    - "Restaurar montagem inicial" no botão só com ícone do Mobile;
    - ações e abas com ao menos 44 px no Mobile (32 px no Desktop, como o PRD);
    - acerto, erro e estados sempre com ícone e texto, além da cor (exceto o erro na Saída, D28).
  - **D26:** diálogos não têm frame Mobile; o `AlertDialog` se adapta como nos demais diálogos.
  - **D27:** movimento reduzido mostra o quadro final do estado `reacting`, sem frame próprio.
  - **D28:** a Saída é o `Console` padrão, no lugar da seção dos frames: painel que sobe sobre a base do
    bloco ao executar, fecha pela seta e volta na próxima execução. A lista rola dentro do painel, que
    por isso não se arrasta. Sem saída mostra "Sem saída"; o erro é a primeira linha, em texto, sem
    ícone nem cor própria (exceção a D25). Vale sobre os frames em todos os estados com Saída.
- **Fora da entrega:** `LessonHeader`, os `StoryBlock` narrativos e o restante do layout da história
  não mudam.
- Qualquer outra diferença visual é defeito.

### Matriz de auditoria estrutural

| Widget | Entry Point | View | Hook | Regra |
| --- | --- | --- | --- | --- |
| `BlockWorkspace` | `BlockWorkspace/index.tsx` → `useBlockWorkspace` | `BlockWorkspaceView.tsx` | `useBlockWorkspace.ts` | `ui-layer-rules.md`: hook sem contexts |
| `BlocklyCanvas` | `BlocklyCanvas/index.tsx`, carregado por `next/dynamic` com `ssr: false` em `BlockWorkspaceView` | `BlocklyCanvasView.tsx` | `useBlocklyCanvas.ts` | idem |
| `BlockQuestion` | `QuizStage/BlockQuestion/index.tsx`: `useLsp`, `useLessonStore`, `useSaveStoryAttemptBlockDraftAction` → `useBlockQuestion` | `BlockQuestionView.tsx` | `useBlockQuestion.ts` | idem; action de domínio no Entry Point |
| `BlockSceneCard` | `BlockQuestion/BlockSceneCard/index.tsx`: `useFileStorage`, `useReducedMotion` → `useBlockSceneCard` | `BlockSceneCardView.tsx` | `useBlockSceneCard.ts` | idem; nome distinto da estrutura `BlockScene` do Core |
| `StoryQuestion` | `StoryQuestion/index.tsx` | `StoryQuestionView.tsx` | `useStoryQuestion.ts` | idem |
| `StoryBlock` | `StoryBlock/index.tsx` (sem mudança) | `StoryBlockView.tsx` | `useStoryBlock.ts` | idem |
| `BlockExample` | `StoryBlock/BlockExample/index.tsx`: `useLsp` → `useBlockExample` | `BlockExampleView.tsx` | `useBlockExample.ts` | idem |
| `StudentAnswer` | `StudentAnswer/index.tsx` (sem mudança) | `StudentAnswerView.tsx` | — (estrutural) | idem |
| `StoryFooter` | `StoryFooter/index.tsx` | `StoryFooterView.tsx` | `useStoryFooter.ts` | idem |
| `LessonPage` | `Lesson/index.tsx` (sem mudança) | `LessonPageView.tsx` | `useLessonPage.ts` | idem |
| `LottieAnimation` | `LottieAnimation/index.tsx` (sem mudança) | `LottieAnimationView.tsx` (sem mudança) | `useLottieAnimation.ts` | idem |
| `TextBlockCard` (Backoffice) | `TextBlockCard/index.tsx` (sem mudança) | `TextBlockCardView.tsx` | `useTextBlockCard.ts` | `backoffice-application-rules.md` |
| `BlockExampleDetails` (Backoffice) | alias de `BlockExampleDetailsView` | `BlockExampleDetailsView.tsx` | — (estrutural) | idem: alias |
| `BlockTypeBadge` (Backoffice) | `BlockTypeBadge/index.tsx` (sem mudança) | `BlockTypeBadgeView.tsx` | — (estrutural) | idem: alias |
| `QuizArranger` (Backoffice) | `QuizArranger/index.tsx` (sem mudança) | `QuizArrangerView.tsx` | `useQuizArranger.ts` (sem mudança) | idem |
| `QuizBank` (Backoffice) | `QuizBank/index.tsx` (sem mudança) | `QuizBankView.tsx` | — (estrutural) | idem |
| `QuestionEditor` (Backoffice) | `QuestionEditor/index.tsx` (sem mudança) | `QuestionEditorView.tsx` | — (estrutural) | idem |
| `BlockQuestionSummary` (Backoffice) | `BlockQuestionSummary/index.tsx`: lê a questão selecionada de `useQuizContext` e passa à View | `BlockQuestionSummaryView.tsx` | — (sem estado próprio) | idem: Entry Point com composição |

# Technical Contract

## Decisões técnicas

| ID | Decisão | Evidência | Alternativas | Razão e impacto |
| --- | --- | --- | --- | --- |
| DT-01 | O Core é dono do catálogo, do gerador de Delégua, do mapa linha→bloco, das regras de montagem e do avaliador. O Blockly só edita e desenha, convertendo o seu JSON de e para `BlockAssemblyDto` | Seção 2a aprovada; `architecture.md`: regra de negócio no Core, sem dependência de UI | Usar o gerador do Blockly na Web | A avaliação fica testável sem navegador e independente da biblioteca. Um teste da Web confere que as formas do Blockly e o catálogo do Core listam os mesmos 28 tipos |
| DT-02 | `BlockAssemblyDto`, `BlockDto` e `TextBlockBlocksDto` ficam em `global/domain/entities/dtos`, ao lado de `TextBlockLottieDto`, e o `lesson` os importa | O `TextBlockDto` global é usado pela Web e pelo Backoffice; `global` não pode importar `lesson` | Tipos só em `lesson` | Mesmo arranjo do Lottie. `BlockDto.type` é `string` no global; o `lesson` restringe a `BlockType` ao validar |
| DT-03 | O formato da montagem é do domínio, não o JSON do Blockly: pilhas de blocos com `fields`, `inputs`, `statements`, `itemsCount`, `lockedFields`, `isLocked` e posição | O JSON do Blockly muda entre versões e carrega estado de renderização | Guardar o JSON do Blockly | Rascunho, resposta aprovada e conteúdo sobrevivem a trocas de versão; `assemblyMapper.ts` é a única ponte |
| DT-04 | `story_attempts.block_drafts jsonb NOT NULL DEFAULT '{}'`, sem backfill e sem índice. A gravação usa `jsonb_set` só na chave da posição, filtrada por `ownedAttempt(attempt)` (id da tentativa e conta verificada pelo acesso do repositório), sem tocar em `version`. `replace` não escreve a coluna | Q3; `DrizzleStoryAttemptsRepository.replace` já filtra por `version`; o rascunho muda a cada pausa de 1 s | Rascunho dentro da versão; tabela própria | O rascunho nunca disputa a versão com respostas e avanços (CA-39). Vale a última escrita entre abas, aceito porque o PRD pede retomada e não sincronização ao vivo |
| DT-05 | O Server checa só se a posição é a questão de blocos atual e ainda não aprovada; não valida a montagem contra a atividade | O Server já confia no veredito do cliente (DT-05 de `interactive-stories`) | Validar limites e tipos no Server | Mantém o custo do Server baixo. O schema impõe forma e tamanho (200 blocos, 64 KB) |
| DT-06 | O limite de tamanho da montagem é de 200 blocos e 64 KB do JSON serializado, no rascunho e na resposta aprovada | Q4; a maior atividade do catálogo usa algumas dezenas de blocos | Sem limite | Protege a coluna e a rota contra corpos grandes |
| DT-07 | `LspProvider.run(code, options?)` com `inputs` e `maxSteps`. `inputs` alimenta a interface de entrada do interpretador e escreve `<pergunta> → <valor>` nas saídas. `maxSteps` conta passagens de laço pela verificação de iteração do interpretador e, ao passar do limite, devolve um erro na linha do laço | Q7, Q8; `funcaoVerificarIteracao` e `interfaceDeEntrada` em `@designliquido/delegua` 1.25.1 | Simular entradas por troca de texto (`addInputs`); `setTimeout` | Sem troca de texto e sem timer. Chamadas sem opções mantêm o comportamento atual (CA-46) |
| DT-08 | `BLOCK_PROGRAM_MAX_STEPS = 10_000` passagens de laço, constante do Core usada pela Web | Programas do catálogo terminam em poucas centenas de passos | Tempo de parede | Resultado determinístico, igual em qualquer máquina |
| DT-09 | As saídas comparadas na questão de execução são a lista completa de `LspResponse.outputs`, eco das entradas incluído | DT-07; a Saída mostra o eco | Separar eco e saídas | O que o aluno vê é o que é avaliado. Quem escreve a questão inclui a linha `pergunta → valor` nas saídas aceitas |
| DT-10 | Encaixe de valor vazio gera `nulo`; corpo vazio gera `{` e `}` sem linhas | Delégua aceita `nulo` | Bloquear a verificação | Nenhum estado novo de UI. Na montagem, um encaixe vazio torna a montagem não equivalente; na execução, o efeito aparece na saída |
| DT-11 | O Blockly é carregado só no cliente: `BlocklyCanvas` entra em `BlockWorkspaceView` por `next/dynamic` com `ssr: false`, como `LottieAnimationView` | Q1; o Blockly precisa do DOM | Import estático | O chunk do Blockly só carrega quando há exemplo ou questão de blocos (CA-51) |
| DT-12 | A verificação continua síncrona e na página: `BlockQuestion` põe a resposta no store e chama `onVerify`, que é o `handleVerify` atual. A questão de execução executa antes de pôr a resposta | Q5; `useLessonPage.handleVerify` e `useStoryAttemptQueue` | Verificação assíncrona no widget | Aprovação, reprovação, fila de escritas, `409` e energia esgotada continuam num lugar só |
| DT-13 | O banner do rodapé ganha uma linha de explicação vinda da questão; o título continua "Resposta correta!" ou "Resposta incorreta" | RP-06; o frame mostra título e explicação | Texto fixo | As cinco questões atuais não mudam, porque a explicação só existe nas questões de blocos |
| DT-14 | Os scripts de assets recolhem os Lotties de cena das questões (`scene.kind = 'lottie'`) além dos de texto, na mesma pasta `lotties/story/` | Q9; os scripts já leem `stars[].texts` | Pasta nova | Nenhuma policy nova de bucket; o mesmo leitor do Studio e a mesma regra de nome |
| DT-16 | `BlockCatalog` é um catálogo estático, sem instância, com métodos e campos estáticos e `BLOCK_PROGRAM_MAX_STEPS` no mesmo arquivo | A tabela é fixa e não tem estado; o módulo `lesson` do Core não tem pasta `constants/` | Estrutura com `create`; pasta nova de constantes | Exceção aceita ao padrão `create` de `core-package-rules.md`, porque não há valor a validar nem identidade |
| DT-15 | Ordem de publicação: o Server e a Web com os tipos novos vão para o ambiente antes de qualquer conteúdo com eles. Staging é a exceção aceita, como no Lottie | `TextBlock.create` e `QuestionFactory.produce` de versões antigas lançam erro com tipo desconhecido | Ignorar tipos desconhecidos | Ver "Ordem de publicação" em Runtime Flow |

## Conceitos novos

### Montagem (`BlockAssembly`, Core lesson)

- **O que é:** estrutura imutável com os blocos que o aluno ou a questão montou.
- **Forma persistida (global):**

```ts
type BlockFieldValue = string | number | boolean

type BlockDto = {
  id: string
  type: string // um BlockType do catálogo
  fields?: Record<string, BlockFieldValue>
  inputs?: Record<string, BlockDto> // encaixes de valor
  statements?: Record<string, BlockDto[]> // encaixes de comandos: 'body', 'else'
  itemsCount?: number // só em create-list, inteiro de 0 a 10
  lockedFields?: string[] // campos que o aluno não edita
  isLocked?: boolean // não move, não sai e não edita
  x?: number
  y?: number
}

type BlockAssemblyDto = { stacks: BlockDto[][] } // cada pilha é uma sequência de comandos
```

- **Contrato:**
  - `BlockAssembly.create(dto): BlockAssembly`. Lança `ValidationError` para:
    - tipo fora do catálogo;
    - campo, encaixe ou corpo que o tipo não tem;
    - valor de campo inválido;
    - bloco de valor num corpo, ou bloco de comando num encaixe de valor;
    - ids repetidos;
    - mais de 200 blocos.
  - `hasLooseBlocks: Logical`: mais de uma pilha. Um bloco de valor solto também é uma pilha.
  - `isEmpty: Logical`.
  - `countByType(): Map<BlockType, number>`.
  - `isEquivalentTo(other: BlockAssembly): Logical`. Ignora `id`, `x`, `y`, `lockedFields` e
    `isLocked`; compara número com número e texto exatamente; trata as pilhas como conjunto.
  - `getBlock(id: string): BlockDto | null`.
  - `dto: BlockAssemblyDto`.
- **Regras de campo:**
  - nomes de variável seguem `^[A-Za-z_][A-Za-z0-9_]*$` e não podem ser palavra reservada de Delégua;
  - números são finitos;
  - operadores vêm da lista do tipo;
  - `boolean` aceita `true` ou `false`.
- **Fonte de verdade:**
  - a montagem inicial e as soluções ficam no conteúdo (`stars.texts` e `stars.questions`);
  - a montagem do aluno fica no rascunho (`block_drafts`) e na resposta aprovada (`approved_answers`).

### Catálogo de blocos (`BlockCatalog` e `BlockType`, Core lesson)

- **O que é:** a lista fixa dos 28 tipos, com categoria, forma (comando ou valor), campos, encaixes e o
  molde de Delégua.
- **Contrato:**
  - `BlockCatalog.get(type: BlockType): BlockDefinition`;
  - `BlockCatalog.has(type: string): type is BlockType`;
  - `BlockCatalog.types: BlockType[]`;
  - `BlockCatalog.categories: { category: BlockCategory; types: BlockType[] }[]`, na ordem da tabela.
- `BlockCategory`: `messages | text | variables | numbers | logic | control | lists`.
- **Moldes:** `‹x›` é o código do encaixe `x`, entre parênteses quando é uma expressão binária dentro
  de outra; `«f»` é o campo `f`.

| Categoria | `BlockType` | Forma | Campos | Encaixes | Delégua |
| --- | --- | --- | --- | --- | --- |
| Mensagens | `show-text` | comando | `text` (texto) | — | `escreva("«text»")` |
| Mensagens | `show-value` | comando | — | `value` | `escreva(‹value›)` |
| Mensagens | `read-input` | valor | `question` (texto) | — | `leia("«question»")` |
| Texto | `text` | valor | `text` (texto) | — | `"«text»"` |
| Texto | `join-texts` | valor | — | `a`, `b` | `‹a› + ‹b›` |
| Texto | `text-length` | valor | — | `text` | `tamanho(‹text›)` |
| Texto | `char-at` | valor | — | `text`, `position` | `‹text›[‹position›]` |
| Variáveis | `create-variable` | comando | `name` | `value` | `var «name» = ‹value›` |
| Variáveis | `set-variable` | comando | `name` | `value` | `«name» = ‹value›` |
| Variáveis | `change-variable` | comando | `name` | `value` | `«name» = «name» + ‹value›` |
| Variáveis | `get-variable` | valor | `name` | — | `«name»` |
| Números e operações | `number` | valor | `value` (número) | — | `«value»` |
| Números e operações | `calculate` | valor | `operator` (`+`, `-`, `*`, `/`) | `a`, `b` | `‹a› «operator» ‹b›` |
| Números e operações | `remainder` | valor | — | `a`, `b` | `‹a› % ‹b›` |
| Números e operações | `round` | valor | — | `value` | `arredondar(‹value›, 0)` |
| Lógica e comparações | `compare` | valor | `operator` (`==`, `!=`, `<`, `<=`, `>`, `>=`) | `a`, `b` | `‹a› «operator» ‹b›` |
| Lógica e comparações | `combine-conditions` | valor | `operator` (`e`, `ou`) | `a`, `b` | `‹a› «operator» ‹b›` |
| Lógica e comparações | `negate` | valor | — | `condition` | `nao ‹condition›` |
| Lógica e comparações | `boolean` | valor | `value` (`true` ou `false`) | — | `verdadeiro` ou `falso` |
| Condições e repetições | `if` | comando | — | `condition`; corpo `body` | `se ‹condition› {` … `}` |
| Condições e repetições | `if-else` | comando | — | `condition`; corpos `body` e `else` | `se ‹condition› {` … `} senao {` … `}` |
| Condições e repetições | `repeat-times` | comando | — | `times`; corpo `body` | `para (var repeticao«d» = 0; repeticao«d» < ‹times›; repeticao«d» = repeticao«d» + 1) {` … `}`, com `«d»` vazio no laço mais externo e 2, 3… nos internos |
| Condições e repetições | `while` | comando | — | `condition`; corpo `body` | `enquanto ‹condition› {` … `}` |
| Listas | `create-list` | valor | — | `item0` … `item«itemsCount-1»` | `[‹item0›, ‹item1›, …]` |
| Listas | `get-list-item` | valor | — | `list`, `position` | `‹list›[‹position›]` |
| Listas | `add-list-item` | comando | — | `list`, `value` | `‹list›.adicionar(‹value›)` |
| Listas | `set-list-item` | comando | — | `list`, `position`, `value` | `‹list›[‹position›] = ‹value›` |
| Listas | `list-length` | valor | — | `list` | `tamanho(‹list›)` |

- `leia` devolve texto, como define `delegua-rules.md`. O catálogo desta entrega não tem bloco de
  conversão, então as atividades usam `read-input` só como texto (juntar, mostrar e comparar com texto).
- `se` e `enquanto` seguem o estilo sem parênteses de `delegua-rules.md`; `para` mantém os parênteses.
- A Saída mostra os valores como o interpretador os escreve, com `verdadeiro`, `falso` e `nulo`.
- AV-04 executa cada molde no `@designliquido/delegua` 1.25.1. Se um molde não rodar como a tabela
  diz, a Spec volta a `draft` para trocá-lo. O Builder não troca um molde por conta própria.

### Programa (`BlockProgram`, Core lesson)

- **O que é:** o Delégua gerado de uma montagem e o mapa das linhas para os blocos.
- **Contrato:**
  - `BlockProgram.create(assembly: BlockAssembly): BlockProgram`, que segue os moldes e DT-10;
  - `code: string`, com as pilhas na ordem do DTO e uma linha em branco entre pilhas;
  - `getBlockIdAtLine(line: number): string | null`, com a linha contada a partir de 1, como
    `LspResponse.errorLine`;
  - `getBlockLabel(blockId: string): string`, com o nome do bloco em português (por exemplo,
    "Bloco mostrar"), usado antes da mensagem de erro.
- **Relação:** a Web usa `code` na aba Código e no `LspProvider.run`. Usa também
  `getBlockIdAtLine(errorLine)` para marcar o bloco do erro.

### Atividade (`BlockActivity`, Core lesson)

- **Forma:**

```ts
type BlockActivityDto = {
  allowedBlocks: { type: string; maxCount?: number }[] // sem maxCount = sem limite
  initialAssembly: BlockAssemblyDto
}
```

- **Contrato:**
  - `BlockActivity.create(dto)` exige pelo menos um bloco permitido, sem tipos repetidos, e
    `maxCount` inteiro ≥ 1;
  - a montagem inicial só pode usar tipos permitidos e ficar dentro dos limites;
  - `allowedTypes: BlockType[]`;
  - `remainingCount(type, assembly): number | null`;
  - `isWithinLimits(assembly): Logical`;
  - `initialAssembly: BlockAssembly`.
- Os blocos da montagem inicial contam para o limite.

### Cena (`BlockScene`, Core lesson)

- **Forma:**

```ts
type BlockSceneReactionDto = {
  when: 'any-output' | { output: string }
  segment?: [number, number] // quadros do Lottie, inteiros, início < fim
  image?: string // nome da imagem em images/story
  showValue?: boolean
}

type BlockSceneDto = {
  kind: 'image' | 'lottie'
  file: string // imagem em images/story ou <nome>.json em lotties/story
  description: string // nome acessível, não vazio
  caption?: string
  reactions: BlockSceneReactionDto[]
}
```

- **Contrato:**
  - `BlockScene.create(dto)`: uma cena `lottie` exige `segment` em cada reação e proíbe `image`; uma
    cena `image` exige `image` e proíbe `segment`;
  - `getReactions(outputs: string[]): { reaction: BlockSceneReactionDto; value: string }[]`: para cada
    saída, em ordem, devolve a primeira reação que casa;
  - `dto`.
- **Na Web:**
  - cada execução volta a cena ao estado inicial (primeiro quadro, ou o arquivo da imagem);
  - em seguida, aplica as reações em ordem, cada trecho depois do anterior;
  - com `showValue`, o último valor aparece sobre a cena.

### Exemplo (`TextBlockBlocks`, Core lesson)

- **Forma:** `TextBlockBlocksDto = { assembly: BlockAssemblyDto; isRunnable: boolean; inputs?: string[] }`
  em `TextBlockDto.blocks`. O `content` do bloco é a descrição curta, obrigatória.
- **Contrato:**
  - `TextBlockBlocks.create(dto)`: a montagem não pode ter blocos soltos e `inputs` só vale com
    `isRunnable`;
  - `assembly: BlockAssembly`, `isRunnable: Logical`, `inputs: string[]` e `dto`.
- **No `TextBlock`:**
  - `blocks?: TextBlockBlocks` e `isBlocks: Logical`;
  - o tipo `blocks` exige os dados e uma descrição não vazia;
  - rejeita `picture`, `isRunnable` de topo, `audio` e `lottie`;
  - `dto` e a cópia interna preservam os dados.

### Questões de blocos (`BlockAssemblyQuestion` e `BlockExecutionQuestion`, Core lesson)

- **Formas:**

```ts
type BlockQuestionFeedbackDto = { approved: string; incorrect: string }

type BlockAssemblyQuestionDto = {
  id?: string
  type: 'block-assembly'
  stem: string
  picture: string
  activity: BlockActivityDto
  acceptedAssemblies: BlockAssemblyDto[] // ao menos uma
  scene?: BlockSceneDto // sem reações
  feedback: BlockQuestionFeedbackDto
}

type BlockExecutionQuestionDto = {
  id?: string
  type: 'block-execution'
  stem: string
  picture: string
  activity: BlockActivityDto
  inputs: string[]
  acceptedOutputs: string[][] // ao menos uma lista
  scene?: BlockSceneDto
  feedback: BlockQuestionFeedbackDto & { programError: string }
}

type BlockAssemblyAnswerDto = { assembly: BlockAssemblyDto }
type BlockExecutionAnswerValue = BlockAssemblyAnswerDto & { outputs: string[]; hasProgramError: boolean }
```

- **Contrato:**
  - as duas estendem `Question` e têm `create(dto)` e `dto`;
  - também expõem `activity`, `scene` (ou `null`) e `feedback`; a de execução expõe ainda `inputs`;
  - as soluções aceitas usam só tipos permitidos e ficam dentro dos limites;
  - feedbacks não podem ser vazios.
- **`BlockAssemblyQuestion.verifyUserAnswer(userAnswer): Logical`:** verdadeiro quando o valor é
  `{ assembly }`, a montagem não tem soltos, está dentro dos limites e é equivalente a uma solução
  aceita.
- **`BlockExecutionQuestion.verifyUserAnswer(userAnswer): Logical`:** verdadeiro quando o valor traz
  `hasProgramError` falso e `outputs` igual, item a item, a uma das listas de `acceptedOutputs`. A
  montagem também precisa estar dentro dos limites e sem soltos.
- **`BlockExecutionQuestion.getFeedbackFor(userAnswer): string`:**
  - `feedback.approved` quando correta;
  - `feedback.programError` quando houve erro do programa;
  - `feedback.incorrect` nos demais casos.

  `BlockAssemblyQuestion.getFeedbackFor` devolve `approved` ou `incorrect`.
- **Exemplo:** saídas aceitas `[["Nome? → Ana", "Olá, Ana"]]` para
  `var nome = leia("Nome?")` seguido de `escreva("Olá, " + nome)` com `inputs: ["Ana"]`.

### Rascunho de montagem (`StoryAttempt.blockDrafts`)

- **O que é:** a montagem em andamento de cada questão de blocos ainda não aprovada da tentativa.
- **Forma:**
  - persistida como `block_drafts` (`{ "<posição>": BlockAssemblyDto }`);
  - no DTO, `StoryAttemptDto.blockDrafts?: { questionPosition: number; assembly: BlockAssemblyDto }[]`,
    opcional na entrada e sempre presente na saída de `dto`.
- **Contrato na entidade:**
  - `getBlockDraft(position: Integer): BlockAssembly | null`;
  - `ensureCanSaveBlockDraft(position: Integer, sequence: StorySequence): void`. Lança
    `StoryAttemptPositionConflictError` se a posição não é a `continuationPosition`, não é uma questão
    de blocos ou já tem resposta aprovada.
  - `StoryAttempt.serializeAnswer` aceita `{ assembly }` e guarda só `{ assembly }`: sem
    `outputs` e sem `hasProgramError`.
  - `StoryAttemptAnswerValue` passa a incluir `BlockAssemblyAnswerDto`.
- **Ciclo de vida:**
  - nasce vazio com a tentativa;
  - cada pausa de edição troca a chave da posição;
  - a aprovação não apaga a chave: depois dela vale a resposta aprovada, e o rascunho fica sem uso;
  - some com a linha ao recomeçar ou concluir.
- **Autorização:** a tentativa é lida por `userId` da sessão e `starId`, nunca por id vindo do cliente.

### Estado da questão de blocos na Web (`useBlockQuestion`)

- **O que é:** estado local de apresentação de uma questão montada. Não é salvo, exceto o rascunho pela
  action.
- **Entrada:**

```ts
{
  question: BlockAssemblyQuestion | BlockExecutionQuestion
  position: number
  starId: string
  draft: BlockAssembly | null
  userAnswer: UserAnswer
  lspProvider: LspProvider
  saveBlockDraft: (assembly: BlockAssemblyDto) => Promise<'saved' | 'conflict'>
  setUserAnswer: (answer: UserAnswer) => void
  onVerify: () => void
  onAttemptConflict: () => Promise<void>
}
```

- **Saída:**

```ts
{
  assembly: BlockAssembly
  code: string
  status: 'idle' | 'running' | 'verifying' | 'loose' | 'technical' | 'save' | 'waiting' | 'approved' | 'rejected'
  output: { lines: string[]; errorMessage: string | null }
  errorBlockId: string | null
  isLocked: boolean
  canVerify: boolean
  canRun: boolean
  canRestore: boolean
  sceneRunId: number
  sceneOutputs: string[]
  handleAssemblyChange: (dto: BlockAssemblyDto) => void
  handleRun: () => Promise<void>
  handleVerify: () => Promise<void>
  handleRestore: () => void // pede confirmação quando há alterações
  handleRestoreConfirm: () => void
  handleSaveRetry: () => void
  handleSceneStateChange: (state: 'ready' | 'failed') => void
}
```

- **Regras:**
  - `status` deriva do resultado mais recente e do `userAnswer` verificado;
  - `sceneRunId` sobe a cada execução, para a cena recomeçar;
  - um rascunho respondido com `'conflict'` chama `onAttemptConflict`, sem aviso e sem nova tentativa;
  - o temporizador de 1 s do rascunho é cancelado ao desmontar;
  - a última montagem não salva é enviada ao desmontar;
  - uma resposta do `run` que chega depois de desmontar é descartada.

## Expected file tree

```text
packages/core/src/
├── global/
│   ├── domain/
│   │   ├── types/
│   │   │   ├── TextBlockType.ts                                              [M]
│   │   │   ├── LspRunOptions.ts                                              [N]
│   │   │   └── index.ts                                                      [M]
│   │   └── entities/dtos/
│   │       ├── BlockAssemblyDto.ts                                           [N]
│   │       ├── TextBlockBlocksDto.ts                                         [N]
│   │       ├── TextBlockDto.ts                                               [M]
│   │       └── index.ts                                                      [M]
│   └── interfaces/provision/LspProvider.ts                                   [M]
└── lesson/
    ├── domain/
    │   ├── types/
    │   │   ├── BlockType.ts                                                  [N]
    │   │   ├── QuestionType.ts                                               [M]
    │   │   └── index.ts                                                      [M]
    │   ├── structures/
    │   │   ├── BlockCatalog.ts                                               [N]
    │   │   ├── BlockAssembly.ts                                              [N]
    │   │   ├── BlockProgram.ts                                               [N]
    │   │   ├── BlockActivity.ts                                              [N]
    │   │   ├── BlockScene.ts                                                 [N]
    │   │   ├── TextBlockBlocks.ts                                            [N]
    │   │   ├── TextBlock.ts                                                  [M]
    │   │   ├── index.ts                                                      [M]
    │   │   ├── dtos/
    │   │   │   ├── BlockActivityDto.ts                                       [N]
    │   │   │   ├── BlockSceneDto.ts                                          [N]
    │   │   │   ├── TextBlockDto.ts                                           [M]
    │   │   │   └── index.ts                                                  [M]
    │   │   └── tests/
    │   │       ├── BlockAssembly.test.ts                                     [N]
    │   │       ├── BlockProgram.test.ts                                      [N]
    │   │       ├── BlockActivity.test.ts                                     [N]
    │   │       ├── BlockScene.test.ts                                        [N]
    │   │       ├── TextBlockBlocks.test.ts                                   [N]
    │   │       └── TextBlock.test.ts                                         [M]
    │   ├── entities/
    │   │   ├── BlockAssemblyQuestion.ts                                      [N]
    │   │   ├── BlockExecutionQuestion.ts                                     [N]
    │   │   ├── StoryAttempt.ts                                               [M]
    │   │   ├── index.ts                                                      [M]
    │   │   ├── dtos/
    │   │   │   ├── BlockAssemblyQuestionDto.ts                               [N]
    │   │   │   ├── BlockExecutionQuestionDto.ts                              [N]
    │   │   │   ├── QuestionDto.ts                                            [M]
    │   │   │   ├── StoryAttemptDto.ts                                        [M]
    │   │   │   └── index.ts                                                  [M]
    │   │   ├── fakers/
    │   │   │   ├── BlockAssembliesFaker.ts                                   [N]
    │   │   │   ├── BlockAssemblyQuestionsFaker.ts                            [N]
    │   │   │   ├── BlockExecutionQuestionsFaker.ts                           [N]
    │   │   │   ├── TextBlocksFaker.ts                                        [M]
    │   │   │   ├── StoryAttemptsFaker.ts                                     [M]
    │   │   │   └── index.ts                                                  [M]
    │   │   └── tests/
    │   │       ├── BlockAssemblyQuestion.test.ts                             [N]
    │   │       ├── BlockExecutionQuestion.test.ts                            [N]
    │   │       └── StoryAttempt.test.ts                                      [M]
    │   └── factories/QuestionFactory.ts                                      [M]
    ├── interfaces/
    │   ├── StoryAttemptsRepository.ts                                        [M]
    │   └── LessonService.ts                                                  [M]
    └── use-cases/
        ├── SaveStoryAttemptBlockDraftUseCase.ts                              [N]
        ├── index.ts                                                          [M]
        └── tests/
            ├── SaveStoryAttemptBlockDraftUseCase.test.ts                     [N]
            └── RegisterStoryAttemptApprovedAnswerUseCase.test.ts             [M]
```

```text
packages/lsp/src/
├── DeleguaProvedorLsp.ts                                                     [M]
├── DeleguaInterpretador.ts                                                   [M]
└── DeleguaProvedorLsp.test.ts                                                [N]
```

```text
packages/validation/src/modules/lesson/schemas/
├── blockAssemblySchema.ts                                                    [N]
├── textBlockBlocksSchema.ts                                                  [N]
├── storyAttemptBlockDraftSchema.ts                                           [N]
├── textBlockSchema.ts                                                        [M]
├── storyAttemptApprovedAnswerSchema.ts                                       [M]
└── index.ts                                                                  [M]
```

```text
apps/server/
├── rest-client/lesson/story-attempts.rest                                    [M]
└── src/
    ├── app/hono/routers/lesson/StoryAttemptsRouter.ts                        [M]
    ├── rest/controllers/lesson/
    │   ├── SaveStoryAttemptBlockDraftController.ts                           [N]
    │   ├── index.ts                                                          [M]
    │   └── tests/SaveStoryAttemptBlockDraftController.test.ts                [N]
    ├── database/
    │   ├── drizzle/
    │   │   ├── models/lesson/story-attempt-model.ts                          [M]
    │   │   ├── migrations/
    │   │   │   ├── 0013_add_story_attempt_block_drafts.sql                   [G]
    │   │   │   └── meta/
    │   │   │       ├── 0013_snapshot.json                                    [G]
    │   │   │       └── _journal.json                                         [G]
    │   │   ├── mappers/lesson/
    │   │   │   ├── DrizzleStoryAttemptMapper.ts                              [M]
    │   │   │   └── DrizzleQuestionMapper.ts                                  [M]
    │   │   └── repositories/lesson/DrizzleStoryAttemptsRepository.ts         [M]
    │   └── seeders/data/seed-catalog.json                                    [M]
    └── tests/
        ├── fixtures/LessonFixture.ts                                         [M]
        └── hono/routes/lesson/
            ├── story-attempts/
            │   ├── SaveStoryAttemptBlockDraftRoute.test.ts                   [N]
            │   ├── RegisterStoryAttemptApprovedAnswerRoute.test.ts           [M]
            │   ├── FetchStoryAttemptRoute.test.ts                            [M]
            │   ├── RestartStoryAttemptRoute.test.ts                          [M]
            │   └── CompleteStoryAttemptRoute.test.ts                         [M]
            ├── text-blocks/UpdateTextBlocksByStarRoute.test.ts               [M]
            └── questions/
                ├── UpdateQuestionsByStarRoute.test.ts                        [M]
                └── FetchQuestionsByStarRoute.test.ts                         [M]
```

```text
apps/web/
├── package.json                                                              [M]
├── src/
│   ├── rest/services/LessonService.ts                                        [M]
│   └── ui/
│       ├── global/widgets/components/Animation/
│       │   ├── types/AnimationRef.ts                                         [M]
│       │   └── LottieAnimation/
│       │       ├── useLottieAnimation.ts                                     [M]
│       │       └── tests/useLottieAnimation.test.ts                          [M]
│       └── lesson/
│           ├── hooks/useSaveStoryAttemptBlockDraftAction.ts                  [N]
│           └── widgets/
│               ├── components/BlockWorkspace/
│               │   ├── index.tsx                                             [N]
│               │   ├── BlockWorkspaceView.tsx                                [N]
│               │   ├── useBlockWorkspace.ts                                  [N]
│               │   ├── tests/
│               │   │   ├── BlockWorkspaceView.test.tsx                       [N]
│               │   │   └── useBlockWorkspace.test.ts                         [N]
│               │   ├── BlocklyCanvas/
│               │   │   ├── index.tsx                                         [N]
│               │   │   ├── BlocklyCanvasView.tsx                             [N]
│               │   │   ├── useBlocklyCanvas.ts                               [N]
│               │   │   ├── blockly/
│               │   │   │   ├── blockShapes.ts                                [N]
│               │   │   │   ├── blockToolbox.ts                               [N]
│               │   │   │   ├── blockTheme.ts                                 [N]
│               │   │   │   └── assemblyMapper.ts                             [N]
│               │   │   └── tests/
│               │   │       ├── useBlocklyCanvas.test.ts                      [N]
│               │   │       ├── blockShapes.test.ts                           [N]
│               │   │       └── assemblyMapper.test.ts                        [N]
│               └── pages/Lesson/
│                   ├── index.tsx                                             (unchanged)
│                   ├── LessonPageView.tsx                                    [M]
│                   ├── useLessonPage.ts                                      [M]
│                   ├── tests/
│                   │   ├── LessonPageView.test.tsx                           [M]
│                   │   └── useLessonPage.test.ts                             [M]
│                   ├── QuizStage/BlockQuestion/
│                   │   ├── index.tsx                                         [N]
│                   │   ├── BlockQuestionView.tsx                             [N]
│                   │   ├── useBlockQuestion.ts                               [N]
│                   │   ├── tests/
│                   │   │   ├── BlockQuestionView.test.tsx                    [N]
│                   │   │   └── useBlockQuestion.test.ts                      [N]
│                   │   └── BlockSceneCard/
│                   │       ├── index.tsx                                     [N]
│                   │       ├── BlockSceneCardView.tsx                        [N]
│                   │       ├── useBlockSceneCard.ts                          [N]
│                   │       └── tests/
│                   │           ├── BlockSceneCardView.test.tsx               [N]
│                   │           └── useBlockSceneCard.test.ts                 [N]
│                   ├── StoryQuestion/
│                   │   ├── index.tsx                                         [M]
│                   │   ├── StoryQuestionView.tsx                             [M]
│                   │   ├── useStoryQuestion.ts                               [M]
│                   │   ├── CurrentQuestion/index.tsx                         [M]
│                   │   └── tests/
│                   │       ├── StoryQuestionView.test.tsx                    [M]
│                   │       └── useStoryQuestion.test.ts                      [M]
│                   ├── StoryBlock/
│                   │   ├── StoryBlockView.tsx                                [M]
│                   │   ├── useStoryBlock.ts                                  [M]
│                   │   ├── tests/
│                   │   │   ├── StoryBlockView.test.tsx                       [M]
│                   │   │   └── useStoryBlock.test.ts                         [M]
│                   │   └── BlockExample/
│                   │       ├── index.tsx                                     [N]
│                   │       ├── BlockExampleView.tsx                          [N]
│                   │       ├── useBlockExample.ts                            [N]
│                   │       └── tests/
│                   │           ├── BlockExampleView.test.tsx                 [N]
│                   │           └── useBlockExample.test.ts                   [N]
│                   ├── StoryHistory/StudentAnswer/
│                   │   ├── StudentAnswerView.tsx                             [M]
│                   │   └── tests/StudentAnswerView.test.tsx                  [M]
│                   └── StoryFooter/
│                       ├── index.tsx                                         [M]
│                       ├── StoryFooterView.tsx                               [M]
│                       ├── useStoryFooter.ts                                 [M]
│                       └── tests/
│                           ├── StoryFooterView.test.tsx                      [M]
│                           └── useStoryFooter.test.ts                        [M]
└── tests/lesson/pages/lesson-block-programming.page.test.ts                  [N]
pnpm-lock.yaml                                                                [G]
```

```text
apps/backoffice/src/
├── rest/services/LessonService.ts                                            [M]
└── ui/
    ├── global/widgets/components/Mdx/
    │   ├── useMdx.ts                                                         [M]
    │   └── tests/useMdx.test.ts                                              [M]
    └── lesson/
        ├── contexts/QuizContext/
        │   ├── QuizContextValue.ts                                           [M]
        │   ├── useQuizContextProvider.ts                                     [M]
        │   └── tests/useQuizContextProvider.test.ts                          [N]
        └── widgets/pages/
            ├── LessonStory/
            │   ├── types.ts                                                  [M]
            │   ├── useLessonStoryPage.ts                                     [M]
            │   ├── tests/useLessonStoryPage.test.ts                          [M]
            │   └── TextBlocks/TextBlockCard/
            │       ├── useTextBlockCard.ts                                   [M]
            │       ├── TextBlockCardView.tsx                                 [M]
            │       ├── tests/
            │       │   ├── useTextBlockCard.test.ts                          [M]
            │       │   └── TextBlockCardView.test.tsx                        [M]
            │       ├── BlockTypeBadge/BlockTypeBadgeView.tsx                 [M]
            │       └── BlockExampleDetails/
            │           ├── index.tsx                                         [N]
            │           ├── BlockExampleDetailsView.tsx                       [N]
            │           └── tests/BlockExampleDetailsView.test.tsx            [N]
            └── LessonQuizPage/
                ├── QuizArranger/
                │   ├── QuizArrangerView.tsx                                  [M]
                │   └── tests/QuizArrangerView.test.tsx                       [N]
                ├── QuizBank/QuizBankView.tsx                                 [M]
                └── QuestionEditor/
                    ├── QuestionEditorView.tsx                                [M]
                    └── BlockQuestionSummary/
                        ├── index.tsx                                         [N]
                        ├── BlockQuestionSummaryView.tsx                      [N]
                        └── tests/BlockQuestionSummaryView.test.tsx           [N]
```

```text
packages/studio/public/projects/story/
├── provisional-hangar/lottie.json                                            (unchanged)
└── provisional-ship-panel/lottie.json                                        [N]
scripts/
├── seed-local-assets.mjs                                                     [M]
├── seed-staging-assets.mjs                                                   [M]
└── tests/seed-staging-assets.test.mjs                                        [M]
documentation/
├── architecture.md                                                           [M]
├── infrastructure.md                                                         [M]
└── tooling.md                                                                [M]
```

## Mapa canônico de paths afetados

### packages/core — global

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/global/domain/types/TextBlockType.ts` | Modify | `TextBlockType` | Inclui `'blocks'` | — | AV-01, AV-11 |
| `packages/core/src/global/domain/types/LspRunOptions.ts` | Create | `LspRunOptions = { inputs?: string[]; maxSteps?: number }` | DT-07 | — | AV-04 |
| `packages/core/src/global/domain/types/index.ts` | Modify | export de `LspRunOptions` | — | — | AV-11 |
| `packages/core/src/global/domain/entities/dtos/BlockAssemblyDto.ts` | Create | `BlockFieldValue`, `BlockDto`, `BlockAssemblyDto` | Formas de "Montagem" | — | AV-01, AV-11 |
| `packages/core/src/global/domain/entities/dtos/TextBlockBlocksDto.ts` | Create | `TextBlockBlocksDto` | Forma de "Exemplo" | `BlockAssemblyDto` | AV-01 |
| `packages/core/src/global/domain/entities/dtos/TextBlockDto.ts` | Modify | `TextBlockDto.blocks?` | Campo opcional novo; os demais não mudam | `TextBlockBlocksDto` | AV-01, AV-11 |
| `packages/core/src/global/domain/entities/dtos/index.ts` | Modify | exports dos três DTOs novos | Disponíveis para Web, Backoffice e Server | — | AV-11 |
| `packages/core/src/global/interfaces/provision/LspProvider.ts` | Modify | `run(code: string, options?: LspRunOptions): Promise<LspResponse>` | Demais métodos sem mudança | `LspRunOptions` | AV-04 |

### packages/core — lesson domain

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/domain/types/BlockType.ts` | Create | `BlockType` (28 valores da tabela), `BlockCategory` | Catálogo de blocos | — | AV-01 |
| `packages/core/src/lesson/domain/types/QuestionType.ts` | Modify | `QuestionType` | Inclui `'block-assembly'` e `'block-execution'` | — | AV-02, AV-11 |
| `packages/core/src/lesson/domain/types/index.ts` | Modify | exports | — | — | AV-11 |
| `packages/core/src/lesson/domain/structures/BlockCatalog.ts` | Create | `BlockCatalog.get`, `has`, `types`, `categories`; `BLOCK_PROGRAM_MAX_STEPS` | Tabela do catálogo; DT-08 | `BlockType` | AV-01 |
| `packages/core/src/lesson/domain/structures/BlockAssembly.ts` | Create | `BlockAssembly.create(dto)`, `hasLooseBlocks`, `isEmpty`, `countByType()`, `isEquivalentTo(other)`, `getBlock(id)`, `dto` | CA-10, CA-11 | `BlockCatalog`, `Logical`, `ValidationError` | AV-01 |
| `packages/core/src/lesson/domain/structures/BlockProgram.ts` | Create | `BlockProgram.create(assembly)`, `code`, `getBlockIdAtLine(line)`, `getBlockLabel(blockId)` | CA-07, CA-09; DT-10 | `BlockAssembly`, `BlockCatalog` | AV-01, AV-04 |
| `packages/core/src/lesson/domain/structures/BlockActivity.ts` | Create | `BlockActivity.create(dto)`, `allowedTypes`, `remainingCount(type, assembly)`, `isWithinLimits(assembly)`, `initialAssembly`, `dto` | CA-12 | `BlockAssembly` | AV-01 |
| `packages/core/src/lesson/domain/structures/BlockScene.ts` | Create | `BlockScene.create(dto)`, `getReactions(outputs)`, `dto` | CA-41 | `Text`, `ValidationError` | AV-01 |
| `packages/core/src/lesson/domain/structures/TextBlockBlocks.ts` | Create | `TextBlockBlocks.create(dto)`, `assembly`, `isRunnable`, `inputs`, `dto` | CA-01, CA-02 | `BlockAssembly` | AV-01 |
| `packages/core/src/lesson/domain/structures/TextBlock.ts` | Modify | `blocks?: TextBlockBlocks`; `isBlocks: Logical`; `create`, `isType`, `canHaveAudio`, `dto`, cópia interna | Exige e preserva os dados no tipo `blocks`; rejeita nos demais | `TextBlockBlocks` | AV-01 |
| `packages/core/src/lesson/domain/structures/index.ts` | Modify | exports das seis estruturas novas | — | — | AV-11 |
| `packages/core/src/lesson/domain/structures/dtos/BlockActivityDto.ts` | Create | `BlockActivityDto` | Forma de "Atividade" | `BlockAssemblyDto` | AV-01 |
| `packages/core/src/lesson/domain/structures/dtos/BlockSceneDto.ts` | Create | `BlockSceneDto`, `BlockSceneReactionDto` | Forma de "Cena" | — | AV-01 |
| `packages/core/src/lesson/domain/structures/dtos/TextBlockDto.ts` | Modify | `TextBlockDto.blocks?` | Igual à cópia global | `TextBlockBlocksDto` | AV-11 |
| `packages/core/src/lesson/domain/structures/dtos/index.ts` | Modify | exports | — | — | AV-11 |
| `packages/core/src/lesson/domain/structures/tests/BlockAssembly.test.ts` | Create | suíte | CA-10, CA-11 e cada rejeição | — | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/BlockProgram.test.ts` | Create | suíte | CA-07 por bloco, CA-09, aninhamento de `repeat-times`, escape de texto e DT-10 | — | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/BlockActivity.test.ts` | Create | suíte | CA-12 e rejeições | — | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/BlockScene.test.ts` | Create | suíte | Reações por saída, ordem e rejeições por tipo de cena | — | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/TextBlockBlocks.test.ts` | Create | suíte | Criação, DTO e rejeições | — | AV-01 |
| `packages/core/src/lesson/domain/structures/tests/TextBlock.test.ts` | Modify | suíte | CA-01, CA-02 | — | AV-01 |
| `packages/core/src/lesson/domain/entities/BlockAssemblyQuestion.ts` | Create | `create(dto)`, `activity`, `scene`, `feedback`, `verifyUserAnswer`, `getFeedbackFor`, `dto` | CA-04, CA-05, CA-22, CA-23 | `Question`, `BlockActivity`, `BlockAssembly`, `BlockScene` | AV-02 |
| `packages/core/src/lesson/domain/entities/BlockExecutionQuestion.ts` | Create | idem e `inputs` | CA-04, CA-05, CA-21, CA-24 | idem | AV-02 |
| `packages/core/src/lesson/domain/entities/StoryAttempt.ts` | Modify | `blockDrafts`; `getBlockDraft(position)`; `ensureCanSaveBlockDraft(position, sequence)`; `serializeAnswer` com `{ assembly }`; `dto` com `blockDrafts` | "Rascunho de montagem"; `create` sem `blockDrafts` gera lista vazia | `BlockAssembly`, `StorySequence` | AV-02 |
| `packages/core/src/lesson/domain/entities/index.ts` | Modify | exports das duas entidades | — | — | AV-11 |
| `packages/core/src/lesson/domain/entities/dtos/BlockAssemblyQuestionDto.ts` | Create | `BlockAssemblyQuestionDto`, `BlockQuestionFeedbackDto`, `BlockAssemblyAnswerDto` | Formas de "Questões de blocos" | DTOs de estruturas | AV-02 |
| `packages/core/src/lesson/domain/entities/dtos/BlockExecutionQuestionDto.ts` | Create | `BlockExecutionQuestionDto`, `BlockExecutionAnswerValue` | idem | idem | AV-02 |
| `packages/core/src/lesson/domain/entities/dtos/QuestionDto.ts` | Modify | união `QuestionDto` | Inclui os dois DTOs | — | AV-11 |
| `packages/core/src/lesson/domain/entities/dtos/StoryAttemptDto.ts` | Modify | `StoryAttemptAnswerValue`; `StoryAttemptDto.blockDrafts?` | Opcional na entrada; `StoryAttempt.create` trata a ausência como lista vazia e `dto` sempre devolve o campo, para fixtures, mocks e respostas de versões anteriores continuarem válidos | `BlockAssemblyDto` | AV-02, AV-05 |
| `packages/core/src/lesson/domain/entities/dtos/index.ts` | Modify | exports | — | — | AV-11 |
| `packages/core/src/lesson/domain/entities/fakers/BlockAssembliesFaker.ts` | Create | `fakeDto(baseDto?)` | Montagem válida de uma pilha com `create-variable` e `show-value`, com valores fixos quando passados. Fica em `entities/fakers`, como `TextBlocksFaker` (também de estrutura), porque os fakers de entidade e da Web o usam | — | AV-01, AV-07 |
| `packages/core/src/lesson/domain/entities/fakers/BlockAssemblyQuestionsFaker.ts` | Create | `fake(baseDto?)`, `fakeDto(baseDto?)` | Questão válida | `BlockAssembliesFaker` | AV-02, AV-07 |
| `packages/core/src/lesson/domain/entities/fakers/BlockExecutionQuestionsFaker.ts` | Create | idem | Questão válida com saída aceita `["10"]` | idem | AV-02, AV-07 |
| `packages/core/src/lesson/domain/entities/fakers/TextBlocksFaker.ts` | Modify | `fakeDto(baseDto?)` | Com `type: 'blocks'`, devolve dados de blocos válidos; o sorteio de tipos não inclui `blocks` | `BlockAssembliesFaker` | AV-01, AV-07 |
| `packages/core/src/lesson/domain/entities/fakers/StoryAttemptsFaker.ts` | Modify | `fakeDto(baseDto?)` | `blockDrafts: []` por padrão | — | AV-02 |
| `packages/core/src/lesson/domain/entities/fakers/index.ts` | Modify | exports | — | — | AV-11 |
| `packages/core/src/lesson/domain/entities/tests/BlockAssemblyQuestion.test.ts` | Create | suíte | CA-04, CA-05, CA-22, CA-23 | — | AV-02 |
| `packages/core/src/lesson/domain/entities/tests/BlockExecutionQuestion.test.ts` | Create | suíte | CA-04, CA-05, CA-21, CA-24, `getFeedbackFor` | — | AV-02 |
| `packages/core/src/lesson/domain/entities/tests/StoryAttempt.test.ts` | Modify | suíte | Rascunho, DTO sem `blockDrafts`, `ensureCanSaveBlockDraft` nos três casos de conflito e `serializeAnswer` com e sem `outputs` | — | AV-02 |
| `packages/core/src/lesson/domain/factories/QuestionFactory.ts` | Modify | `produce(question)` | Produz os dois tipos novos. Sem teste próprio: `domain/factories` não é local de teste permitido; a fábrica é provada pelas rotas de questões | Entidades novas | AV-05 |

### packages/core — lesson interfaces e casos de uso

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/core/src/lesson/interfaces/StoryAttemptsRepository.ts` | Modify | `saveBlockDraft(attempt: StoryAttempt, questionPosition: Integer, assembly: BlockAssembly): Promise<void>` | DT-04: grava só a chave da posição, sem versão | — | AV-03, AV-05 |
| `packages/core/src/lesson/interfaces/LessonService.ts` | Modify | `saveStoryAttemptBlockDraft(starId: Id, questionPosition: Integer, assembly: BlockAssembly): Promise<RestResponse>` | `PUT …/block-drafts/:questionPosition`; recebe objetos de domínio, como `registerStoryAttemptApprovedAnswer` (`rest-layer-rules.md`) | — | AV-07, AV-08 |
| `packages/core/src/lesson/use-cases/SaveStoryAttemptBlockDraftUseCase.ts` | Create | `execute({ userId, starId, questionPosition, assembly }): Promise<void>` | Lê conteúdo e tentativa; `StoryAttemptNotFoundError` sem tentativa; `ensureCanSaveBlockDraft`; `BlockAssembly.create`; `saveBlockDraft` | `StoryAttemptsRepository`, `TextBlocksRepository`, `QuestionsRepository` | AV-03 |
| `packages/core/src/lesson/use-cases/index.ts` | Modify | export | — | — | AV-11 |
| `packages/core/src/lesson/use-cases/tests/SaveStoryAttemptBlockDraftUseCase.test.ts` | Create | suíte | Sucesso, sem tentativa, posição que não é a atual, posição que não é de blocos, questão aprovada, montagem inválida; nenhum `replace` | — | AV-03 |
| `packages/core/src/lesson/use-cases/tests/RegisterStoryAttemptApprovedAnswerUseCase.test.ts` | Modify | suíte | Resposta `{ assembly }` guardada só com `assembly` | — | AV-03 |

### packages/lsp

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/lsp/src/DeleguaProvedorLsp.ts` | Modify | `run(code, options?)` | DT-07: entradas em ordem com eco `pergunta → valor`; limite de passos com a mensagem de Q7 na linha do laço; a linha do erro bate com a linha de `BlockProgram`; sem opções, igual a hoje; remove o `console.log` restante | `DeleguaInterpretador` | AV-04 |
| `packages/lsp/src/DeleguaInterpretador.ts` | Modify | construtor com `{ inputs?, maxSteps? }` | Liga `interfaceDeEntrada` e `funcaoVerificarIteracao`; contadores novos a cada `run` | `@designliquido/delegua` | AV-04 |
| `packages/lsp/src/DeleguaProvedorLsp.test.ts` | Create | suíte | CA-08 (cada molde), CA-19, CA-21, CA-46 e a linha do erro em código com várias pilhas | — | AV-04 |

### packages/validation — lesson

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/validation/src/modules/lesson/schemas/blockAssemblySchema.ts` | Create | `blockAssemblySchema` (único export); `blockSchema` recursivo, interno ao arquivo | Forma de `BlockAssemblyDto`; no máximo 200 blocos e 64 KB serializados (DT-06); o tipo é texto não vazio, conferido pelo Core | Zod | AV-05 |
| `packages/validation/src/modules/lesson/schemas/textBlockBlocksSchema.ts` | Create | `textBlockBlocksSchema` | `assembly`, `isRunnable` booleano, `inputs` opcional | `blockAssemblySchema` | AV-05 |
| `packages/validation/src/modules/lesson/schemas/storyAttemptBlockDraftSchema.ts` | Create | `storyAttemptBlockDraftSchema = { assembly }` | Corpo da rota nova | `blockAssemblySchema` | AV-05 |
| `packages/validation/src/modules/lesson/schemas/textBlockSchema.ts` | Modify | `textBlockSchema` | Aceita `blocks`; exige os dados e descrição não vazia nesse tipo; rejeita os dados nos demais; rejeita `picture`, `isRunnable`, `audio` e `lottie` em `blocks` | `textBlockBlocksSchema` | AV-05 |
| `packages/validation/src/modules/lesson/schemas/storyAttemptApprovedAnswerSchema.ts` | Modify | união de `answer` | Inclui `{ assembly }` | `blockAssemblySchema` | AV-05 |
| `packages/validation/src/modules/lesson/schemas/index.ts` | Modify | exports | — | — | AV-11 |

### apps/server

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/server/src/database/drizzle/models/lesson/story-attempt-model.ts` | Modify | `blockDrafts: jsonb('block_drafts').notNull().default(sql\`'{}'::jsonb\`)` | DT-04 | — | AV-05 |
| `apps/server/src/database/drizzle/migrations/0013_add_story_attempt_block_drafts.sql` | Generate | Fonte: o model acima. Comando: `pnpm --filter @stardust/server run db:generate -- --name add_story_attempt_block_drafts` | Só `ADD COLUMN block_drafts jsonb DEFAULT '{}'::jsonb NOT NULL`; sem backfill, índice, FK, RLS ou grant (a tabela não tem RLS e é lida pelo Server) | — | AV-05 |
| `apps/server/src/database/drizzle/migrations/meta/0013_snapshot.json` | Generate | idem | Saída do mesmo comando | — | AV-05 |
| `apps/server/src/database/drizzle/migrations/meta/_journal.json` | Generate | idem | Entrada 0013 | — | AV-05 |
| `apps/server/src/database/drizzle/mappers/lesson/DrizzleStoryAttemptMapper.ts` | Modify | `toEntity`, `toModel` | Converte o objeto por posição em `blockDrafts` e de volta; objeto vazio vira lista vazia | — | AV-05 |
| `apps/server/src/database/drizzle/repositories/lesson/DrizzleStoryAttemptsRepository.ts` | Modify | `saveBlockDraft(attempt, questionPosition, assembly)`; `replace` | `jsonb_set` na chave, filtrado por `this.ownedAttempt(attempt)` (id e conta verificada, nunca do corpo), sem filtrar nem mudar `version`; `replace` não lista `block_drafts` | `story-attempt-model` | AV-05 |
| `apps/server/src/database/drizzle/mappers/lesson/DrizzleQuestionMapper.ts` | Modify | `toEntity(dto)` | Cria `BlockAssemblyQuestion` e `BlockExecutionQuestion` | Entidades novas | AV-05 |
| `apps/server/src/rest/controllers/lesson/SaveStoryAttemptBlockDraftController.ts` | Create | `handle(http): Promise<RestResponse>` | Lê `userId` da conta autenticada, `starId` e `questionPosition` dos params e `assembly` do corpo; chama o caso de uso; `204` | `SaveStoryAttemptBlockDraftUseCase` | AV-06 |
| `apps/server/src/rest/controllers/lesson/index.ts` | Modify | export | — | — | AV-11 |
| `apps/server/src/rest/controllers/lesson/tests/SaveStoryAttemptBlockDraftController.test.ts` | Create | suíte | Repassa os dados certos, nunca um `userId` do corpo, e responde `204` | — | AV-06 |
| `apps/server/src/app/hono/routers/lesson/StoryAttemptsRouter.ts` | Modify | rota `PUT /star/:starId/block-drafts/:questionPosition` | `verifyAuthentication`, `validate('param', { starId, questionPosition: inteiro ≥ 0 })`, `validate('json', storyAttemptBlockDraftSchema)`, `verifyStarExists`, controller; `404` e `409` pelo mapeamento atual de erros | `DrizzleStoryAttemptsRepository`, `DrizzleTextBlocksRepository`, `DrizzleQuestionsRepository` | AV-05 |
| `apps/server/rest-client/lesson/story-attempts.rest` | Modify | pedido da rota nova | Exemplo com montagem de uma pilha | — | Revisão |
| `apps/server/src/database/seeders/data/seed-catalog.json` | Modify | `tables.stars[slug=logica-de-programacao].texts` e `.questions` | Textos 0–3 sem mudança; 4: `blocks` executável (`definir combustivel = 75`, `mostrar combustivel`); 5: fala que pede para executar; 6: `blocks` executável (`definir combustivel = 75`, `definir reserva = 25.5`, `definir total = combustivel + reserva`, `mostrar total`, saída `100.5`). Questão 7: `block-assembly` com montagem inicial das duas primeiras linhas travadas e a solução com `total` e `mostrar total`. Questão 8: `block-execution` sem entradas, saída aceita `["45"]` para `75 - 30`, cena `lottie` `provisional-ship-panel.json` com reação `any-output` no trecho "ligado" e `showValue` | Arquivo do Studio | MV-01, AV-10 |
| `apps/server/src/tests/fixtures/LessonFixture.ts` | Modify | `createStoryAttempt`, `toDto`, `saveBlockDraft(attempt, questionPosition, assembly)` | Converte a lista `blockDrafts` do DTO no objeto por posição de `block_drafts` ao inserir e de volta ao ler; `toDto` devolve `blockDrafts`; o helper novo grava um rascunho direto no banco (CA-34). Sem teste próprio: é provada pelas suítes de AV-05 | `story-attempt-model` | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/SaveStoryAttemptBlockDraftRoute.test.ts` | Create | suíte da rota | CA-36, CA-37, CA-39 contra o banco real; o efeito gravado é conferido no banco e por um `GET` depois do `PUT` | Fixtures atuais | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/FetchStoryAttemptRoute.test.ts` | Modify | suíte | Tentativa nova com `blockDrafts: []` no corpo esperado; rascunho gravado direto no banco volta em `blockDrafts` (CA-34) | — | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RestartStoryAttemptRoute.test.ts` | Modify | suíte | CA-38: recomeçar apaga a linha com os rascunhos e a próxima leitura volta sem eles | — | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/CompleteStoryAttemptRoute.test.ts` | Modify | suíte | CA-38: concluir apaga a linha com os rascunhos | — | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptApprovedAnswerRoute.test.ts` | Modify | suíte | CA-40 | — | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts` | Modify | suíte | CA-03 | — | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/questions/UpdateQuestionsByStarRoute.test.ts` | Modify | suíte | CA-06, gravação e `400` | — | AV-05 |
| `apps/server/src/tests/hono/routes/lesson/questions/FetchQuestionsByStarRoute.test.ts` | Modify | suíte | CA-06, leitura dos dois tipos pelo mapper | — | AV-05 |

### packages/studio — conteúdo

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `packages/studio/public/projects/story/provisional-ship-panel/lottie.json` | Create | Lottie provisório do painel da nave | Só formas vetoriais, sem imagem ou fonte externa; até 50 KB. Quadro 0 é o painel desligado; os quadros 1–30 ligam o painel; a área central fica livre para o valor que a Web desenha | — | MV-01, VV-05 |

### apps/web — dependência e serviço

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/package.json` | Modify | `dependencies.blockly` | Versão 13 estável, instalada com `pnpm --filter @stardust/web add blockly@^13` | — | AV-11 |
| `pnpm-lock.yaml` | Generate | Fonte: `apps/web/package.json`. Comando: o mesmo `pnpm add` | Saída do pnpm, sem edição manual | — | AV-11 |
| `apps/web/src/rest/services/LessonService.ts` | Modify | `saveStoryAttemptBlockDraft(starId: Id, questionPosition: Integer, assembly: BlockAssembly)` em `StoryAttemptMethods` | `PUT /lesson/attempts/star/:starId/block-drafts/:questionPosition` com `{ assembly: assembly.dto }` | `RestClient` | AV-07, AV-08 |
| `apps/web/src/ui/lesson/hooks/useSaveStoryAttemptBlockDraftAction.ts` | Create | `useSaveStoryAttemptBlockDraftAction(): { saveBlockDraft(starId: string, questionPosition: number, assembly: BlockAssemblyDto): Promise<'saved' \| 'conflict'>; isSavingBlockDraft: boolean }` | Action de domínio: converte os primitivos em `Id`, `Integer` e `BlockAssembly` e chama o service; `409` devolve `'conflict'`; outra falha lança o erro da resposta. Variação aceita do contrato de action de `ui-layer-rules.md`: o `409` não é falha para quem chama, e sim o sinal para reler a tentativa; sem teste próprio, coberto por `useBlockQuestion` e AV-08 | `useRestContext` | AV-07, AV-08 |

### apps/web — animação global

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/global/widgets/components/Animation/types/AnimationRef.ts` | Modify | `playSegment(from: number, to: number): Promise<void>`; `goToFrame(frame: number): void` | Os métodos atuais não mudam | — | AV-07 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/useLottieAnimation.ts` | Modify | ref com `playSegment` e `goToFrame` | `playSegment` toca uma vez e resolve ao terminar; resolve na hora se a animação desmontar | `lottie-react` | AV-07 |
| `apps/web/src/ui/global/widgets/components/Animation/LottieAnimation/tests/useLottieAnimation.test.ts` | Modify | suíte | Trecho tocado, promessa resolvida e desmontagem | — | AV-07 |

### apps/web — editor de blocos

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/index.tsx` | Create | `BlockWorkspace(props: BlockWorkspaceProps)` | `kind: 'question' \| 'example' \| 'history'`, `mode: 'assemble' \| 'run'`, `assembly`, `activity?`, `code`, `status`, `output`, `errorBlockId`, `isLocked`, `canRun`, `canVerify`, `canRestore`, handlers | `useBlockWorkspace` | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlockWorkspaceView.tsx` | Create | `BlockWorkspaceView` | Abas, status, ações do cabeçalho, canvas, Saída no `Console` padrão (abre ao executar) e `AlertDialog` de restauração; `data-block-workspace` na raiz; ações visíveis por `kind` e `mode` (ver detalhamento) | `BlocklyCanvas` (dinâmico), `Console`, `AlertDialog`, `Button` | AV-07 |
| `apps/web/src/ui/global/widgets/components/Console/ConsoleView.tsx` | Modify | botão de fechar e lista | `aria-label` "Fechar console"; com `isScrollable`, lista rolável e painel sem arraste | — | AV-07 |
| `apps/web/src/ui/global/widgets/components/Console/index.tsx` | Modify | `Console` | prop opcional `isScrollable` | — | AV-07 |
| `apps/web/src/ui/global/widgets/components/Console/AnimatedPanel/AnimatedPanelView.tsx` | Modify | `AnimatedPanelView` | prop opcional `isDraggable`, padrão `true` | — | AV-07 |
| `apps/web/src/ui/global/widgets/components/Console/tests/ConsoleView.test.tsx` | Modify | suíte | Lista rolável e nome do botão | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/useBlockWorkspace.ts` | Create | `useBlockWorkspace({ kind, status, output, isRunning, consoleRef, … })` | `activeTab`, `isRestoreDialogOpen`, `statusMessage`, handlers de aba e diálogo; abre o `Console` ao executar | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/tests/BlockWorkspaceView.test.tsx` | Create | suíte | Ações por `kind`/`mode`, rótulos acessíveis, status com ícone e texto | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/tests/useBlockWorkspace.test.ts` | Create | suíte | Abas, mensagens por status, diálogo e abertura do `Console` | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/index.tsx` | Create | `BlocklyCanvas({ assembly, activity?, isReadOnly, errorBlockId, looseBlockIds, onChange })` | Raiz da subárvore que usa o Blockly: só arquivos sob `BlocklyCanvas/` importam `blockly`, e a subárvore só é carregada por `next/dynamic` (DT-11) | `useBlocklyCanvas` | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/BlocklyCanvasView.tsx` | Create | `BlocklyCanvasView({ containerRef })` | Contêiner do workspace | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/useBlocklyCanvas.ts` | Create | `useBlocklyCanvas(params)` | Registra as formas uma vez; injeta o workspace na montagem e chama `dispose` e remove os listeners ao desmontar; aplica leitura, `maxInstances`, campos e blocos travados, contorno de erro e de soltos; emite `BlockAssemblyDto` a cada mudança; não emite enquanto carrega a montagem recebida | `Blockly`, `blockly/*` | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/blockShapes.ts` | Create | `defineBlockShapes(Blockly)` | Uma forma por `BlockType`, com os campos e encaixes do catálogo do Core; validador de nome de variável | `BlockCatalog` | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/blockToolbox.ts` | Create | `createBlockToolbox(activity, assembly)` | Categorias da ordem do catálogo, só tipos permitidos, `×N` e esgotado com `aria-disabled` e nome "… esgotado" | `BlockActivity` | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/blockTheme.ts` | Create | `createBlockTheme(Blockly)` | Cores, fonte e constantes do renderizador a partir dos tokens (D20) | — | AV-07, VV-08 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/blockly/assemblyMapper.ts` | Create | `toBlocklyState(assembly)`, `toAssemblyDto(state)` | Ida e volta sem perda; posição preservada | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/tests/useBlocklyCanvas.test.ts` | Create | suíte | Com o Blockly simulado: injeção e `dispose`, leitura, limites, erro, soltos e emissão | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/tests/blockShapes.test.ts` | Create | suíte | Formas e catálogo listam os mesmos 28 tipos com os mesmos campos e encaixes | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/components/BlockWorkspace/BlocklyCanvas/tests/assemblyMapper.test.ts` | Create | suíte | Ida e volta para montagens com cada forma | — | AV-07 |

### apps/web — página Lesson

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/index.tsx` | Create | `BlockQuestion({ question, isReadOnly?, answer?, onVerify?, onAttemptConflict? })` | Lê do store a tentativa, a posição e o `userAnswer`; chama `useLsp` e a action do rascunho; passa tudo a `useBlockQuestion`; sem ramos de renderização | `useLessonStore`, `useLsp`, `useSaveStoryAttemptBlockDraftAction` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockQuestionView.tsx` | Create | `BlockQuestionView` | Desktop: cena à esquerda e editor à direita. Mobile: cena acima do editor. Sem cena, editor na largura toda. Com `isReadOnly` (histórico), só `BlockWorkspace kind='history'` com a montagem aprovada | `BlockWorkspace`, `BlockSceneCard` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/useBlockQuestion.ts` | Create | `useBlockQuestion(params)` | Contrato de "Estado da questão de blocos na Web" | Core | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/tests/BlockQuestionView.test.tsx` | Create | suíte | Composição com e sem cena e modo leitura | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/tests/useBlockQuestion.test.ts` | Create | suíte | CA-18 a CA-30, CA-32, CA-33, CA-35, CA-43 | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/index.tsx` | Create | `BlockSceneCard({ scene, runId, outputs, onStateChange })` | Monta a URL (`createAsLottiesStory()` ou a pasta de imagens da história) e lê a preferência de movimento | `useFileStorage`, `useReducedMotion`, `useBlockSceneCard` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/BlockSceneCardView.tsx` | Create | `BlockSceneCardView` | `SceneCard` com `idle`, `reacting` e `failed`; valor sobre a cena; legenda; falha com "Não foi possível carregar a cena", descrição e Tentar novamente | `Animation`, `Button` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/useBlockSceneCard.ts` | Create | `useBlockSceneCard({ scene, runId, outputs, isReducedMotion, onStateChange })` | Volta ao início quando `runId` muda; aplica `scene.getReactions(outputs)` em ordem; movimento reduzido mostra só o quadro final; `status`, `value`, `animationRef`, `loadKey`, `handleLoad`, `handleLoadError`, `handleRetry` | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/tests/BlockSceneCardView.test.tsx` | Create | suíte | Estados, acessibilidade e legenda | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion/BlockSceneCard/tests/useBlockSceneCard.test.ts` | Create | suíte | CA-41, CA-42, CA-43 | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/useStoryQuestion.ts` | Modify | `QuestionWidgetProps.onVerify?: () => void` e `onAttemptConflict?: () => Promise<void>`; `WIDGETS` com os dois tipos novos | Os dois tipos usam `BlockQuestion`; o enunciado continua como bloco de texto acima | `BlockQuestion` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/index.tsx` | Modify | `StoryQuestion({ onVerify, onAttemptConflict })` | Repassa as duas props | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/CurrentQuestion/index.tsx` | Modify | `CurrentQuestion({ question, onVerify, onAttemptConflict })` | idem | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/StoryQuestionView.tsx` | Modify | props `onVerify` e `onAttemptConflict` | Repassa ao `Widget` | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/useStoryQuestion.test.ts` | Modify | suíte | Os dois tipos novos resolvem `BlockQuestion` | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests/StoryQuestionView.test.tsx` | Modify | suíte | `onVerify` e `onAttemptConflict` chegam ao widget | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/useStoryBlock.ts` | Modify | retorno com `isBlocks` e `blocks: TextBlockBlocks \| null` | `isBlocks` verdadeiro no tipo `blocks`; `blocks` com os dados do exemplo, `null` nos demais; o Entry Point atual já espalha o retorno na View | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/StoryBlockView.tsx` | Modify | ramo `blocks` | Fala com a descrição, seguida de `BlockExample` com os dados de blocos; a View não executa nada | `BlockExample` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/index.tsx` | Create | `BlockExample({ blocks: TextBlockBlocks })` | Chama `useLsp` e passa `lspProvider` a `useBlockExample` | `useLsp`, `useBlockExample` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/BlockExampleView.tsx` | Create | `BlockExampleView` | `BlockWorkspace kind='example'` na largura do histórico, com Executar quando `isRunnable`; sem cena | `BlockWorkspace` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/useBlockExample.ts` | Create | `useBlockExample({ blocks, lspProvider }): { assembly, code, status: 'idle' \| 'running' \| 'technical', output, errorBlockId, isLocked, handleRun }` | Gera o programa pelo Core; `run(code, { inputs, maxSteps: BLOCK_PROGRAM_MAX_STEPS })`; trava durante a execução; marca o bloco do erro; descarta o resultado que chega depois de desmontar; nenhuma chamada ao Server | Core | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/tests/BlockExampleView.test.tsx` | Create | suíte | Exemplo de montagem e executável, com e sem saída | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/BlockExample/tests/useBlockExample.test.ts` | Create | suíte | CA-18 e CA-20 no exemplo, trava, falha técnica e desmontagem | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/useStoryBlock.test.ts` | Modify | suíte | `isBlocks` e `blocks` | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryBlock/tests/StoryBlockView.test.tsx` | Modify | suíte | Exemplo de montagem e executável | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/StudentAnswerView.tsx` | Modify | ramo dos tipos de blocos | Mostra `BlockQuestion` em modo leitura com a resposta aprovada | `BlockQuestion` | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/tests/StudentAnswerView.test.tsx` | Modify | suíte | CA-31 | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/useStoryFooter.ts` | Modify | `getFooterState`; `OWN_ENTER_SELECTOR` | Questão de blocos sem verificação fica `disabled` (nunca `check`); Enter dentro de `[data-block-workspace]` não aciona o rodapé | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/index.tsx` | Modify | prop `feedbackDetail` | Repassa à View | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/StoryFooterView.tsx` | Modify | prop `feedbackDetail: string \| null` | Linha de explicação abaixo do título no banner, só quando existe (DT-13) | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/useStoryFooter.test.ts` | Modify | suíte | Estado de blocos e Enter no workspace | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests/StoryFooterView.test.tsx` | Modify | suíte | Banner com e sem explicação | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/useLessonPage.ts` | Modify | retorno com `feedbackDetail` e `handleAttemptConflict`; `getFeedbackMessage(userAnswer)` sem mudança | `handleAttemptConflict` é o `reloadAttempt` da fila atual. `feedbackDetail` vem de `question.getFeedbackFor(userAnswer)` nas questões de blocos verificadas; com resposta incorreta, acrescenta "A nave perdeu 1 de energia."; nulo nas demais. `handleVerify` e `handleRetry` não mudam | Core | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/LessonPageView.tsx` | Modify | props `feedbackDetail` e `handleAttemptConflict` | Passa `onVerify` e `onAttemptConflict` a `StoryQuestion` e `feedbackDetail` a `StoryFooter` | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/useLessonPage.test.ts` | Modify | suíte | `feedbackDetail` nos três casos e verificação de uma resposta de blocos pelos fluxos atuais | — | AV-07 |
| `apps/web/src/ui/lesson/widgets/pages/Lesson/tests/LessonPageView.test.tsx` | Modify | suíte | Repasse das props novas | — | AV-07 |

### apps/web — integração

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/web/tests/lesson/pages/lesson-block-programming.page.test.ts` | Create | suíte da rota | Jornadas de AV-08 | `ServerMock`, `BrowserErrorsFixture` | AV-08 |

### apps/backoffice

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `apps/backoffice/src/rest/services/LessonService.ts` | Modify | `saveStoryAttemptBlockDraft` | Cumpre a interface; o Backoffice não a chama | `RestClient` | AV-11 |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/useMdx.ts` | Modify | caso `blocks` em `parseTextBlocksToMdx` | Mostra a descrição como `Text`, codificada como no tipo `default` | — | AV-09 |
| `apps/backoffice/src/ui/global/widgets/components/Mdx/tests/useMdx.test.ts` | Modify | suíte | Bloco `blocks` vira `Text` com a descrição | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/types.ts` | Modify | `SupportedTextBlockType` com `'blocks'`; `AddableTextBlockType = Exclude<SupportedTextBlockType, 'lottie' \| 'blocks'>` | O tipo impede adicionar `blocks` | — | AV-11 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/useLessonStoryPage.ts` | Modify | conversões de e para o DTO | Os dados de blocos atravessam leitura, edição de outros blocos, reordenação e gravação | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/tests/useLessonStoryPage.test.ts` | Modify | suíte | CA-47 | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/useTextBlockCard.ts` | Modify | `isBlocks: boolean` no retorno | Verdadeiro só no tipo `blocks`, com áudio, imagem e execução indisponíveis | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/useTextBlockCard.test.ts` | Modify | suíte | `isBlocks` | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/TextBlockCardView.tsx` | Modify | prop `isBlocks` | Mostra `BlockExampleDetails` no lugar do campo de conteúdo | `BlockExampleDetails` | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/TextBlockCardView.test.tsx` | Modify | suíte | Card `blocks` sem campo editável | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockTypeBadge/BlockTypeBadgeView.tsx` | Modify | `TYPE_CLASSNAME.blocks` | Cor própria, diferente das atuais | — | AV-11, MV-02 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockExampleDetails/index.tsx` | Create | `BlockExampleDetails` | Alias da View | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockExampleDetails/BlockExampleDetailsView.tsx` | Create | `BlockExampleDetailsView({ description: string; blocks: TextBlockBlocksDto })` | Descrição, executável sim ou não, número de blocos, número de entradas e o aviso; texto puro | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockExampleDetails/tests/BlockExampleDetailsView.test.tsx` | Create | suíte | Dados e aviso | — | AV-09 |
| `apps/backoffice/src/ui/lesson/contexts/QuizContext/QuizContextValue.ts` | Modify | `AddableQuestionType = Exclude<QuestionType, 'block-assembly' \| 'block-execution'>`; `addQuestion(questionType: AddableQuestionType)` | Os tipos novos não podem ser adicionados | — | AV-11 |
| `apps/backoffice/src/ui/lesson/contexts/QuizContext/useQuizContextProvider.ts` | Modify | `addQuestion(questionType: AddableQuestionType)` | Carrega questões de qualquer tipo pelo `QuestionFactory`; `addQuestion` só com os cinco tipos atuais | — | AV-09 |
| `apps/backoffice/src/ui/lesson/contexts/QuizContext/tests/useQuizContextProvider.test.ts` | Create | suíte | Carrega e reordena questões de blocos sem erro e devolve os DTOs iguais | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuizArranger/QuizArrangerView.tsx` | Modify | `QUESTION_TYPE_LABELS` | `block-assembly`: "Montagem com blocos"; `block-execution`: "Execução com blocos" | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuizArranger/tests/QuizArrangerView.test.tsx` | Create | suíte | Rótulos dos tipos novos | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuizBank/QuizBankView.tsx` | Modify | `onSelectQuestion(questionType: AddableQuestionType)` | Botões só dos tipos atuais | — | AV-11 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/QuestionEditorView.tsx` | Modify | ramo dos tipos novos | Mostra `BlockQuestionSummary` | `BlockQuestionSummary` | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/BlockQuestionSummary/index.tsx` | Create | `BlockQuestionSummary` | Lê a questão selecionada do `QuizContext` e passa o DTO à View | `useQuizContext` | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/BlockQuestionSummary/BlockQuestionSummaryView.tsx` | Create | `BlockQuestionSummaryView({ question: BlockAssemblyQuestionDto \| BlockExecutionQuestionDto })` | Resumo de CA-48, texto puro | — | AV-09 |
| `apps/backoffice/src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/BlockQuestionSummary/tests/BlockQuestionSummaryView.test.tsx` | Create | suíte | Os dois tipos | — | AV-09 |

### scripts e documentação

| Path | Change | Declaration | Contract | Dependencies | Tests |
| --- | --- | --- | --- | --- | --- |
| `scripts/seed-local-assets.mjs` | Modify | Lotties de história | Também recolhe os Lotties de cena das questões (DT-14); envia e confere `lotties/story/<arquivo>`; mesma policy | Catálogo e Studio | MV-01 |
| `scripts/seed-staging-assets.mjs` | Modify | `buildStagingUploadPlan(environment, options)` | CA-50; continua sem listar, apagar ou mudar policy | Catálogo e Studio | AV-10 |
| `scripts/tests/seed-staging-assets.test.mjs` | Modify | suíte | A fixture ganha uma questão com cena Lottie; CA-50; arquivo compartilhado por texto e questão enviado uma vez | — | AV-10 |
| `documentation/infrastructure.md` | Modify | dependências da Web | Registra `blockly` 13, uso e motivo; Lotties de cena no passo de assets do CD de staging | — | Revisão |
| `documentation/architecture.md` | Modify | módulo Lesson | Programação em blocos: Core dono do catálogo, gerador e avaliador; Blockly só na Web; rota de rascunho; `block_drafts` | — | Revisão |
| `documentation/tooling.md` | Modify | seed local e de staging | Lotties de cena das questões entre os arquivos enviados | — | Revisão |

## Detalhamento técnico por camada afetada

- **Core:**
  - estruturas imutáveis, sem dependência de UI, de Blockly ou de Delégua;
  - `BlockProgram` só gera texto;
  - quem executa é o `LspProvider` (porta global), injetado na Web;
  - as entidades de questão seguem `OpenQuestion`: `create(dto)` valida tudo e `dto` devolve o mesmo
    conteúdo;
  - `StoryAttempt.registerApprovedAnswer` continua sem reavaliar.
- **Validation:**
  - é a fronteira das rotas;
  - o schema de questões continua `z.array(z.any())` no `PUT` de questões, e o `QuestionFactory`
    devolve `400` pelo `ValidationError`, como hoje;
  - `blockAssemblySchema` limita profundidade pela contagem total de blocos.
- **Server:**
  - a rota nova segue as demais da tentativa: autenticação, validação, `verifyStarExists` e controller
    fino;
  - o `userId` vem de `http.getAccountId()`;
  - erros de domínio viram `404`/`409` pelo mapeamento atual.
- **LSP:**
  - `DeleguaInterpretador` recebe as opções a cada `run`, cria contadores novos e nunca reaproveita o
    estado de uma execução anterior;
  - o limite conta toda passagem de laço (`enquanto` e `para`).
- **Web — `BlockWorkspaceView`:**
  - abas `Blocos` e `Código` com `role="tablist"`;
  - Código mostra `code` no `CodeListing` em leitura;
  - status curto com ícone e texto, em região `polite`;
  - ações por modalidade:

| `kind` / `mode` | Ações no cabeçalho |
| --- | --- |
| `question` / `assemble` | Restaurar, Verificar resposta |
| `question` / `run` | Restaurar, Executar, Verificar resposta |
| `example`, não executável | nenhuma |
| `example`, executável | Executar com contorno |
| `history` | nenhuma |

  - ações de 32 px no Desktop e 44 px no Mobile;
  - no Mobile, Restaurar é só ícone, com `aria-label` "Restaurar montagem inicial".
- **Web — `BlocklyCanvas`:**
  - usa a navegação de teclado do Blockly v13 e o leitor de tela do núcleo;
  - `modalInputs` no Mobile;
  - `Events.disableOrphans` fica desligado, para os soltos continuarem visíveis e destacados;
  - montagem travada liga `setIsReadOnly(true)`; bloco travado liga `setMovable(false)`,
    `setDeletable(false)` e `setEditable(false)`; campo fixo fica não editável e mostra cadeado;
  - o banco é a toolbox de categorias; no Mobile, trilho de categorias com painel sobreposto (CA-13).
- **Web — página:**
  - `BlockQuestion` põe a resposta com `setUserAnswer(UserAnswer.create(value))` e chama `onVerify` no
    mesmo tique;
  - o resultado volta pelo `userAnswer` do store;
  - `handleRetry` limpa o `userAnswer`, e o hook da questão volta a `idle` mantendo a montagem.
- **Backoffice:**
  - nenhum campo editável novo;
  - remover usa as confirmações atuais;
  - os resumos são texto do React, sem `Mdx`.

## Runtime Flow

```mermaid
sequenceDiagram
  participant A as Aluno
  participant BQ as BlockQuestion (Web)
  participant Core as Core (BlockProgram/Question)
  participant LSP as DeleguaProvedorLsp
  participant LP as useLessonPage
  participant S as Server
  A->>BQ: edita a montagem
  BQ->>Core: BlockAssembly.create / BlockProgram.create
  BQ-->>S: PUT …/block-drafts/:pos (1 s depois)
  A->>BQ: Verificar resposta
  BQ->>Core: hasLooseBlocks?
  alt soltos
    BQ-->>A: orientação, sem custo
  else execução
    BQ->>LSP: run(code, { inputs, maxSteps })
    LSP-->>BQ: outputs / errorMessage / errorLine
  end
  BQ->>LP: setUserAnswer + onVerify
  LP->>Core: question.verifyUserAnswer
  alt correta
    LP-->>S: POST approved-answers { assembly }
  else incorreta
    LP-->>S: POST incorrect-answers (−1 energia)
  end
```

1. **Leitura:**
   - a página RSC carrega a estrela como hoje;
   - a Web monta a `StorySequence`: `TextBlock.create` aceita `blocks` e o `QuestionFactory` produz os
     tipos novos;
   - `GET /lesson/attempts/star/:starId` devolve a tentativa com `blockDrafts`.
2. **Questão atual:** `BlockQuestion` começa com `attempt.getBlockDraft(posição)` ou a montagem inicial
   da atividade. Cada mudança refaz, no Core, o código, os limites e os soltos.
3. **Rascunho:**
   - 1 s depois da última mudança, e ao sair da questão, a action grava;
   - o Server confere a posição e grava só aquela chave, sem versão;
   - um `409` faz a action devolver `'conflict'`, e `BlockQuestion` chama `onAttemptConflict`: a página relê
     a tentativa pelo `reloadAttempt` da fila atual;
   - outra falha mostra o aviso com Tentar novamente, que repete a última gravação; a edição
     continua.
4. **Executar:**
   - trava a montagem e volta a cena ao início;
   - `run(code, { inputs, maxSteps })`;
   - mostra as saídas e aplica as reações;
   - erro do programa: marca o bloco da linha e escreve "Bloco …: mensagem";
   - destrava. Nada vai ao Server.
5. **Verificar resposta:**
   - montagem vazia deixa o botão desabilitado; soltos geram orientação sem custo;
   - cena em falha deixa o botão desabilitado com o aviso;
   - fora isso, trava a montagem. Na questão de execução, volta a cena ao início e executa de novo;
   - põe a resposta e chama `handleVerify`, que compara no Core e segue `approveAnswer` ou
     `rejectAnswer` pela fila atual;
   - o banner mostra a explicação da questão;
   - uma exceção fora do programa mostra a falha técnica, sem escrita e sem custo.
6. **Depois do resultado:**
   - **Aprovada:** a montagem fica em leitura e o banco some; a execução mantém Executar.
   - **Incorreta:** a edição volta, Verificar fica desabilitado até Tentar novamente e a energia segue
     a regra atual, inclusive o diálogo de energia esgotada.
7. **Restaurar:** confirma se há mudanças, volta à montagem inicial e grava o rascunho. A energia não
   muda.
8. **Histórico:** a questão aprovada usa `getApprovedAnswer(posição).assembly` em `kind='history'`.
   Exemplos usam `kind='example'`; executar um exemplo nunca fala com o Server.
9. **Recomeçar e concluir:** `DELETE` e a conclusão apagam a linha da tentativa, e com ela
   `block_drafts`. O próximo `GET` cria uma tentativa vazia.
10. **Concorrência:**
    - rascunho e respostas não disputam a versão (DT-04);
    - duas abas na mesma questão: vale o último rascunho gravado, e a outra aba o vê na próxima leitura;
    - uma aba atrasada que grava depois do avanço recebe `409` e relê a tentativa.
11. **Autorização:** toda leitura e escrita da tentativa usa o `userId` da sessão; nenhum id de usuário
    vem do corpo ou dos params.

**Ordem de publicação.** Um Server ou uma Web que não conhece os tipos novos lança erro ao ler a
história, nos textos ou nas questões. A regra é publicar os dois antes do conteúdo.

- **Staging, exceção aceita:**
  - o CD do Server envia os assets, recarrega o catálogo e publica o Server;
  - a Web sai por outro workflow;
  - até os dois estarem no ar, só `logica-de-programacao` de staging falha;
  - o E2E de release roda depois disso.
- **Produção:**
  - o seed não roda lá e nenhuma história ganha blocos nesta entrega;
  - conteúdo com blocos só entra depois do Server e da Web com este suporte, e do Lottie da cena em
    `lotties/story/`;
  - voltar qualquer um dos dois a uma versão anterior exige retirar antes esse conteúdo;
  - a migration só adiciona uma coluna com padrão e é compatível com a versão anterior do Server.

# Verification Contract

## Shared setup

- **Core, LSP, Web e Backoffice (Jest e `node --test`):**
  - sem serviços;
  - fakers do Core com valores fixos nos casos de uso, por causa do gate de mutação;
  - nos testes de widget o Blockly é simulado na fronteira de `blockly`, e o `LspProvider` por um
    dublê;
  - o LSP usa o interpretador real.
- **Server:**
  - Docker local e `pnpm --filter @stardust/server run db:test`;
  - `HonoFixture`, `SupabaseFixture`, `AuthFixture` e `SpaceFixture`, com as estrelas e tentativas
    criadas removidas em `afterEach`;
  - duas contas de aluno de fixture para CA-37.
- **Web integração:**
  - `apps/web/playwright.config.ts` e `ServerMock` stateless, com conteúdo e tentativas inline;
  - o Lottie da cena é respondido com `page.route`, inclusive na falha;
  - erros provocados ficam em `browserErrors.allow(...)`.
- **Manual e visual:**
  - `.env.local` da raiz;
  - `db:test`, `db:seed` e `pnpm --filter @stardust/server run storage:seed`;
  - Server em `http://localhost:3334`, Web em `http://localhost:3000` e Backoffice pelo fluxo de
    `documentation/playwright.md`, em terminais separados;
  - contas por `eval "$(node ./scripts/export-web-app-e2e-env.mjs --seed)"` e
    `eval "$(node ./scripts/export-backoffice-app-e2e-env.mjs --seed)"`;
  - nenhuma credencial é escrita.
- **Estado inicial e limpeza:**
  - MV-01 começa e termina com "Recomeçar história" em `logica-de-programacao`;
  - MV-02 anota a ordem dos itens antes de mover e a restaura no fim.
- **Doop:** Doop MCP conectado ao canvas `StarDust` (`get_canvas`).
- **Ao terminar:** encerrar só os processos iniciados para a verificação.

## Automated

### AV-01 — Montagem, catálogo, programa, atividade, cena e exemplo

**Criteria:** CA-01, CA-02, CA-07, CA-09, CA-10, CA-11, CA-12, CA-41
**Target / boundary:** `packages/core/src/lesson/domain/structures/tests/` (`BlockAssembly`,
`BlockProgram`, `BlockActivity`, `BlockScene`, `TextBlockBlocks`, `TextBlock`)
**Command:** `pnpm --filter @stardust/core run test:unit -- src/lesson/domain/structures/tests/BlockAssembly.test.ts src/lesson/domain/structures/tests/BlockProgram.test.ts src/lesson/domain/structures/tests/BlockActivity.test.ts src/lesson/domain/structures/tests/BlockScene.test.ts src/lesson/domain/structures/tests/TextBlockBlocks.test.ts src/lesson/domain/structures/tests/TextBlock.test.ts`
**Approval condition:**
- os seis arquivos passam;
- `BlockProgram` tem um caso por `BlockType` (28) e casos de aninhamento, escape e encaixe vazio;
- cada rejeição tem caso próprio.

### AV-02 — Questões e tentativa

**Criteria:** CA-04, CA-05, CA-21, CA-22, CA-23, CA-24
**Target / boundary:** `packages/core/src/lesson/domain/entities/tests/BlockAssemblyQuestion.test.ts`,
`BlockExecutionQuestion.test.ts` e `StoryAttempt.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/lesson/domain/entities/tests/BlockAssemblyQuestion.test.ts src/lesson/domain/entities/tests/BlockExecutionQuestion.test.ts src/lesson/domain/entities/tests/StoryAttempt.test.ts`
**Approval condition:**
- os três passam;
- os casos de `StoryAttempt` não diminuem em quantidade nem em `expect`.

### AV-03 — Casos de uso e mutação

**Criteria:** CA-36, CA-40
**Target / boundary:** `packages/core/src/lesson/use-cases/tests/SaveStoryAttemptBlockDraftUseCase.test.ts`
e `RegisterStoryAttemptApprovedAnswerUseCase.test.ts`
**Command:** `pnpm --filter @stardust/core run test:unit -- src/lesson/use-cases/tests/SaveStoryAttemptBlockDraftUseCase.test.ts src/lesson/use-cases/tests/RegisterStoryAttemptApprovedAnswerUseCase.test.ts`; depois `pnpm --filter @stardust/core run test:mutation --files src/lesson/use-cases/SaveStoryAttemptBlockDraftUseCase.ts src/lesson/use-cases/RegisterStoryAttemptApprovedAnswerUseCase.ts`
**Approval condition:**
- os dois passam;
- o score de mutação é de ao menos 70% no arquivo novo e não cai no alterado.

### AV-04 — Interpretador com entradas e limite de passos

**Criteria:** CA-08, CA-19, CA-20, CA-21, CA-46
**Target / boundary:** `packages/lsp/src/DeleguaProvedorLsp.test.ts`, com o
`@designliquido/delegua` real
**Command:** `pnpm --filter @stardust/lsp run test:unit`
**Approval condition:**
- todos passam, incluindo o teste atual de `DeleguaConfiguracaoParaEditorMonaco`;
- cada molde do catálogo executa, com o código gerado pelo `BlockProgram` do Core, como exige
  `delegua-rules.md` para Delégua montado em TypeScript;
- a linha do erro aponta a mesma linha de `BlockProgram`;
- sem opções, o resultado de programas de referência é igual ao de antes da mudança;
- nenhum resultado é simulado em JavaScript.

### AV-05 — Rotas e persistência

**Criteria:** CA-03, CA-04, CA-06, CA-34, CA-36, CA-37, CA-38, CA-39, CA-40
**Target / boundary:** em `apps/server/src/tests/hono/routes/lesson/`:
`story-attempts/SaveStoryAttemptBlockDraftRoute.test.ts`, `story-attempts/RegisterStoryAttemptApprovedAnswerRoute.test.ts`,
`story-attempts/FetchStoryAttemptRoute.test.ts`, `story-attempts/RestartStoryAttemptRoute.test.ts`,
`story-attempts/CompleteStoryAttemptRoute.test.ts`,
`text-blocks/UpdateTextBlocksByStarRoute.test.ts`, `questions/UpdateQuestionsByStarRoute.test.ts` e
`questions/FetchQuestionsByStarRoute.test.ts`
**Command:** `pnpm --filter @stardust/server run db:test`, depois `pnpm --filter @stardust/server run test:hono src/tests/hono/routes/lesson/story-attempts/SaveStoryAttemptBlockDraftRoute.test.ts src/tests/hono/routes/lesson/story-attempts/RegisterStoryAttemptApprovedAnswerRoute.test.ts src/tests/hono/routes/lesson/story-attempts/FetchStoryAttemptRoute.test.ts src/tests/hono/routes/lesson/story-attempts/RestartStoryAttemptRoute.test.ts src/tests/hono/routes/lesson/story-attempts/CompleteStoryAttemptRoute.test.ts src/tests/hono/routes/lesson/text-blocks/UpdateTextBlocksByStarRoute.test.ts src/tests/hono/routes/lesson/questions/UpdateQuestionsByStarRoute.test.ts src/tests/hono/routes/lesson/questions/FetchQuestionsByStarRoute.test.ts`
**Approval condition:**
- passa contra o banco real, com `story_attempts.block_drafts`, `version`, `stars.texts` e
  `stars.questions` lidos depois de cada pedido;
- as rotas de questões provam o `QuestionFactory` com os dois tipos novos (CA-04, CA-06);
- esta suíte também prova os schemas, porque `@stardust/validation` não tem script de teste.

### AV-06 — Controller do rascunho

**Criteria:** CA-36
**Target / boundary:** `apps/server/src/rest/controllers/lesson/tests/SaveStoryAttemptBlockDraftController.test.ts`
**Command:** `pnpm --filter @stardust/server run test:unit -- src/rest/controllers/lesson/tests/SaveStoryAttemptBlockDraftController.test.ts`
**Approval condition:** passa; o `userId` vem só da conta autenticada.

### AV-07 — Widgets e hooks da Web

**Criteria:** CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-19, CA-20, CA-21, CA-22, CA-23, CA-24,
CA-25, CA-26, CA-27, CA-28, CA-29, CA-30, CA-31, CA-32, CA-33, CA-35, CA-41, CA-42, CA-43, CA-44,
CA-45
**Target / boundary:** testes de `BlockWorkspace` (e filhos), `BlockQuestion` (e `BlockSceneCard`),
`StoryQuestion`, `StoryBlock` (e `BlockExample`), `StudentAnswer`, `StoryFooter`, a raiz de `Lesson` e `LottieAnimation`
**Command:** `pnpm --filter @stardust/web run test:unit -- src/ui/lesson/widgets/components/BlockWorkspace src/ui/lesson/widgets/pages/Lesson/QuizStage/BlockQuestion src/ui/lesson/widgets/pages/Lesson/StoryQuestion/tests src/ui/lesson/widgets/pages/Lesson/StoryBlock src/ui/lesson/widgets/pages/Lesson/StoryHistory/StudentAnswer/tests src/ui/lesson/widgets/pages/Lesson/StoryFooter/tests src/ui/lesson/widgets/pages/Lesson/tests src/ui/global/widgets/components/Animation/LottieAnimation/tests`
**Approval condition:**
- todos passam, com contagem conferida;
- `blockShapes.test.ts` compara os 28 tipos com o `BlockCatalog`;
- `useBlockQuestion` cobre rascunho (pausa, saída, falha e nova tentativa), soltos, falha técnica,
  verificação nas duas modalidades, trava, aprovação, banner de erro e restauração;
- nenhum teste existente perde casos ou `expect`.

### AV-08 — Jornadas no navegador

**Criteria:** CA-13, CA-14, CA-15, CA-16, CA-17, CA-18, CA-20, CA-21, CA-22, CA-23, CA-24, CA-26,
CA-27, CA-28, CA-30, CA-31, CA-32, CA-33, CA-34, CA-35, CA-41, CA-42, CA-43, CA-45
**Target / boundary:** `apps/web/tests/lesson/pages/lesson-block-programming.page.test.ts` e, sem
mudança, `apps/web/tests/lesson/pages/lesson.page.test.ts`
**Command:** `pnpm --filter @stardust/web run test:integration tests/lesson/pages/lesson-block-programming.page.test.ts tests/lesson/pages/lesson.page.test.ts`
**Approval condition:** passam as jornadas:
- executar um exemplo;
- aprovar uma questão de montagem;
- errar e depois acertar uma de execução, com a cena reagindo e a energia caindo uma vez;
- blocos soltos sem custo;
- retomar o rascunho depois de recarregar;
- falha ao salvar e nova tentativa;
- falha técnica sem custo;
- laço infinito interrompido;
- falha da cena bloqueando a verificação;
- restaurar com confirmação e cancelamento;
- histórico com a montagem aprovada;
- operação só por teclado, com Enter sem acionar o rodapé;
- movimento reduzido;
- 390×844 sem rolagem horizontal, com textos longos cortados.

As capturas de VV saem desta suíte com `CAPTURE_STORY_SCREENSHOTS=1`. A suíte atual da lição passa
sem mudança de resultado.

### AV-09 — Studio

**Criteria:** CA-47, CA-48
**Target / boundary:** em `apps/backoffice/src/ui/`: `useMdx.test.ts`, `useLessonStoryPage.test.ts`,
`useTextBlockCard.test.ts`, `TextBlockCardView.test.tsx`, `BlockExampleDetailsView.test.tsx`,
`useQuizContextProvider.test.ts`, `QuizArrangerView.test.tsx` e `BlockQuestionSummaryView.test.tsx`
**Command:** `pnpm --filter @stardust/backoffice run test:unit -- src/ui/global/widgets/components/Mdx/tests/useMdx.test.ts src/ui/lesson/widgets/pages/LessonStory/tests/useLessonStoryPage.test.ts src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/useTextBlockCard.test.ts src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/tests/TextBlockCardView.test.tsx src/ui/lesson/widgets/pages/LessonStory/TextBlocks/TextBlockCard/BlockExampleDetails/tests/BlockExampleDetailsView.test.tsx src/ui/lesson/contexts/QuizContext/tests/useQuizContextProvider.test.ts src/ui/lesson/widgets/pages/LessonQuizPage/QuizArranger/tests/QuizArrangerView.test.tsx src/ui/lesson/widgets/pages/LessonQuizPage/QuestionEditor/BlockQuestionSummary/tests/BlockQuestionSummaryView.test.tsx`
**Approval condition:**
- os oito passam;
- o corpo do `PUT` é comparado por inteiro depois de editar outro bloco, mover e remover.

### AV-10 — Plano de envio para staging e catálogo do seed

**Criteria:** CA-50
**Target / boundary:** `scripts/tests/seed-staging-assets.test.mjs` e, sem mudança nele,
`scripts/tests/seed-database.test.mjs`, que lê o catálogo alterado
**Command:** `node --test scripts/tests/seed-database.test.mjs scripts/tests/seed-staging-assets.test.mjs`
**Approval condition:** passam sem rede, com um caso para cada recusa e o bucket fixo conferido.

### AV-11 — Checagens de base

**Criteria:** CA-01, CA-04, CA-13, CA-47, CA-48
**Scope:** `@stardust/core`, `@stardust/lsp`, `@stardust/validation`, `@stardust/server`,
`@stardust/web` e `@stardust/backoffice`; scripts e documentação.
**Checks:**
- `pnpm run check:code -w <workspace>` e `pnpm run check:types -w <workspace>` nos seis;
- `git fetch origin` e `pnpm --filter @stardust/<workspace> run check:complexity` nos seis;
- `pnpm run check:architecture`;
- `pnpm run check:test-integrity`;
- `pnpm run check:spec-implementation --require-plan documentation/features/lesson/block-programming/spec.md`;
- `pnpm run check:changed` por último, agindo sobre o que ele pular;
- no CI: cobertura de linhas e ramos alterados em Core, Server e Web, e o gate de mutação dos casos de
  uso do Core.

**Approval condition:**
- todos passam;
- nenhuma função nova ou alterada acima do limite de erro de complexidade;
- `blockly` só é importado por arquivos sob `BlocklyCanvas/`.

### AV-12 — Qualidade web da lição

**Criteria:** CA-51
**Target / boundary:** rota `lesson` de `scripts/web-quality.config.json`, já configurada
**Command:** `pnpm run check:web-quality --route lesson --seed`, com o Server local em execução
**Approval condition:**
- duas medições: a primeira **antes da primeira edição de código**, como base; a segunda com a entrega
  pronta e o banco semeado;
- a segunda atinge todos os mínimos;
- uma métrica abaixo é registrada com os números das duas medições e corrigida, sem baixar mínimos.

## Manual

### MV-01 — Exemplos, questões e histórico

**Criteria:** CA-18, CA-22, CA-24, CA-31, CA-34, CA-41, CA-45, CA-49
**Tool / setup:** Playwright CLI, 1440×900 e depois 390×844; stack local do Shared setup, com a conta
de aluno do seed.
**Procedure:**
1. Abrir `/lesson/logica-de-programacao` e recomeçar a história, se houver tentativa.
2. Ler até o segundo exemplo de blocos (posição 6), executar e conferir a Saída `100.5`.
3. Na questão de montagem, completar e aprovar.
4. Na questão de execução, montar parte do programa, esperar 1 s e recarregar; conferir o rascunho.
5. Completar, executar, ver o painel reagir com o valor e aprovar.
6. Conferir as duas questões no histórico.
7. Recomeçar a história.

**Approval condition:**
- o visual segue os CAs listados nos dois viewports;
- `2xx` no `GET` da tentativa, em `PUT …/block-drafts/…`, em `POST approved-answers`, em
  `PATCH …/continuation` e no arquivo do Lottie;
- console sem erros.

### MV-02 — Studio com blocos

**Criteria:** CA-47, CA-48
**Tool / setup:** Playwright CLI, Desktop; Backoffice e Server locais, conta Backoffice do seed com o
UUID em `GOD_ACCOUNT_IDS`.
**Procedure:**
1. Abrir a história de `logica-de-programacao`; conferir os cards `blocks`, os botões de adicionar e a
   prévia.
2. Mover um texto e salvar.
3. Abrir o quiz; conferir rótulos, resumos e o banco.
4. Reordenar e salvar.
5. Restaurar as duas ordens originais e salvar.

**Approval condition:**
- `PUT` de textos e de questões com `2xx`;
- os dados de blocos continuam iguais;
- ordem original restaurada;
- console sem erros.

## Visual

D1, D3, D10, D13 e D14 valem para todas as capturas. As imagens do Doop são exportadas no momento da
comparação com `get_frame_screenshot`. Os estados de sucesso vêm de MV-01; falhas, espera e
verificação vêm das capturas de AV-08, nunca de exploração manual.

### VV-01 — Exemplos

**Criteria:** CA-45, CA-52
**Reference / setup:** `exemplo de montagem`, `exemplo executável · antes de executar` e
`exemplo executável · executado`, Desktop e Mobile; capturas de MV-01 e AV-08 (o exemplo não executável só existe no AV-08).
**Capture / comparison:** frame contra a captura do mesmo estado e viewport.
**Approval condition:** iguais em largura do histórico, abas, botão Executar com contorno, Saída e
rodapé com Continuar como única ação principal; desvios D20, D24 e D28.

### VV-02 — Montagem

**Criteria:** CA-13, CA-14, CA-16, CA-26, CA-52
**Reference / setup:** `montagem · em andamento`, `· banco de blocos aberto`, `· textos longos`,
`· limites e campos fixos` e `· blocos soltos`; capturas de AV-08.
**Capture / comparison:** idem.
**Approval condition:** iguais em cena à esquerda (Desktop) ou acima (Mobile), banco por categoria,
`×N`, esgotado, cadeado, contorno de soltos, orientação e reticências; desvios D20, D23, D24 e D25.

### VV-03 — Verificando

**Criteria:** CA-24, CA-25, CA-52
**Reference / setup:** `execução · verificando`; capturas de AV-08 durante a execução do programa. A
questão de montagem é verificada na hora no cliente e não tem esse estado visível.
**Capture / comparison:** idem.
**Approval condition:** iguais em trava visual, ações desabilitadas e abas disponíveis; desvios D20,
D24, D25 e D28.

### VV-04 — Resultados

**Criteria:** CA-22, CA-23, CA-24, CA-30, CA-52
**Reference / setup:** `montagem · aprovada`, `montagem · reprovada`, `execução · aprovada` e
`execução · reprovada`; capturas de MV-01 e AV-08.
**Capture / comparison:** idem.
**Approval condition:** iguais em status do cabeçalho, banner com título, explicação e ação, banco
oculto depois da aprovação e Executar mantido na execução; desvios D20, D24, D25 e D28.

### VV-05 — Execução e cena

**Criteria:** CA-18, CA-20, CA-21, CA-41, CA-52
**Reference / setup:** `execução · executado`, `questão de execução · cena reagindo`,
`execução · erro do programa` e `execução · erro na verificação`; capturas de MV-01 e AV-08.
**Capture / comparison:** idem.
**Approval condition:** iguais em Saída, contorno de erro, mensagem com o nome do bloco, cena reagindo
com o valor e banner de erro do programa; desvios D20, D24, D25 e D28.

### VV-06 — Falhas e espera

**Criteria:** CA-27, CA-35, CA-43, CA-52
**Reference / setup:** `montagem · falha ao salvar`, `execução · falha técnica` e
`questão aguardando a cena`; capturas de AV-08.
**Capture / comparison:** idem.
**Approval condition:** iguais em avisos, cena em falha com Tentar novamente e Verificar desabilitado
ou habilitado conforme o frame; desvios D20, D22, D24, D25 e D28.

### VV-07 — Código, histórico e diálogo

**Criteria:** CA-17, CA-31, CA-32, CA-52
**Reference / setup:** `aba Código`, `consulta no histórico` e
`Diálogo · Confirmar restauração / Desktop`; capturas de MV-01 e AV-08.
**Capture / comparison:** idem.
**Approval condition:** iguais em código somente leitura, histórico sem Executar nem banco e textos do
diálogo; desvios D20, D21 e D24.

### VV-08 — Catálogo de blocos

**Criteria:** CA-13, CA-52
**Reference / setup:** `Blocos de programação`; uma captura de AV-08 com um banco que tem todos os 28
tipos, uma categoria aberta por vez.
**Capture / comparison:** cada bloco do frame contra o mesmo tipo no banco.
**Approval condition:** iguais em cor da categoria, rótulos, campos e encaixes; desvio D20.

# Documentation alignment and revision history

## Alinhamento documental

- **Issue #729:**
  - a issue cita "vidas", e o produto usa energia;
  - deixa Funções e Dicionários fora, como esta Spec;
  - o texto da issue não é editado sem autorização.
- **PRD `block-programming-prd.md`:**
  - traz nove categorias e 37 variações; esta entrega cobre as sete da issue (28 variações);
  - RP-03 (funções) e as partes de Dicionários ficam pendentes;
  - o PRD fala em "vidas" e esta Spec usa energia, com a mesma regra.
- **PRD `visual-blocks-prd.md`:** RP-05, JN-03 e a parte de questões de RP-08 e JN-07, adiadas pela
  Spec de blocos visuais, são cumpridas aqui pela cena da questão de execução (RF-13).
- **`documentation/architecture.md`, `infrastructure.md` e `tooling.md`:** no mapa de paths.
- **`story-writing-rules.md`, exceção registrada:**
  - a história do seed é conteúdo técnico provisório, só local e de staging;
  - passa de cinco textos e não segue os ganchos e o resumo da regra;
  - a exceção, aberta pela Spec de blocos visuais, vale até a história real ser escrita.
- **Pendências depois do merge:**
  - o envio do Lottie a staging e a história no ar só são confirmados depois dos workflows de staging
    do Server e da Web;
  - `documentation/modules.md` é revisado na conclusão (`update-overview`) se a lista de
    funcionalidades da lição mudar.

## Rule Pack

`documentation/rules/core-package-rules.md`, `domain-objects-testing-rules.md`,
`use-cases-testing-rules.md`, `validation-layer-rules.md`, `database-rules.md`,
`server-application-rules.md`, `rest-layer-rules.md`, `server-routes-testing-rules.md`,
`provision-layer-rules.md`, `lsp-layer-rules.md`, `delegua-rules.md`, `ui-layer-rules.md`, `widget-tests-rules.md`,
`web-app-routes-testing-rules.md`, `web-application-rules.md`, `backoffice-application-rules.md`,
`story-writing-rules.md`, `code-conventions-rules.md`. Nenhuma Rule cobre os scripts da raiz nem o
conteúdo do Studio; valem `documentation/tooling.md` e os scripts atuais como precedente.

## Histórico de revisões

| Revisão | Data | Mudança |
| ------- | ---- | ------- |
| 1 | 2026-12-21 | Criação a partir da Issue #729, do PRD de programação em blocos (2026-12-19), do PRD de blocos visuais (2026-12-16), do registro de revisão de design e das decisões Q1–Q9, com a revisão de design em cinco seções aprovada pelo usuário. Spec Reviewer: a primeira passada bloqueou (local de testes do LSP e da fábrica, dono da execução do exemplo, porta de serviço com DTO); as correções verificadas incluem `BlockExample`, `BlockSceneCard`, `blockDrafts` opcional na entrada, testes de recomeço, conclusão e leitura nas suítes das rotas, filtro `ownedAttempt` e o caminho do `409` por `onAttemptConflict`. A segunda passada ficou `clear`; os três achados não bloqueantes restantes (linha de `LessonFixture.ts`, variação da action e retorno `blocks` de `useStoryBlock`) foram corrigidos, e a confirmação final do mesmo reviewer ficou `clear`, sem achados. |
| 2 | 2026-12-21 | Molde do bloco `round` passa de `arredondar(‹value›)` para `arredondar(‹value›, 0)`: o Delégua 1.25.1 exige o número de casas (ACH-01). Arredonda para inteiro, como antes. Aprovado pelo usuário. |
| 3 | 2026-12-21 | VV-03 e a matriz visual deixam de exigir `montagem · verificando` (Desktop e Mobile): a verificação de montagem é síncrona no cliente e o estado não é alcançável (ACH-02). Sem mudança de código. Aprovado pelo usuário. |
| 4 | 2026-12-22 | D21 cobre o layout do `AlertDialog` global; D23 permite reduzir o canvas no Mobile até 75% antes de cortar mais os textos. Aprovado pelo usuário. |
| 5 | 2026-12-22 | A Saída passa a ser o `Console` padrão (D27); `BlockOutput` sai do mapa. Pedido pelo usuário. |
| 6 | 2026-12-22 | O primeiro exemplo da demonstração passa a ser executável (CA-49). Pedido pelo usuário. |
| 7 | 2026-12-22 | Saída longa rolável no `Console` (achado da revisão: era cortada); erro na primeira linha; a divergência do `Console` passa a D28 e entra na matriz e em VV-01/VV-05; passos de MV-01 ajustados. |
| 8 | 2026-12-24 | CA-18: a Saída mostra no máximo as últimas 200 linhas, com aviso (achado de desempenho da revisão do #731). Aprovado pelo usuário. |
