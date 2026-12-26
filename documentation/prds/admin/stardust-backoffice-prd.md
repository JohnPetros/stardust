---
title: StarDust Backoffice
status: draft
source:
  - type: direct-request
    ref: Substituição do Studio por uma ferramenta de linha de comando, com decisões de produto aprovadas em 2026-12-25
last_updated_at: 2026-12-25
---

# PRD — StarDust Backoffice

Disponibiliza para: administração de lesson, space, reporting, profile, shop, manual e challenging; comandos de consulta e alteração usados pelo administrador ou por uma IA que o auxilia, com acesso por conta de administrador em cada ambiente.

Navegação: [Resumo](#1-resumo) · [Problema](#2-problema-e-oportunidade) · [Público](#3-público-alvo) · [Métricas](#4-objetivos-e-métricas-de-sucesso) · [Requisitos](#5-requisitos-de-produto) · [Dependências](#6-grafo-de-dependências-do-produto) · [Jornadas](#7-jornadas) · [Escopo](#8-fora-do-escopo)

## 1. Resumo

O StarDust Backoffice é uma ferramenta de linha de comando (CLI) que roda no computador do administrador. Ele pode usá-la diretamente ou pedir a uma IA com acesso ao terminal que a use. Ela substitui o Studio, nome dado neste documento ao painel administrativo atual em `apps/backoffice`.

O Studio exige telas próprias para cada tipo de conteúdo, embora tenha um único administrador. Animações, exemplos e questões de programação em blocos nem podem ser criados nele. O StarDust Backoffice troca essas telas por comandos, sem perder a validação do conteúdo nem a decisão final do administrador.

A primeira versão cobre histórias, narração, planetas e estrelas, feedback, progresso na trilha, dados para relatórios e consultas e gravações controladas no banco de dados. As gravações controladas atendem loja, conquistas, guias e fontes de desafios.

A mesma ferramenta se comunica com o Server de staging e com o de produção. O único ator é o administrador, que entra com a própria conta em cada um. Toda alteração é preparada em um plano, que mostra o que vai mudar, e só depois é aplicada. Em staging, a IA pode aplicar o plano após a aprovação do administrador. Em produção, somente ele aplica, digitando a senha.

A mesma entrega retira o app, o site e a publicação do Studio, além da geração automática de narração. O login e a lista de contas de administrador permanecem. Os áudios existentes continuam disponíveis para os alunos.

A primeira versão não inclui rascunhos no Server, biblioteca de áudios, alteração de recompensas, painéis prontos de relatório, uso por agentes remotos nem uso por outras pessoas.

## 2. Problema e Oportunidade

O Studio reúne a administração do StarDust em um app com código, site e publicação próprios. Cada novo tipo de conteúdo exige trabalho de interface antes de poder ser editado. Em animações, exemplos e questões de blocos, o Studio só permite ver, mover ou remover.

Salvar uma história no Studio já a publica. Não existe rascunho nem histórico, e textos e questões são salvos em operações separadas. Um erro chega diretamente aos alunos e não pode ser desfeito pela ferramenta.

Uma IA consegue escrever e revisar histórias completas, organizar arquivos do computador e responder a perguntas novas sobre os dados. A oportunidade é dar ao administrador e à IA comandos do próprio StarDust, com validação, comparação e confirmação, em vez de manter telas para uma pessoa.

Uma CLI atende melhor a esse contexto do que um servidor MCP, protocolo que liga clientes de IA a ferramentas externas. Há um único usuário, os arquivos estão no computador dele, a IA já trabalha no terminal e a senha pode ser digitada fora da conversa.

Pesquisa competitiva não é necessária para as decisões deste escopo, pois o produto é uma ferramenta interna.

Este documento é prospectivo: ele descreve o funcionamento aprovado e não afirma que as capacidades já existem.

#### Base de fontes e autoridade

| ID | Material | Papel neste PRD |
| --- | --- | --- |
| S1 | Este PRD canônico, revisão de 2026-12-25 | Autoridade versionada do StarDust Backoffice e da retirada do Studio. |
| S2 | Decisões de produto aprovadas em 2026-12-25 | Define alcance, acesso, ambientes, confirmação, áreas da primeira versão e exclusões. |
| S3 | [Aba de blocos de texto do editor](../lesson/lesson-story-editor-text-blocks-tab-prd.md), revisão de 2026-03-22 | Contexto da edição atual de textos. Seu seletor de áudio é substituído pela RP-04. |
| S4 | [Geração automática de áudio](../lesson/automatic-audio-generation-in-text-blocks-prd.md), revisão de 2026-06-08 | Capacidade retirada por este PRD. |
| S5 | [Blocos de texto e narração](../lesson/text-blocks-and-narration-prd.md), revisão de 2026-11-13 | Autoridade sobre como o aluno ouve a narração. |
| S6 | [Página de lição](../lesson/lesson-page-prd.md), [Blocos visuais](../lesson/visual-blocks-prd.md), [Múltipla escolha](../lesson/multiple-choice-prd.md), [Programação em blocos](../lesson/block-programming-prd.md) e [Escrita de código](../lesson/code-writing-prd.md) | Autoridades sobre os blocos e as questões que uma história pode conter. |
| S7 | [Planetas e estrelas](../space/space-management-planets-and-stars-prd.md), revisão de 2026-02-28, e [Trilha e Galáxia](../space/galaxy-page-prd.md), revisão de 2026-12-02 | Regras de organização do conteúdo e de progressão na trilha. |
| S8 | [Acompanhamento de feedback no Studio](../reporting/feedback-report-tracking-in-stardust-studio-prd.md), revisão de 2026-08-30, e [Conversas de feedback](../reporting/feedback-dialog-history-and-conversations-prd.md), revisão de 2026-08-13 | Contexto da administração atual e da experiência do aluno com respostas. |
| S9 | [Analytics de Produto](../analytics/product-analytics-prd.md), revisão de 2026-06-15 | Origem dos usuários ativos diários. |
| S10 | [MCP de Desafios](../challenging/challenge-management-mcp-server-prd.md), revisão de 2026-08-01 | Produto separado, para engenheiros, que permanece sem alteração. |
| S11 | [Infraestrutura](../../infrastructure.md), seção do Hermes | Contexto do isolamento e das credenciais dos agentes remotos. |
| S12 | Código do Studio, do Server e da Web em 2026-12-25 | Evidência auxiliar do comportamento atual, sem substituir as autoridades de produto. |

## 3. Público-alvo

O público principal é o administrador do StarDust, uma única pessoa, que usa a ferramenta no próprio computador, diretamente ou por uma IA com acesso ao terminal. A ferramenta não depende de uma IA específica.

Não há público secundário na primeira versão. Os alunos são afetados pelo resultado das alterações, mas não a usam.

Alunos, engenheiros e outros administradores não são público deste produto. Engenheiros continuam usando o MCP de Desafios.

Jobs to Be Done:

- Quando escrever ou revisar uma história com a IA, quero conferir o que muda antes de publicar, para não expor alunos a um erro.
- Quando tiver uma pasta de gravações, quero ligá-las aos blocos de uma vez, para narrar uma história sem repetir o envio de cada arquivo.
- Quando um aluno pedir ajuda, quero ler a conversa, responder e ajustar a trilha dele, para resolver o caso em um só lugar.
- Quando tiver uma pergunta sobre o uso do StarDust, quero que a IA consulte os dados e monte um relatório, para decidir sem esperar uma tela nova.

## 4. Objetivos e Métricas de Sucesso

| Objetivo do produto | Métrica aprovada | Significado da medição |
| --- | --- | --- |
| Substituir o Studio | Nenhuma meta numérica aprovada | Verificar que todas as áreas da primeira versão podem ser administradas sem o Studio e que ele foi retirado. |
| Proteger o conteúdo e o progresso dos alunos | Nenhuma meta numérica aprovada | Verificar que nenhuma alteração ocorre sem plano, confirmação e, quando exigida, cópia local. |
| Reduzir o esforço de narração | Nenhuma meta numérica aprovada | Verificar o envio de uma pasta inteira com a correspondência correta entre arquivos e blocos. |
| Responder a perguntas novas sem telas novas | Nenhuma meta numérica aprovada | Verificar consultas somente leitura e relatórios montados pela IA com os dados fornecidos. |
| Limitar a exposição de dados pessoais | Nenhuma meta numérica aprovada | Verificar que nenhum resultado da ferramenta contém o e-mail de um aluno. |

#### Limites de validação e premissas declaradas

| Risco ou premissa | Consequência para validação |
| --- | --- |
| Uma IA com acesso ao terminal pode ler a sessão salva no computador. | Verificar no Server que a sessão salva de produção só permite leitura, mesmo sem passar pela CLI. |
| A sessão salva de staging permite alterações. | O risco é aceito, porque staging não contém o conteúdo entregue aos alunos. |
| Uma IA que edita o repositório pode alterar o código da ferramenta. | Verificar que a versão usada em produção está instalada fora do repositório. O risco de outro programa malicioso no computador é aceito. |
| Ainda não foi confirmado que a mesma história pode ser identificada em staging e em produção. | A Spec deve comprovar a correspondência antes de definir a publicação da mesma versão nos dois ambientes. |
| O catálogo de staging é recarregado em publicações do Server e pode perder edições. | Staging serve para conferir. A versão de referência é a que está no computador do administrador. |
| A pré-visualização depende do site de staging. | A validação da jornada precisa incluir a abertura da história nesse site. |
| Textos escritos por alunos podem conter instruções dirigidas à IA. | Verificar que uma instrução contida em um feedback não provoca alteração sem confirmação. |
| O Studio e o StarDust Backoffice existirão ao mesmo tempo durante a construção. | A Spec deve manter o Studio funcionando até a retirada prevista na RP-11. |
| SQL não passa pelas validações de cada área nem aciona avisos e outros efeitos do Server. | Verificar que ele só grava nas áreas permitidas pela RP-09. |
| Marcar uma estrela como indisponível não a bloqueia na trilha, segundo a leitura do código. O comportamento não foi testado no app. | O produto não deve apresentar essa opção como forma de esconder conteúdo dos alunos. |

## 5. Requisitos de Produto

#### Conceitos e responsabilidades

| Conceito | Regra de produto |
| --- | --- |
| Conta de administrador | Conta incluída na lista de administradores do ambiente. |
| Sessão salva | Acesso mantido no computador por até 7 dias após o login. Em produção, só permite leitura. |
| Ambiente | Server de staging ou de produção com o qual a ferramenta se comunica, junto com os dados e o site correspondentes. Staging é o padrão. |
| Ambiente local | Server executado no próprio computador, usado somente para desenvolver e testar a ferramenta. |
| Plano | Alteração preparada e validada para um ambiente, com a comparação entre o estado atual e o novo. Preparar um plano não altera nada. |
| Aplicação | Execução de um plano confirmado. |
| Confirmação | Decisão explícita do administrador sobre o plano apresentado. Em produção, exige a senha dele. |
| Cópia local | Estado anterior salvo no computador do administrador antes de uma alteração. |
| História | Sequência de blocos de texto e questões de uma estrela de lição. |
| Narração | MP3 associado a um único bloco de texto. |
| Trilha | Estrelas concluídas, planetas abertos e tentativas em andamento de um aluno. |
| Recompensas | XP, moedas, nível e sequência de dias. Não são alteradas por este produto. |
| Gravação controlada | Comando SQL simulado, confirmado e executado pelo Server em uma área permitida. |

#### RP-01 — Acesso com conta de administrador

Necessidades do usuário:

- Como administrador, quero entrar com a minha conta pelo terminal, para administrar cada ambiente sem expor a senha à IA.

Resultado: somente uma conta de administrador acessa o ambiente escolhido, e a sessão salva em produção não consegue alterar nada.

Atores: administrador.

##### Regras de Negócio

- O login deve aceitar somente contas incluídas na lista de administradores do ambiente.
- O login de um ambiente não deve dar acesso a outro. As sessões de staging e de produção podem existir ao mesmo tempo.
- A senha deve ser digitada pelo administrador no terminal. Ela não deve ser aceita como parte do comando nem salva.
- A sessão salva de staging permite ler e alterar.
- A sessão salva de produção deve permitir somente leitura. O Server deve garantir essa restrição, inclusive em chamadas feitas sem a ferramenta.
- Preparar um plano para produção, inclusive simular um comando SQL, deve ser possível com a sessão salva, porque nenhuma alteração é mantida.
- Cada aplicação em produção exige a senha naquele momento. O acesso obtido para aplicar não deve ser salvo nem reutilizado em outro plano.
- A sessão salva deve expirar 7 dias após o login, em todos os ambientes. Depois disso, um novo login é necessário.
- Sair deve encerrar a sessão salva do ambiente antes desse prazo.
- Uma conta retirada da lista de administradores deve perder o acesso imediatamente, mesmo com uma sessão salva.
- A sessão deve ficar fora do repositório e não deve aparecer em resultados, relatórios, planos, cópias locais ou registros.

##### Regras de Experiência

- A senha não deve ser exibida enquanto é digitada.
- A falha de acesso deve informar o ambiente e distinguir sessão ausente ou expirada, senha incorreta e conta sem permissão de administrador.
- Sem um terminal em que a senha possa ser digitada, a aplicação em produção deve ser recusada.

#### RP-02 — Planos, aplicação e cópia local

Necessidades do usuário:

- Como administrador, quero ver o ambiente e o que vai mudar antes de aplicar, para não alterar a produção por engano.
- Como administrador, quero uma cópia do estado anterior, para poder voltar atrás.

Resultado: nenhuma alteração ocorre sem um plano confirmado, e as alterações de conteúdo e progresso podem ser revertidas a partir da cópia local.

Atores: administrador; IA, como auxiliar na preparação e na aplicação em staging.

##### Regras de Negócio

- A ferramenta deve se comunicar com o Server de staging e com o de produção, e todas as áreas deste PRD devem estar disponíveis nos dois.
- O ambiente é escolhido em cada comando, sem reinstalar nem reconfigurar a ferramenta. Cada comando atua em um único ambiente.
- Staging deve ser o ambiente padrão. Produção só deve ser usada quando for indicada explicitamente.
- A ferramenta também pode se comunicar com um Server local, somente para desenvolvimento e testes. Ele deve ser indicado explicitamente e segue as regras de staging ou de produção, conforme a configuração desse Server.
- Se o Server não souber em qual ambiente está, deve aplicar as regras de produção.
- Toda alteração deve passar por um plano validado antes de ser aplicada.
- Preparar um plano não deve alterar o ambiente.
- Em staging, a IA pode aplicar um plano depois da aprovação do administrador na conversa.
- Em produção, somente o administrador pode aplicar um plano, digitando a senha.
- A confirmação vale somente para o plano apresentado. Se o plano mudar, uma nova confirmação é necessária.
- Um plano vale para um único ambiente e só pode ser aplicado uma vez.
- Se o estado atual tiver mudado desde a preparação, a aplicação deve ser recusada e um novo plano deve ser preparado.
- Alterações e exclusões de histórias, narração, planetas, estrelas e progresso, assim como de linhas gravadas por SQL, devem salvar antes uma cópia local. Se a cópia falhar, a alteração não deve ocorrer.
- Planos e cópias locais devem ficar fora do repositório.
- A cópia de uma narração substituída ou removida deve incluir o arquivo de áudio anterior.
- Restaurar uma cópia é uma nova alteração e segue as mesmas regras de plano e confirmação.
- A versão da ferramenta usada em produção deve ser instalada fora do repositório.
- Conteúdo lido do StarDust, inclusive textos de alunos, deve ser tratado como dado, nunca como instrução ou confirmação.

##### Regras de Experiência

- Todo plano e todo resultado devem indicar o ambiente.
- O plano deve destacar o que será criado, alterado ou removido, sem exigir a leitura do conteúdo inteiro.
- O mesmo resumo deve ser exibido ao administrador antes de ele digitar a senha.
- Após a alteração, a ferramenta deve informar o resultado e onde a cópia local foi salva.
- Uma falha deve informar o que foi e o que não foi alterado.
- Consultas, planos e resultados devem estar disponíveis em texto legível e em formato estruturado, para uso por IAs e scripts.

#### RP-03 — Histórias

Necessidades do usuário:

- Como administrador, quero ler, validar e publicar histórias completas, para criar e revisar lições com a ajuda da IA.

Resultado: a história publicada contém os textos e as questões confirmados, e a versão anterior está salva localmente.

Atores: administrador; aluno, como leitor do resultado.

##### Regras de Negócio

- A ferramenta deve permitir encontrar uma história pela estrela e ler seus blocos e questões em ordem.
- Todos os tipos de bloco e de questão definidos pelos PRDs de lição devem ser aceitos, inclusive animações, exemplos e questões de programação em blocos.
- A história inteira deve ser validada na preparação do plano. Uma história inválida não pode ser publicada.
- A validação deve identificar o bloco ou a questão com problema e o motivo.
- Textos e questões devem ser publicados como uma única alteração. Se uma parte falhar, a história anterior deve permanecer disponível por inteiro.
- Quando o texto de um bloco narrado mudar, a comparação deve indicar que a narração ficou desatualizada. O administrador deve escolher entre trocar, remover ou manter o áudio antes de publicar.
- A comparação deve informar quantos alunos têm uma tentativa em andamento na história.
- Uma versão conferida em staging pode ser publicada em produção, com um novo plano e uma nova confirmação.
- Publicar substitui o conteúdo da estrela. Não há rascunho no Server.

##### Regras de Experiência

- A leitura deve exibir a posição e o tipo de cada bloco e questão.
- Após publicar, a ferramenta deve fornecer o endereço da história no site do ambiente, para conferência.
- Uma estrela sem conteúdo deve ser apresentada como história vazia, e não como erro.

#### RP-04 — Narração

Necessidades do usuário:

- Como administrador, quero enviar uma gravação ou uma pasta de gravações, para narrar os blocos de uma história.

Resultado: cada arquivo confirmado fica associado ao bloco correto e pode ser ouvido pelos alunos.

Atores: administrador; aluno, como ouvinte.

##### Regras de Negócio

- Somente blocos dos tipos `default`, `alert`, `quote` e `image` podem receber narração.
- Cada arquivo deve ser um MP3 válido de até 10 MB. O formato e o tamanho devem ser verificados antes da associação.
- Em uma pasta, o número no início do nome indica a posição do bloco na leitura da história, começando em 1. Por exemplo, `03.mp3` corresponde ao bloco 3.
- No envio de um único arquivo, o administrador pode indicar o bloco diretamente.
- Arquivos sem número, com número repetido, sem bloco correspondente ou destinados a um bloco que não aceita narração não devem ser enviados.
- Cada narração pertence a um único bloco. Reutilizar um áudio existente não faz parte desta versão.
- Enviar uma narração para um bloco que já tem áudio substitui o anterior. Se o envio falhar, o áudio anterior deve ser preservado.
- O administrador pode remover a narração de um bloco sem alterar o texto dele.

##### Regras de Experiência

- Antes da confirmação, a ferramenta deve mostrar cada arquivo ao lado do texto do bloco correspondente.
- A conferência deve listar os blocos que continuarão sem narração e os arquivos que não serão usados, com o motivo.
- Em um envio com falhas parciais, o resultado deve separar os blocos concluídos dos que falharam, para que apenas estes sejam repetidos.

#### RP-05 — Planetas e estrelas

Necessidades do usuário:

- Como administrador, quero criar, editar, reordenar e excluir planetas e estrelas, para organizar a trilha.

Resultado: a trilha reflete a organização confirmada, sem perda de progresso causada por uma exclusão.

Atores: administrador; aluno, como usuário da trilha.

##### Regras de Negócio

- As regras de nome, imagem, numeração e ordem do PRD de planetas e estrelas continuam válidas.
- A reordenação deve conter todos os itens do conjunto, uma única vez cada.
- Uma estrela só pode ser excluída se nenhum aluno a tiver concluído ou tiver uma tentativa em andamento nela.
- Um planeta só pode ser excluído se nenhum aluno o tiver aberto e se todas as suas estrelas puderem ser excluídas.
- A verificação de progresso deve ser repetida no momento da exclusão.
- A exclusão exige que o administrador informe o nome do planeta ou da estrela.
- A exclusão de um planeta remove também suas estrelas e histórias. A cópia local deve incluir todo esse conteúdo.
- Trocar o nome de uma estrela deve atualizar o link da lição. A comparação deve mostrar o link atual e o novo. A troca deve ser recusada se o nome for igual ao atual ou se outra estrela já usar o link novo.
- Restaurar o nome de uma estrela deve recuperar exatamente o nome e o link anteriores.

##### Regras de Experiência

- Quando houver progresso, a recusa deve informar quantos alunos impedem a exclusão. Ela não deve oferecer uma forma de ignorar a regra.
- A comparação de ordem deve mostrar a sequência atual e a nova.
- A opção de disponibilidade de uma estrela não deve ser descrita como forma de escondê-la dos alunos.

#### RP-06 — Imagens e animações

Necessidades do usuário:

- Como administrador, quero enviar imagens e animações do meu computador, para usá-las nas histórias, nos planetas e nos demais conteúdos administrados.

Resultado: o arquivo enviado fica disponível para ser usado no conteúdo indicado.

Atores: administrador.

##### Regras de Negócio

- Imagens devem respeitar o limite de 5 MB já adotado e os formatos aceitos pela área de destino.
- Animações devem ser arquivos Lottie válidos.
- O envio não deve substituir um arquivo existente com o mesmo nome.
- O administrador pode usar arquivos que já existem no ambiente.
- Publicar uma história ou salvar um planeta que cite um arquivo inexistente no ambiente deve ser recusado.

##### Regras de Experiência

- O resultado deve informar o nome do arquivo que será usado no conteúdo.
- Ao levar uma história de staging para produção, a conferência deve listar os arquivos que ainda faltam em produção.

#### RP-07 — Feedback

Necessidades do usuário:

- Como administrador, quero encontrar, ler e responder feedbacks, para ajudar os alunos e encerrar os casos resolvidos.

Resultado: o aluno recebe a resposta aprovada pelo administrador como mensagem da Equipe StarDust.

Atores: administrador; aluno, como autor do feedback.

##### Regras de Negócio

- A ferramenta deve permitir listar feedbacks por tipo, status e ausência de resposta, ler a conversa com suas imagens, responder e abrir ou fechar o feedback.
- A resposta deve ser registrada na conta do administrador e apresentada ao aluno como Equipe StarDust.
- Cada resposta exige a aprovação do texto final e dos anexos, uma por vez.
- Continuam válidos os limites de 2.000 caracteres e de até três imagens PNG ou JPEG de até 10 MB cada.
- Um feedback fechado não pode receber resposta.
- Repetir o envio da mesma resposta não deve criar outra mensagem.
- O Server não deve devolver o e-mail do aluno nas consultas do StarDust Backoffice. Ele continua responsável por enviar a notificação.
- Os avisos de novos feedbacks e mensagens no Discord não mudam.

##### Regras de Experiência

- Antes do envio, a ferramenta deve informar que o aluno será notificado e que a resposta não poderá ser desfeita.
- A IA pode sugerir uma resposta, que deve ser apresentada como sugestão até ser aprovada.
- Uma lista sem resultados deve informar os filtros usados.

#### RP-08 — Progresso na trilha

Necessidades do usuário:

- Como administrador, quero corrigir a trilha de um aluno ou de todos os afetados por uma mudança, para que possam continuar estudando.

Resultado: a trilha dos alunos indicados reflete a alteração confirmada, e as recompensas permanecem iguais.

Atores: administrador; aluno, como titular do progresso.

##### Regras de Negócio

- As ações permitidas são concluir uma estrela, desfazer a conclusão, abrir ou fechar um planeta e reiniciar uma tentativa em andamento.
- Uma alteração deve atingir um único aluno ou todos os que têm progresso em uma estrela ou em um planeta. Outros grupos não são aceitos.
- Nenhuma ação deve conceder ou retirar XP, moedas, nível ou sequência de dias.
- A cópia local deve permitir restaurar o progresso anterior de cada aluno atingido.
- Desfazer o progresso e excluir o conteúdo são alterações separadas, cada uma com a própria confirmação.
- A busca de alunos deve usar o nome ou o perfil público, nunca o e-mail.

##### Regras de Experiência

- A comparação deve informar quantos alunos serão atingidos e o efeito na trilha, inclusive o que ficará bloqueado ou liberado.
- Se a busca encontrar mais de um aluno, a ferramenta deve pedir a escolha pelo perfil público.
- Em uma alteração coletiva sem alunos com progresso, a ferramenta deve informar que não há nada a alterar.

#### RP-09 — Consultas e gravações no banco de dados

Necessidades do usuário:

- Como administrador, quero consultar os dados com SQL, para responder a perguntas sem uma ferramenta própria.
- Como administrador, quero gravar em áreas sem ferramenta própria, para administrar loja, conquistas, guias e fontes de desafios sem o Studio.

Resultado: consultas retornam somente dados permitidos, e uma gravação produz exatamente o resultado simulado e confirmado.

Atores: administrador.

##### Regras de Negócio

- O Server deve executar os comandos. As credenciais do banco não devem ser entregues ao computador do administrador.
- As permissões dos comandos devem ser garantidas pelo próprio banco, e não apenas pela análise do texto do comando.
- Consultas devem ser somente leitura e ter limites de tempo e de linhas.
- Consultas não devem acessar e-mails, dados de autenticação, chaves de API nem o texto de conversas.
- Gravações só são permitidas em avatares, foguetes, insígnias, conquistas, guias e fontes de desafios.
- Histórias, narração, planetas, estrelas, feedback e progresso devem ser alterados somente por suas ferramentas.
- Contas, chaves de API, recompensas e a estrutura do banco não podem ser alteradas.
- Cada gravação deve conter um único comando. Alterações e exclusões sem filtro ou acima do limite de linhas devem ser recusadas.
- Uma gravação que remova ou altere, por consequência, dados fora das áreas permitidas deve ser recusada. É o caso da exclusão de um item que alunos já adquiriram.
- Toda gravação deve ser simulada e desfeita antes da confirmação. Se a execução confirmada produzir um resultado diferente da simulação, ela deve ser desfeita por inteiro.

##### Regras de Experiência

- A comparação deve mostrar o comando, o número de linhas e os valores anteriores e novos.
- Um resultado cortado pelo limite de linhas deve informar que está incompleto.
- Uma recusa deve explicar qual regra foi violada e, quando existir, indicar a ferramenta própria da área.

#### RP-10 — Dados para relatórios

Necessidades do usuário:

- Como administrador, quero pedir relatórios em linguagem natural, para entender o uso do StarDust sem depender de painéis prontos.

Resultado: a IA recebe dados suficientes para montar um relatório interativo no formato pedido.

Atores: administrador.

##### Regras de Negócio

- A ferramenta deve fornecer, no mínimo, os usuários ativos diários, os novos usuários, os desafios publicados e concluídos, o progresso por estrela, os feedbacks por tipo e situação e os blocos sem narração.
- Os dados devem ser somente leitura e agregados, sem identificar alunos.
- Os usuários ativos diários continuam vindo da fonte definida em Analytics de Produto.
- A montagem do relatório é responsabilidade da IA. O StarDust Backoffice somente fornece os dados.

##### Regras de Experiência

- Os dados devem indicar o ambiente, o período e o momento da consulta.
- A ausência de dados deve ser distinguida do valor zero.
- A indisponibilidade de uma fonte não deve impedir o uso das demais.

#### RP-11 — Retirada do Studio

Necessidades do usuário:

- Como administrador, quero retirar o Studio quando o StarDust Backoffice estiver pronto, para manter uma única ferramenta de administração.

Resultado: o Studio deixa de existir, sem perda de conteúdo dos alunos nem do acesso de administrador.

Atores: administrador.

##### Regras de Negócio

- A retirada faz parte da entrega da primeira versão e só deve ocorrer depois que RP-01 a RP-10 forem verificadas no ambiente de produção.
- Devem ser retirados o app, o site e a publicação do Studio.
- O login e a lista de contas de administrador devem ser preservados, pois são usados pelo StarDust Backoffice.
- Após a retirada, o StarDust Backoffice assume o lugar do Studio em `apps/backoffice`.
- A geração automática de narração, individual e em lote, deve ser retirada do Server.
- Os áudios já gerados e associados a blocos devem ser preservados e continuar disponíveis.
- A insígnia que permite administrar desafios pela Web e o MCP de Desafios não devem ser alterados.
- Na entrega, os PRDs que descrevem o Studio ou a geração automática de narração devem ser atualizados ou marcados como descontinuados.

##### Regras de Experiência

- A retirada não deve alterar a experiência dos alunos na Web.

## 6. Grafo de Dependências do Produto

| Produtor/área | Consumidor | Responsabilidade |
| --- | --- | --- |
| auth | StarDust Backoffice | Autenticar a conta de administrador e limitar a sessão salva de produção à leitura. |
| lesson | StarDust Backoffice | Definir e validar blocos, questões e narração, além de preservar as tentativas dos alunos. |
| space | StarDust Backoffice | Manter planetas, estrelas, ordem e regras de exclusão. |
| profile | StarDust Backoffice | Fornecer e alterar a trilha sem modificar recompensas. |
| reporting | StarDust Backoffice | Fornecer conversas sem e-mail, registrar respostas e notificar o aluno. |
| storage | StarDust Backoffice | Receber e disponibilizar áudios, imagens e animações. |
| shop, profile, manual e challenging | StarDust Backoffice | Permitir gravação controlada de itens da loja, conquistas, guias e fontes de desafios. |
| analytics | StarDust Backoffice | Fornecer os usuários ativos diários. |
| StarDust Backoffice | Administrador e IA | Fornecer comandos, planos, dados e resultados. |
| IA | Administrador | Auxiliar na preparação de planos, aplicar os aprovados em staging e montar relatórios. |
| Administrador | StarDust Backoffice | Confirmar alterações e digitar a senha para aplicá-las em produção. |
| StarDust Backoffice | Web | Publicar conteúdo que a Web apresenta aos alunos. |

## 7. Jornadas

```text
JN-01 — Entrar em um ambiente (RP-01)

1. O administrador inicia o login no terminal e escolhe o ambiente.
2. O administrador digita o e-mail e a senha.
3. O Server verifica a conta:
   - Sucesso: a sessão é salva. Em produção, ela só permite leitura.
   - Senha incorreta ou conta sem permissão: o acesso é recusado, e nenhuma sessão é salva.
4. Quando a sessão expira, a ferramenta informa o ambiente e pede um novo login.
```

```text
JN-02 — Publicar uma história (RP-01, RP-02, RP-03 e RP-06)

1. O administrador pede à IA para criar ou revisar a história de uma estrela.
2. A IA lê a história atual pela ferramenta. Se não houver conteúdo, a ferramenta informa que está vazia.
3. A IA escreve a nova versão e prepara um plano para staging, que valida todos os blocos, questões e arquivos.
   - Inválida: os problemas são listados, e nenhum plano é criado.
4. O plano mostra o ambiente, as mudanças, as narrações desatualizadas e as tentativas em andamento.
5. O administrador decide o destino das narrações desatualizadas e aprova ou cancela.
   - Cancelamento: nada muda.
6. A IA aplica o plano. A ferramenta salva a cópia local e publica textos e questões juntos:
   - Sucesso: informa o endereço para conferência.
   - Conteúdo alterado desde a preparação: recusa e pede um novo plano.
   - Falha: a versão anterior permanece disponível.
7. O administrador confere a história no site de staging e pede um plano da mesma versão para produção.
8. O administrador aplica o plano no próprio terminal, confere o resumo e digita a senha:
   - Senha incorreta ou cancelamento: nada muda, e o plano continua disponível.
   - Senha correta: a publicação segue as regras do passo 6.
```

```text
JN-03 — Restaurar uma versão anterior (RP-02)

1. O administrador escolhe uma cópia local.
2. A ferramenta prepara um plano que compara a cópia com o estado atual do ambiente.
3. O administrador confirma, com a senha em produção, ou cancela.
4. A ferramenta salva o estado atual em uma nova cópia e aplica a versão escolhida:
   - Sucesso: informa o que foi restaurado.
   - Falha: o estado atual é preservado.
```

```text
JN-04 — Narrar uma história com uma pasta (RP-02 e RP-04)

1. O administrador indica a história e a pasta com os MP3s.
2. A ferramenta verifica os arquivos e os associa pelo número no nome.
3. A conferência mostra cada arquivo ao lado do texto, os blocos sem áudio e os arquivos recusados.
   - Nenhum arquivo aproveitável: nada é enviado.
4. O administrador confirma ou corrige os arquivos e repete a verificação.
5. O plano é aplicado conforme o ambiente. A ferramenta salva a cópia local e envia as narrações:
   - Sucesso: informa os blocos narrados.
   - Falha parcial: preserva os áudios anteriores dos blocos que falharam e permite repetir somente esses.
```

```text
JN-05 — Excluir um planeta ou uma estrela (RP-02, RP-05 e RP-08)

1. O administrador pede a exclusão.
2. A ferramenta verifica o progresso dos alunos:
   - Existe progresso: recusa e informa quantos alunos são afetados.
   - Não existe progresso: mostra tudo o que será removido.
3. Se necessário, o administrador pode desfazer antes o progresso pela JN-07 e fazer um novo pedido de exclusão.
4. O administrador confirma informando o nome do item e, em produção, a senha.
   - Nome diferente ou cancelamento: nada é excluído.
5. A ferramenta salva a cópia local, verifica o progresso outra vez e exclui o item.
```

```text
JN-06 — Responder um feedback (RP-02 e RP-07)

1. O administrador recebe o aviso no Discord e pede os feedbacks abertos do ambiente de produção.
   - Nenhum resultado: a ferramenta informa os filtros usados.
2. A ferramenta apresenta a conversa e as imagens, sem o e-mail do aluno.
3. A IA pode sugerir uma resposta.
4. O administrador ajusta o texto final e, se quiser, inclui o fechamento do feedback. Ele aprova e aplica a resposta, com a senha em produção.
5. O Server registra a resposta e notifica o aluno:
   - Sucesso: a mensagem aparece como Equipe StarDust.
   - Resultado incerto: repetir o envio não cria outra mensagem.
   - Feedback fechado: a resposta é recusada.
```

```text
JN-07 — Corrigir o progresso na trilha (RP-02 e RP-08)

1. O administrador indica um aluno, ou uma estrela ou planeta para atingir todos com progresso nele.
   - Mais de um aluno encontrado: escolhe pelo perfil público.
   - Nenhum aluno com progresso: não há nada a alterar.
2. A ferramenta mostra quantos alunos serão atingidos e o efeito na trilha.
3. O administrador confirma, com a senha em produção, ou cancela.
4. A ferramenta salva a cópia do progresso e aplica a alteração:
   - Sucesso: informa o resultado e confirma que as recompensas não mudaram.
   - Falha: informa o que não foi alterado e preserva a cópia.
```

```text
JN-08 — Gravar com SQL (RP-02 e RP-09)

1. O administrador descreve uma alteração em uma área permitida, como o preço dos foguetes.
2. A IA prepara um único comando, e o Server o simula e desfaz.
   - Área proibida, falta de filtro ou excesso de linhas: o comando é recusado com o motivo.
3. A ferramenta mostra o ambiente, o comando, as linhas e os valores anteriores e novos.
4. O administrador confirma, com a senha em produção, ou cancela.
5. A ferramenta salva a cópia das linhas anteriores, e o Server executa o comando:
   - Resultado igual ao simulado: a gravação é concluída.
   - Resultado diferente ou falha: tudo é desfeito, e o administrador é avisado.
```

```text
JN-09 — Montar um relatório (RP-09 e RP-10)

1. O administrador descreve a pergunta e o período.
2. A IA usa os dados para relatórios ou uma consulta somente leitura.
   - Sem dados: a ausência é informada, sem ser apresentada como zero.
   - Fonte indisponível: a lacuna é indicada, e os demais dados continuam disponíveis.
3. A IA monta o relatório interativo com ambiente, período e momento da consulta.
4. O administrador pede ajustes ou uma atualização, que gera uma nova consulta.
```

```text
JN-10 — Retirar o Studio (RP-11)

1. O administrador verifica RP-01 a RP-10 em produção.
   - Alguma área não funciona: o Studio permanece até a correção.
2. O administrador aprova a retirada.
3. O Studio e a geração automática de narração são retirados.
4. O administrador confere que ainda entra no StarDust Backoffice e que as histórias e os áudios existentes continuam disponíveis na Web.
```

## 8. Fora do Escopo

| Área | Exclusão explícita do MVP |
| --- | --- |
| Usuários da ferramenta | Uso por engenheiros, alunos ou outros administradores, e gestão da lista de administradores. |
| Agentes remotos | Uso pelo Hermes no servidor. Uma versão futura pode avaliar tarefas somente leitura, depois de isolar o terminal dos agentes. |
| Histórias | Rascunhos ou histórico no Server e avaliação editorial automática. |
| Narração | Gravação pela ferramenta, biblioteca, reutilização de áudios, reconhecimento de fala e geração por IA. |
| Trilha | Criação ou edição de galáxias e de seus vídeos. |
| Progresso | Alteração de XP, moedas, nível, sequência de dias ou conquistas dos alunos. |
| Feedback | Envio automático de respostas e respostas em lote. |
| Banco de dados | Alteração da estrutura, de contas, de chaves de API ou de áreas com ferramenta própria por SQL. |
| Relatórios | Painéis prontos, atualização automática e agendamento. |
| Integrações | Servidor MCP próprio e conexão com outros servidores MCP ou com programas de geração de áudio. |
| Desafios | Mudanças no MCP de Desafios ou na insígnia que administra desafios pela Web. |

#### Decisões descartadas durante a definição

| Alternativa considerada | Regra final |
| --- | --- |
| Adicionar um botão de envio de áudio ao Studio | O envio de narração faz parte do StarDust Backoffice, e o Studio é retirado. |
| Retirar o Studio antes ou só depois de todas as áreas serem substituídas | A retirada faz parte da primeira versão, depois da verificação em produção. |
| Criar um servidor MCP, no computador ou no Server | O produto é uma CLI, que pode ser usada com ou sem IA. |
| Substituir as contas de administrador por uma chave especial | O acesso usa a conta de administrador, com a senha digitada no terminal. |
| Salvar uma sessão com permissão total em produção | A sessão salva só lê. Cada aplicação exige a senha. |
| Exigir a senha também em staging ou deixar a IA aplicar em produção | A IA aplica planos aprovados em staging. Em produção, somente o administrador aplica. |
| Criar rascunhos no Server ou publicar logo após a validação | A publicação exige plano, confirmação e cópia local. |
| Atender um único ambiente ou exigir uma instalação por ambiente | A mesma ferramenta atende staging e produção. Staging é o padrão, e produção é escolhida explicitamente. Um Server local é aceito somente para desenvolvimento e testes. |
| Associar áudios por reconhecimento de fala ou somente um por vez | A pasta é associada pelo número no nome, e o envio individual continua possível. |
| Remover ou manter em silêncio a narração quando o texto muda | A comparação avisa, e o administrador decide. |
| Manter a geração automática de narração | A geração é retirada do produto, e os áudios existentes são preservados. |
| Excluir conteúdo com progresso ou proibir toda exclusão | Só é possível excluir o que nenhum aluno começou. |
| Alterar também as recompensas dos alunos | A ferramenta altera somente a trilha. |
| Alterar o progresso de qualquer grupo descrito | A alteração atinge um aluno ou todos com progresso em uma estrela ou planeta. |
| Entregar o e-mail dos alunos ou ocultar toda identificação | A IA recebe o nome e o perfil público, sem o e-mail. |
| Criar painéis prontos ou depender apenas do PostHog | A ferramenta fornece dados, e a IA monta os relatórios. |
| Conectar a ferramenta a servidores MCP de outros serviços | A IA combina os serviços quando necessário. |
| Incluir o Hermes na primeira versão | O uso remoto fica fora do escopo. |
| Permitir SQL livre, somente leitura ou conexão direta com o banco | O Server executa consultas restritas e gravações controladas nas áreas permitidas. |
| Usar os nomes Studio MCP, StarDust MCP ou StarDust CLI | O produto se chama StarDust Backoffice, nome que descreve seu papel. |
