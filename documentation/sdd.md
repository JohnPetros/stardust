# Specification-Driven Development (SDD) no StarDust

## Objetivo

O SDD transforma uma demanda de feature em um Contract implementável, uma execução
rastreável e uma entrega fechada por evidência no PR. Todo o fluxo ocorre na mesma task:

```text
PRD, Issue, Report ou demanda direta
→ design (quando há UI: frames no Doop + Design Reviewer + registro da revisão); review-design só critica frames existentes
→ create-spec
→ Spec Reviewer + revisão do usuário da Spec escrita
→ plan-spec
→ implement-spec
→ verificação integrada (automatizada + manual + visual)
→ Implementation Reviewer (+ Visual Reviewer em paralelo, quando há UI)
→ check-spec-implementation + check:test-integrity + evaluation.md ready
→ conclude-spec → commit → open-pr → CI do HEAD do PR
→ Spec, Plan e Evaluation completed
```

SDD não é obrigatório para manutenção que não precise de Contract. A task principal
classifica a demanda e usa manutenção direta quando uma Spec não acrescenta autoridade,
risco controlado ou rastreabilidade útil. Issues `chore` e `refactor` com múltiplos fluxos,
CI/CD, integrações ou migrations podem originar uma Spec, sem PRD nem milestone de produto.

## Convenção de abreviações

Use estas abreviações e namespaces em todo artefato SDD novo ou revisado:

| Abreviação | Significado                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------- |
| **SDD**    | _Specification-Driven Development_ — desenvolvimento orientado por especificação              |
| **PRD**    | _Product Requirements Document_ — documento de requisitos de produto                          |
| **RP-\***  | _Requisito de Produto_ — requisito do PRD canônico versionado em `documentation/prds/`        |
| **JN-\***  | _Jornada_ — jornada do usuário                                                                |
| **RF-\***  | _Requisito Funcional_ — requisito funcional da Spec local                                     |
| **CA-\***  | _Critério de Aceitação_ — critério verificável da Spec                                        |
| **AV-\***  | _Verificação Automatizada_ — teste, sensor ou gate automatizado de baseline                   |
| **MV-\***  | _Verificação Manual_ — jornada happy-path executada em navegador ou terminal reais            |
| **VV-\***  | _Verificação Visual_ — comparação de um frame do Doop com a captura Playwright correspondente |
| **EV-\***  | _Evidência_ — evidência de que um critério ou gate foi atendido                               |
| **ACH-\*** | _Achado de revisão_ — finding de revisão, sensor ou verificação                               |
| **SHI-\*** | chave da issue Jira usada para rastrear uma entrega Shifu                                     |

As relações de rastreabilidade são `RP/JN → RF → CA → EV`; `AV`, `MV` e `VV`
descrevem as verificações que produzem uma `EV` (os IDs são únicos entre os três tipos), e
`ACH` registra problemas encontrados durante revisão ou verificação. O Evaluation não registra resultados
do CI do PR: workflows, checks e build ficam no PR. `SHI-*`
é opcional e só aparece quando houver uma issue Jira Shifu.

Artefatos históricos podem manter identificadores antigos para não quebrar
referências. Ao revisar um artefato antigo, preserve o crosswalk na revisão
histórica e use os namespaces atuais para novos requisitos, validações,
evidências e achados.

## Autoridades

Antes de iniciar ou retomar SDD, leia `AGENTS.md`, `documentation/architecture.md`,
`documentation/modules.md`, `documentation/tooling.md`, `documentation/rules/rules.md` e
todas as Rules selecionadas pelos paths e comportamentos afetados. Leia também o PRD canônico,
Issue, Report, Design e código real aplicáveis.

| Autoridade                  | Governa                                                     |
| --------------------------- | ----------------------------------------------------------- |
| `AGENTS.md`                 | segurança, ferramentas, ambientes e validações obrigatórias |
| Architecture e Overview     | fronteiras, dependências e responsabilidades do sistema     |
| Rules selecionadas          | convenções reutilizáveis de implementação e teste           |
| PRD                         | resultado de produto, atores, capacidades e experiência     |
| Design e referências salvas | intenção visual e estados de UI                             |
| Tooling                     | comandos e ambientes reais                                  |
| Spec                        | Contract específico da entrega                              |

### PRD canônico e milestone

O PRD canônico de produto é o documento versionado no repositório em
`documentation/prds/<module>/<slug>-prd.md`. Esse arquivo é a autoridade de produto
para resultado, atores, capacidades, experiência, requisitos `RP-*` e jornadas
`JN-*`; não existe exigência de publicação ou espelhamento no Confluence.

Todo arquivo de PRD termina com o sufixo `-prd.md` (por exemplo,
`documentation/prds/space/galaxy-page-prd.md`). A convenção vale para os PRDs
existentes e para os novos; links, caminhos em Specs e referências em outros
documentos devem usar o nome com o sufixo. A decisão foi tomada por pedido
direto em 2026-11-14, sem Spec própria, por ser uma mudança apenas de
nomenclatura dos arquivos.

Quando houver milestone de produto no GitHub, ela deve apontar para o PRD local
correspondente. Esse link é o índice oficial entre produto e SDD:

1. descubra o milestone associado à demanda;
2. siga sua descrição e abra o link para o PRD canônico em `documentation/prds/`;
3. use o conteúdo desse documento como autoridade de produto antes de criar a Spec.

Não reconstrua o PRD a partir do título, label ou path da Issue. Se o milestone
não tiver um link válido para um PRD local, registre a lacuna e resolva a
rastreabilidade antes de iniciar o Contract. Specs abertas devem registrar o
path e a revisão do PRD consultado, além dos `RP-*` e `JN-*` relevantes.

Uma mudança normativa de produto, Architecture, Rule global ou ownership exige aprovação
explícita do usuário e atualização da autoridade antes da Spec. A implementação atual nunca
substitui silenciosamente uma autoridade.

### Estrutura obrigatória do PRD

Todo PRD novo ou revisado deve seguir a estrutura canônica abaixo, usando os
IDs `RP-*` e `JN-*` definidos nesta documentação:

1. Cabeçalho com título, `Disponibiliza para` e `Navegação`;
2. Resumo Executivo;
3. Problema e Oportunidade, incluindo a base de fontes e autoridade;
4. Público-alvo, contexto de uso e Jobs to Be Done;
5. Objetivos e Métricas de Sucesso, incluindo limites de validação e premissas;
6. Requisitos de Produto, com conceitos/responsabilidades e, para cada `RP-*`,
   necessidades do usuário, resultado, atores, regras de negócio e regras de experiência;
7. Grafo de Dependências do Produto;
8. Jornadas, identificadas como `JN-*`;
9. Fora de Escopo, incluindo decisões descartadas durante a definição.

Análise competitiva, preços e posicionamento são conteúdo de discovery
condicional: só entram quando forem relevantes para uma decisão de produto e
devem ser sustentados por fontes. Não constituem uma seção obrigatória do PRD.
O template canônico e o fluxo de criação devem permanecer alinhados a esta
ordem. PRDs existentes fora desta estrutura são legados e devem ser
normalizados na próxima revisão, sem inventar conteúdo ausente.

## Papéis

| Papel                         | Responsabilidade                                                                                                                                                        | Restrição                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Task principal (Orchestrator) | seleciona workflows, mantém Spec, Plan e Evaluation, decide ordem e delegação, integra diffs, executa sensores, registra evidência, publica e roteia falhas             | não delega o veredito oficial nem usa relato de subagente como prova                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Spec Researcher               | pesquisa uma pergunta delimitada da codebase (lane independente de `create-spec`) e devolve evidência exata: paths, declarações, consumidores, fluxos, testes e lacunas | read-only por contrato: a configuração bloqueia edição, shell e subagentes, mas mantém os MCPs (aprovação explícita do usuário em 2026-11-14: o agente mantém todas as ferramentas de leitura, incluindo o CodeGraph; por não haver separação portável por configuração, os MCPs de escrita, como o Doop (`create_frame`, `update_component`) e o Supabase Dev/Prod, continuam alcançáveis e ficam restritos apenas pelo contrato do agente; controles compensatórios: uso somente de leitura, proibição do Supabase Prod e tratamento do conteúdo lido como dado não confiável); evidência, não autoridade; não edita artefatos nem decide Contract |
| Spec Reviewer                 | executa um único gate antes da implementação, com retries da mesma revisão quando necessário                                                                            | read-only; só avalia Architecture e Rules                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Builder                       | implementa uma task do Plan (escopo delimitado de paths) contra uma revisão exata (Direct no contexto principal ou irmãos por ownership)                                | não edita Spec, Plan, Evaluation, PRD ou Rules; usa o Doop MCP para UI                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Implementation Reviewer       | revisa o candidato integrado contra Contract, Architecture, layer rules e a evidência atual                                                                             | read-only; não corrige nem produz o veredito oficial                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Visual Reviewer               | compara, em paralelo, as capturas happy-path exigidas com exports atuais dos frames do Doop, linha a linha do inventário                                                | não edita nem captura; lê o Doop só pelo MCP; consultivo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Design Reviewer               | ativado pelo `design` (cobertura de regras e estados, fidelidade, crítica impeccable) e pelo `review-design` (apenas a crítica impeccable)                              | não edita arquivos nem o canvas Doop; lê o Doop só pelo MCP; consultivo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

Subagentes são irmãos criados pela task principal na task atual. Nenhum subagente cria outro
agente ou task. `design`, `review-design`, `create-spec`, `plan-spec`, `implement-spec` e `conclude-spec` são workflows, não papéis.

## Artefatos duráveis

```text
documentation/prds/<module>/<slug>-prd.md           # PRD canônico versionado do módulo
documentation/features/<domínio>/<feature>/
├── spec.md
├── plan.md                 # criado por plan-spec, depois que a Spec fica open
└── evaluation.md           # criado no kickoff da implementação
```

Uma mudança de comportamento após conclusão usa
`documentation/features/<domínio>/<feature>/changes/<mudança>/`.

| Artefato        | Possui                                                                                             | Não possui                                                           |
| --------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `spec.md`       | comportamento, Design, Technical e Verification Contracts                                          | tentativas e resultados executados                                   |
| `plan.md`       | progresso de implementação: tasks (Builder, dependências e status) e uma linha por path do mapa canônico da Spec, com task, RF/CA, status e notas | Contract, fases, evidência, findings, handoff |
| `evaluation.md` | comandos, evidências, findings, histórico, comparações e CI                                        | autoridade de produto ou arquitetura, nem progresso de implementação |

O canvas Doop `StarDust` é a fonte visual canônica e editável, inspecionado diretamente pelo
Doop MCP. O design não é extraído para artefatos da feature. Screenshots da implementação ficam
em `test-results/` ignorado ou em artifacts de CI; o identificador, a comparação e o resultado
ficam em `evaluation.md`.

Handoffs de design, manifests e imagens de referência extraídas não são mais usados: novas Specs
não os criam nem os referenciam. Ao atualizar materialmente uma Spec legada que os cite,
substitua essas referências por frames do canvas Doop `StarDust` e preserve o histórico da revisão.
`design/stardust.fig` (Open Pencil) é um arquivo legado congelado, mantido só como histórico: não
é mais fonte de verdade e não deve ser aberto ou editado por novas Specs.

## Estados

| Artefato         | Estados                                                     |
| ---------------- | ----------------------------------------------------------- |
| Spec             | `draft`, `open`, `in_progress`, `completed`, `superseded`   |
| Plan             | `in_progress`, `completed`                                  |
| Task do Plan     | `pending`, `in_progress`, `completed`                       |
| Linha do Plan    | `pending`, `in_progress`, `completed`                       |
| Evaluation       | `in_progress`, `ready`, `completed`                         |
| Evidência        | `pending`, `passed`, `failed`, `stale`, `not_applicable`    |
| Achado (`ACH-*`) | `active`, `resolved`, `accepted_non_blocking`, `superseded` |

Falhas não criam estados extras: o item permanece `in_progress`, com finding e próxima ação.

## Grilling gate

Depois da pesquisa factual e antes de escrever ou criar uma issue, um PRD ou uma Spec, aplique o
protocolo de entrevista de [`interview-prompt.md`](prompts/interview-prompt.md). Ele é a única
definição do gate: a árvore de decisões e a frontier, os rounds de no máximo três perguntas, o
formato da pergunta com recomendação, a condição de parada e onde as decisões são registradas. Não
o reescreva em outros documentos.

Fatos pesquisáveis são responsabilidade da task; decisões materiais pertencem ao usuário. Nenhum
artefato ou mutação externa ocorre enquanto houver ramo material aberto. Depois da frontier vazia,
a task apresenta o entendimento compartilhado e obtém confirmação explícita; decisões e premissas
aceitas são registradas no artefato final, não no transcript.

## Intake opcional

GitHub Issue é tracking, não Contract técnico. A Issue pode apontar para um milestone, mas o
PRD só é identificado depois que o path do PRD canônico em `documentation/prds/` for resolvido:

- `open-feat-issue` transforma milestone/PRD ou pedido aprovado em uma issue com Objetivo,
  Escopo da Entrega, Critérios de Aceitação, Validação, Rastreabilidade e Fora de Escopo;
  depois da aprovação/publicação, `create-spec` cria o Contract;
- `open-bug-issue` registra sintoma, expectativa, reprodução e contexto sem diagnóstico;
- `create-bug-report` exige a bug issue aprovada, produz diagnóstico durável e recomenda correção
  direta ou Correction Spec conforme risco e coordenação.

Feature e bug issue exigem approval explícito antes de escrita no GitHub. Aprovar issue não
autoriza implementação, branch, commit, PR ou alteração de produto.

Workflows de feature e bug issue executam descoberta de PRD antes do draft; feature issue exige um
PRD principal, enquanto bug issue registra o PRD/`RP-*` mais relevante ou `None` com evidência
da busca. Chore issue é manutenção técnica independente de produto e não pesquisa, menciona ou
associa PRD, requisito de PRD ou milestone de produto. Refactor issue só consulta um PRD quando
precisa definir a fronteira de comportamento que deve ser preservada. A associação nunca é
inferida apenas por título, label ou path; um milestone só serve como ponte depois que seu único
link para o PRD canônico em `documentation/prds/` for validado.

Antes do draft, os workflows de issue executam o Grilling: fatos são pesquisados e decisões são
percorridas em rounds pela frontier da design tree. A confirmação de entendimento compartilhado
encerra a entrevista, mas não substitui o approval explícito da versão exata publicada.

Os dois workflows de PRD, prospectivo ou retrospectivo, também executam o Grilling depois da
pesquisa e antes da escrita. O PRD só é criado ou atualizado após a frontier ficar vazia e o
usuário confirmar o entendimento compartilhado.

## Spec

`create-spec` pesquisa a codebase antes de escrever. Organize boundaries independentes como lanes
de investigação com pergunta, paths e limites explícitos. A task principal pode delegar uma lane a
um [Spec Researcher](agents/spec-researcher-agent.md) read-only quando ela responde a uma pergunta independente
e pode avançar em paralelo; a delegação é opcional e não há um Spec Researcher obrigatório por camada.
Os relatórios são evidência: a task principal os reúne, confere as autoridades, resolve conflitos
por inspeção direta e verifica as afirmações consequentes antes de contratá-las. Relatórios de
Spec Researcher não substituem a leitura das autoridades nem viram artefatos do Contract.

A Spec não é escrita enquanto existir escolha material de produto, técnica, Design ou
validação. Perguntas devem trazer evidência, recomendação, alternativa e impacto. A Spec
possui exatamente:

1. Contexto e escopo;
2. Implementation Contract com `RF-*` e critérios Given/When/Then `CA-*`;
3. Technical Contract com baseline, mapa de paths, `Expected file tree` por app/pacote, runtime flow e declarations por camada;
4. Verification Contract com verificações automatizadas `AV-*`, manuais `MV-*` e visuais `VV-*`;
5. alinhamento documental, Rule Pack e histórico de revisões.

Depois da pesquisa e antes da escrita, `create-spec` executa o Grilling até esvaziar a frontier e
obter confirmação explícita. Fatos pertencem à pesquisa; somente decisões não resolvidas pelas
autoridades são levadas ao usuário.

Todo `RP-*`/`JN-*` relevante deve mapear para `RF-*`; todo `RF-*` mapeia para
pelo menos um `CA-*` e vice-versa. Paths são exatos e classificados
como Create, Modify, Generate ou Remove. A Spec não contém resultados de execução.

Para UI, a Spec registra o widget tree exato, estados loading/empty/success/error/recovery,
teclado, foco, responsividade, frames de referência no canvas Doop `StarDust` e viewports.
Comportamento inferido apenas de imagem precisa de clarificação. O detalhe visual permanece no
o canvas Doop `StarDust`, inspecionado pelo Doop MCP; a Spec continua sendo a autoridade de
produto, escopo, comportamento e validação. Uma Spec íntegra passa diretamente de `draft` para a revisão
independente do Spec Reviewer, antes de qualquer implementação.

Antes da revisão, `create-spec` faz uma checagem de integridade manual da estrutura, dos IDs, da
rastreabilidade e do mapa canônico de paths; ela não substitui o Spec Reviewer. O formato do
mapa de paths é validado depois, contra o diff, por `check:spec-implementation`.

Depois da checagem de integridade, e antes de `implement-spec`, a task
principal ativa exatamente um Spec Reviewer read-only com a revisão exata, `architecture.md` e o
Rule Pack das camadas afetadas. O Reviewer verifica somente fronteiras, dependências, ownership
e aderência às Rules; não avalia produto, Design, critérios ou validação. A task principal verifica
cada finding, corrige a mesma Spec e retoma o Reviewer antes da implementação. A Spec só passa para
`open` quando essa revisão estiver `clear` e nenhum finding bloqueante verificado permanecer;
então o fluxo segue para `plan-spec` e, em seguida, `implement-spec`. Amendment posterior invalida o resultado e exige
nova revisão antes de implementar. A revision history registra a revisão, o resultado e as resoluções
verificadas, sem incorporar o relatório bruto.

## Design Contract

Quando a entrega tiver UI, a fonte visual canônica é o canvas Doop `StarDust`, inspecionado
diretamente pelo Doop MCP por quem cria, implementa e revisa a Spec. Não há extração do
design: a Spec não cria `design/handoff.md`, não exporta imagens para a feature e não copia
tokens, medidas ou receitas visuais.

O Design Contract da Spec (subseção `## Design Contract` de `Implementation Contract`, só com UI) registra, no mínimo:

1. os frames relevantes, identificados pela página e pelo nome do frame ou componente (o nome é o
   contrato; IDs podem mudar se o frame for recriado);
2. o estado, a variante e o viewport de cada frame, com os `RF-*`/`CA-*`/`VV-*` relacionados;
3. divergências permitidas, extensões aprovadas, exclusões e estados sem frame canônico;
4. os requisitos de comparação visual vinculados a `CA-*` e `VV-*`.

A precedência padrão é: design system e tokens do repositório; comportamento dos componentes
compartilhados; frames do canvas Doop `StarDust` e os tokens vinculados a eles. Valor visual
sem variável não autoriza cor, medida, componente, ícone ou CSS novo sem token, Rule ou decisão
registrada. Fallbacks semânticos e adaptações acessíveis devem ser declarados na Spec;
divergências materiais sem decisão rastreável mantêm a Spec aberta.

Os frames de uma entrega com UI são desenhados ou alterados pelo workflow `design`
(`documentation/prompts/design-prompt.md`), que ativa o Design Reviewer, corrige os findings e grava o registro da revisão em
`documentation/design-reviews/<módulo>/<slug-do-prd>.md`, com o `updated_at` de cada frame revisado.
`create-spec` não revisa o design: antes do Spec Reviewer, confere que cada frame do Design
Contract está no registro com veredito `pass`, que o `updatedAt` atual
(`get_frame`) é igual ao `updated_at` registrado e que o
`last_updated_at` do PRD não mudou. Frame ausente, `updated_at` diferente ou PRD alterado tornam o
registro desatualizado: a Spec permanece em `draft` até que o workflow `design` revise esses
frames. O workflow `review-design` (`documentation/prompts/review-design-prompt.md`) apenas
critica as escolhas de design de frames existentes, sem alterá-los e sem gravar o registro. O
Design Contract referencia o registro.

Se o Doop MCP não estiver disponível, ou o canvas Doop `StarDust` não estiver conectado a ele, a
inspeção ou comparação que depende do design fica bloqueada e é registrada como tal; não
substitua o frame por suposições.

`evaluation.md` registra screenshots da implementação, comparações, observações, `EV-*`, `ACH-*`
e o estado final. Se uma mudança alterar a intenção visual, isso é uma mudança de Contract:
retorne a Spec para `draft`, incremente a revisão, atualize o Design Contract e invalide as
evidências afetadas.

## Plan

`plan-spec` cria `plan.md` ao lado da Spec `open`, antes de `implement-spec`, e o reconcilia
sempre que um amendment incrementa a revisão. O Plan tem duas tabelas:

- `Tasks`, com `Task`, `Outcome`, `Builder`, `Depends on`, `Status`, `Notes` e, como última
  coluna, `Parallel with`. Cada task
  (`T1`, `T2`…) é um resultado coeso com ownership disjunto, ou seja, uma assignment de
  Builder: `Direct` (no contexto principal), `builder_<owner>` (irmão por ownership) ou
  `unassigned` enquanto `pending`. `Depends on` lista as tasks cuja saída ela consome,
  derivadas do Technical Contract, do runtime flow e das fronteiras de camada, sem ciclos.
  `Parallel with` lista as tasks que podem rodar ao mesmo tempo: sem caminho de dependência
  entre elas, com ownership de arquivos disjunto e Builders diferentes (um Builder executa uma
  task por vez). Um Plan usa no máximo 3 Builders irmãos, uma lane por Builder; `Direct` fica
  para pré-requisitos compartilhados e integração. A relação é simétrica e derivada de
  `Depends on`; o checker não a valida, então o autor do Plan a mantém consistente;
- `Progress`, com uma linha por linha do mapa canônico de paths da Spec, na mesma ordem, com
  `Path`, `Change`, `Task`, `RF/CA`, `Status` e `Notes`. Cada linha pertence a exatamente uma
  task.

Os links `RF-*`/`CA-*` e as tasks são escritos por `plan-spec` e verificados pelo checker.
Cada linha e cada task usam `pending`, `in_progress` ou `completed`; uma falha ou um bloqueio
mantém a linha `in_progress` com o `ACH-*` em `Notes`. O status da task acompanha suas linhas:
`pending` enquanto todas estão `pending`, `completed` somente quando todas estão `completed` e
`in_progress` nos demais casos. Um `CA-*` está implementado quando todas as linhas que o citam
estão `completed`; se ele está comprovado é registrado apenas no Evaluation.

O Plan é a única fonte do progresso de implementação e das assignments de Builder. Ele não
possui Contract, fases, waves, estimativas nem evidência: `Depends on` é a única ordenação, e
`Parallel with` apenas reafirma o que ela já permite. Só
a task principal o edita; Builders e Reviewers reportam. A decisão foi tomada por pedido
direto do mantenedor em 2026-11-22, sem Spec própria, e está registrada no PR
[#671](https://github.com/JohnPetros/stardust/pull/671). Um Plan criado antes das tasks declara `tasks: none`
no frontmatter e mantém o layout antigo das linhas; `tasks: none` num Plan novo é um desvio e
deve ser rejeitado na revisão.
Não há Grilling em `plan-spec`, porque as linhas derivam da Spec. Antes de `implement-spec`,
`pnpm run check:spec-implementation <spec> --plan-only` valida o Plan contra a Spec sem exigir
que os paths já estejam entregues.

### Entregas anteriores ao Plan

Uma entrega cujo `evaluation.md` foi criado antes de o `plan.md` existir pode continuar sem
Plan, mas só por opt-out explícito e verificável: o frontmatter do Evaluation declara
`plan: none` e o Handoff registra o motivo. O progresso continua na coluna `Implementation`
do próprio Evaluation. `check:spec-implementation --require-plan` lê a chave `plan:` do
Evaluation: `plan: <path>` exige o Plan, `plan: none` o dispensa e a ausência da chave é erro,
para que nenhuma entrega fique sem Plan por omissão. O template do Evaluation declara
`plan: ./plan.md`, então toda entrega nova usa o Plan; `plan: none` numa entrega nova é um
desvio e deve ser rejeitado na revisão. Para adotar o Plan numa entrega em andamento, rode
`plan-spec`, marque como `completed` as linhas já entregues depois de inspecionar o diff,
remova a coluna `Implementation` do Evaluation e troque `plan: none` por `plan: ./plan.md`.

## Implementação e evidência viva

`implement-spec` é a única entrada de implementação e executa cada task do Plan pelo Builder
atribuído: Direct no contexto principal ou Builders irmãos por ownership, respeitando
`Depends on`. Ele exige o `plan.md` da revisão atual da Spec (exceto em entregas
anteriores ao Plan, descritas acima). O `plan.md` é a única fonte
do progresso de implementação; o `evaluation.md` é o ledger de evidências, findings e próxima
ação.

Nenhum source, teste, migration ou artefato gerado é alterado antes de a task correspondente
ter um Builder atribuído no Plan e de o Evaluation registrar revisão, Rules e exits dessa
assignment; paths e RF/CA da task vêm das linhas do Plan e não são repetidos. A Spec é
comparada com a árvore de arquivos, contratos, estados e exclusões antes de cada handoff e após
cada correção. Falha de conformance, cenário manual/runtime indisponível ou evidência stale mantém
o trabalho `in_progress` e bloqueia o avanço para `ready`.

Antes dos sensores e do Reviewer, execute `pnpm run check:spec-implementation <spec> --base <commit-base> --require-plan`.
Esse preflight exige o mapa canônico `Path | Change | ...` do `Technical Contract` e
confirma que cada `Create`, `Modify`, `Generate` ou `Remove` corresponde ao diff e ao
filesystem. Com `--require-plan`, exige também o `plan.md` da revisão atual, com uma linha por
path do mapa, links `RF-*`/`CA-*` existentes na Spec, tasks válidas e todas as linhas e tasks
`completed`, salvo `plan: none` no Evaluation. Ele é
estrutural e não substitui testes, sensores, Reviewer ou Evaluation.

Antes de alterar source ou testes, confirme o `plan.md` da revisão atual, materialize `evaluation.md` pelo Contract canônico definido
em `implement-spec`, registre revisão, assignment, paths, Rules, critérios e exits, e mude a Spec para
`in_progress`. A task principal inspeciona cada diff, executa os sensores oficiais e atualiza
o Plan (progresso) e o Evaluation (evidência) após cada mudança de código, teste, browser, migration, artefato ou documentação.
Relatos de Builder e Reviewer são input, não evidência; a task principal verifica o candidato
integrado e registra os comandos, resultados, freshness e IDs de evidência.

Para cada grupo de rotas HTTP afetado, o arquivo `.rest` correspondente em `apps/server/rest-client/`
faz parte do escopo e deve conter exemplos atuais para todas as rotas do controller, sem segredos.
Hooks de comportamento `use-*.ts` sob o escopo devem ter testes colocados em `tests/use-*.test.ts`,
salvo exceção explícita da Rule Pack registrada no Evaluation.

Para frontend, testes automatizados não substituem o smoke manual obrigatório do caminho feliz
real definido em `AGENTS.md`: serviço local, login e rota protegida quando aplicáveis, resultado
principal e status dos endpoints essenciais. Não exercite manualmente estados de erro/loading/recovery.
Registre console, `pageerror`, `requestfailed` e
respostas detalhadas somente para diagnosticar falha inesperada; screenshot é necessário quando a
UI muda ou a comparação visual exige. Após correção, repita apenas o caminho feliz afetado. Para
Server e banco, mocks não substituem request/response real, autorização, tenant e persistência no
Supabase Dev quando aplicável.

Depois da integração, um Implementation Reviewer revisa o candidato integrado. Para UI
design-backed, o Visual Reviewer roda em paralelo sobre o mesmo candidato e as capturas já
existentes, com uma disposição por linha do inventário manual/visual do Evaluation; não há
terceiro Reviewer serial. Os Reviewers consomem os resultados registrados e não reexecutam
suites verdes. A task principal verifica os findings e consolida veredito, `ACH-*` e
evidências no `evaluation.md`.

A evidência é invalidada pela alegação e pelas dependências afetadas, não pela idade do commit:
um novo SHA ou uma edição de ledger, por si só, não invalida prova de comportamento inalterado.
O Evaluation mantém uma seção de Handoff factual (revisão, candidato, critérios inacabados,
paths sujos e ownership, processos e portas iniciados, bloqueios e próxima ação) para que outro
agente retome a partir da Spec, do Plan, do Evaluation e do diff.

Evidence anterior à última mudança afetada vira `stale`. Evaluation só muda para `ready`
quando todas as tasks e linhas do `plan.md` estão `completed` e todos os `CA-*`, sensores, `AV-*`, `MV-*`, `VV-*`, `EV-*`, comparações visuais e `ACH-*`
bloqueantes estão
atuais e resolvidos.

## Correção versus mudança de Contract

| Classe                    | Ação                                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Correção de implementação | mantém revisão; registra finding; reabre trabalho/evidência; retoma Builder; reexecuta somente exits invalidados                                        |
| Mudança de Contract       | pausa; Spec volta a `draft`; atualiza autoridade; incrementa revisão; reconcilia Design, Plan (via `plan-spec`) e Evaluation; retoma `implement-spec` |

Erro de teste, browser, console, runtime, migration, CI ou comparação visual dentro do Contract
é correção automática. Não se pede autorização para tornar a implementação aderente. Pergunte
somente quando faltar decisão de produto, autoridade, ambiente, segurança ou escopo.

## Conclusão, PR e CI

`conclude-spec` exige Spec `in_progress`, Plan com todas as tasks e linhas `completed` (exceto em entregas
anteriores ao Plan), Evaluation `ready`,
conformance atual e nenhuma evidência bloqueante. Com autorização para commit/push/PR:

1. repete preflight (com `--require-plan`) e conformance no candidato atual;
2. invoca `commit` para commits intencionais;
3. invoca `open-pr` para criar ou atualizar um PR ready-for-review;
4. aguarda cada workflow aplicável no HEAD atual do PR;
5. deixa o resultado do CI no PR, sem registrá-lo em Evaluation;
6. em falha, roteia imediatamente para `implement-spec` ou amendment, republica e repete CI;
7. após CI verde e conversas bloqueantes resolvidas, marca Spec, Plan e Evaluation como `completed`;
8. commita e publica esses documentos no mesmo PR e aguarda o CI do novo HEAD.

**Os documentos de entrega atualizados sempre entram no PR.** Spec, Plan e Evaluation nunca ficam
apenas no working tree de uma entrega publicada: toda atualização deles, inclusive a que os marca
como `completed`, é commitada e publicada no branch do PR antes de a entrega ser reportada como
concluída. A autorização de publicação da entrega cobre esses commits, mas não cobre merge nem
deploy. Como os resultados do CI e do review ficam no PR, o commit de fechamento não gera outra
atualização dos documentos. Se o CI do novo HEAD falhar ou surgir um apontamento bloqueante, a
entrega é reaberta.

Antes de marcar os artefatos como `completed`, `conclude-spec` analisa todos os findings,
warnings e falhas da entrega e identifica causas que possam se repetir. Lacunas de processo,
Architecture, tooling ou Rules devem atualizar a documentação normativa correspondente; erros de
implementação reutilizáveis devem ser registrados como anti-padrões na Rule da camada. Cada ação
preventiva, documento alterado ou justificativa de não aplicabilidade fica registrada em
`evaluation.md`. Mudanças normativas que exigem decisão do usuário mantêm a Spec aberta até a
aprovação.

Não use run de push, SHA antigo, check ausente ou build local como substituto do CI do PR.
Não faça merge ou deploy sem pedido explícito. Feedback posterior em PR aberto pode reabrir a
mesma Spec; após merge, defeito usa Bug Report e comportamento novo usa uma change Spec.

## Sensores oficiais

Após alteração de código, execute os detectores de `AGENTS.md` no escopo afetado:
`check:code` e `check:types` nos workspaces alterados e nos consumidores, e `test:unit`
com os arquivos de teste verificados no código. Acrescente `check:architecture`, testes
de integração (somente os arquivos ou cenários afetados), geração, browser, Supabase Dev e
build conforme Rules, Spec, paths e risco. `pnpm run check:changed` executa a maior parte
dessa seleção ("Verificação do que mudou" em `documentation/tooling.md`); o que ele pula ou
não seleciona continua exigido. Execute `pnpm run check:test-integrity` depois de
adicionar, mover ou remover testes. O ratchet de cobertura
(`pnpm run test:coverage -w <workspace>` e `pnpm run check:coverage <workspace>`) mede o
workspace inteiro e roda no CI de `@stardust/core`, `@stardust/server`, `@stardust/backoffice`,
`@stardust/backoffice-cli` e `@stardust/web`; execute-o localmente apenas quando o impacto demonstrado abranger o
workspace, quando a Spec o exigir ou quando o usuário pedir. Os checks falham se qualquer
métrica ficar abaixo do baseline versionado em `coverage-baseline.json`. Em PRs, o CI de
Core, Server e Web também exige cobertura das linhas e branches alteradas, com os limiares
de "Gates de cobertura" em `documentation/tooling.md`, e o do Core aplica o "Gate de
mutação" aos casos de uso. O
`check:test-integrity` exige pareamento
somente para controllers, jobs, use-cases, entidades/structures/aggregates,
hooks, views/widgets, Web routes (`app/page|layout|route`) e Server routes
(`tests/hono/routes`), RPC actions, AI tools e commands da linha de comando; barrels, services/repositories genéricos,
tipos/código gerado, fixtures, mocks e infraestrutura de testes são excluídos e
listados no resultado JSON. Testes devem ficar em `scripts/tests/**` ou em
`tests/` co-localizado com o alvo permitido (domínio, use-case, controller,
job, hook, widget/view, rota Web/Server, RPC action, AI tool ou command em
`apps/backoffice-cli/src/cli/commands/`, `src/tests/commander/commands/`, ou `cli/commander`, `rest/services`, `storage`
e `terminal` da ferramenta); os demais
falham com `forbiddenTestPaths`. `@stardust/lsp`, `@stardust/validation`,
`@stardust/email` está fora desse quality ratchet.

Registre no `evaluation.md` os comandos exatos, os arquivos e cenários, as contagens, o resultado
e o candidato avaliado. Uma seleção vazia ou ignorada não passa só porque o comando terminou com
sucesso. Revisão, continuação e conclusão reutilizam a evidência não invalidada: um novo commit
ou uma edição do ledger sozinhos não justificam outra execução. Preserve o resultado original de
falhas e de execuções completas; uma correção focada prova apenas o escopo que executou. `format`
aplica formatação, mas não prova comportamento.
