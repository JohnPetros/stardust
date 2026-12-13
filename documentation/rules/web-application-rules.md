# Para que serve?

É a aplicação que permite aos usuários acessarem as funcionalidades do StarDust Core por meio de um navegador web. Além disso, ela também processa requisições HTTP de outros sistemas ou aplicações via padrão REST, bem como executa tarefas assíncronas por meio de filas.

# Desenvolvimento

A Web não possui client Supabase: a confirmação de criação de perfil usa polling via `RealtimeContext`. Nunca use uma chave API `secret`/`service_role` na Web.

## Documentação do Next.js

O Next.js é atualizado com frequência, e APIs, convenções de arquivos e comportamentos mudam entre versões. A fonte obrigatória é a documentação distribuída com o próprio pacote instalado, que corresponde exatamente à versão usada pelo projeto:

```
apps/web/node_modules/next/dist/docs/
```

- **Antes de escrever ou alterar código que dependa do Next.js** (rotas, layouts, Server e Client Components, busca de dados, cache, Server Actions, metadata, `next.config.js` etc.), localize e leia o guia correspondente nessa pasta. O mesmo vale antes de afirmar como o framework se comporta.
- **Não use fontes externas para o Next.js:** nem Context7, nem busca na web, nem o site nextjs.org, nem o conhecimento de treinamento do modelo. Elas podem descrever outra versão. Se divergirem da pasta acima, vale a pasta.
- **Como navegar:** comece por `index.md`. A aplicação usa o App Router, documentado em `01-app/` (`01-getting-started/`, `02-guides/` e `03-api-reference/`). `02-pages/` trata do Pages Router; `03-architecture/` cobre compilador, Fast Refresh e navegadores suportados. Para achar um assunto, busque o termo nos arquivos da pasta.
- **Pasta ausente** (checkout ou worktree novo): rode `pnpm install` na raiz do repositório. Se a pasta continuar indisponível, informe o bloqueio em vez de recorrer a uma fonte externa.
- **Assunto não coberto** pela documentação instalada: registre a lacuna no relato ou no PR.

Esta regra vale só para o Next.js. Para as demais bibliotecas, siga as [Regras de Uso de MCPs](./mcp-rules.md).

## Tecnologias e bibliotecas

- **Framework:** [Next.js](https://nextjs.org/) com TypeScript — framework full-stack para React, oferecendo renderização do lado do servidor (SSR), geração de páginas estáticas (SSG), rotas automáticas baseadas na estrutura de arquivos e API Routes (endpoints REST).
- **Plataforma de background jobs:** [Inngest](https://www.inngest.com/) — execução de tarefas assíncronas, jobs agendados e workflows baseados em eventos.
- **Validação e actions seguras:** [Next Safe Action](https://next-safe-action.dev/) — criação de actions seguras do lado do servidor, com validação de input e tratamento automático de erros.
- **Gerenciamento de estado:** [Zustand](https://zustand-demo.pmnd.rs/) — gerenciamento de estados de interface complexos.
- **Validação de dados:** [Zod](https://zod.dev/) — validação de schemas e dados.
- **Estilização:** [TailwindCSS](https://tailwindcss.com/) — framework utilitário de CSS para estilização de HTML/JSX.
- **Componentes de UI:** [Radix UI](https://www.radix-ui.com/) — componentes acessíveis e headless para React.
- **Animações:** [Motion](https://motion.dev/) — biblioteca de animações para React.
- **Linguagem integrada:** [Delégua](https://github.com/DesignLiquido/delegua) — linguagem de programação em português com interpretador integrado.
- **Cache e fetch de dados:** [SWR](https://swr.vercel.app/) — recuperação e cache de dados em aplicações React.
- **Drag-and-drop:** [Dndkit](https://dndkit.com/) — funcionalidade de arrastar e soltar para React.
- **Testes automatizados:** [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) — testes de componentes React simulando a interação real do usuário.

> Para mais detalhes sobre as dependências e versões, consulte o arquivo [package.json](https://github.com/JohnPetros/stardust/blob/main/apps/web/package.json).

## Executando a aplicação

**Navegue até a página da aplicação web**

```bash
cd ./stardust/apps/web
```

**Instale as dependências**

```bash
pnpm install
```

**Execute a aplicação em modo de desenvolvimento**

```bash
pnpm run dev
```

> Será aberto o painel de desenvolvimento do Inngest em http://localhost:3000

## Executando os testes

```bash
pnpm run test
```
> [!NOTE]
> Defina as variáveis de ambiente de desenvolvimento no arquivo .env.local
> Para isso veja o arquivo [.env.example](https://github.com/JohnPetros/stardust/blob/main/apps/web/.env.example) para saber quais variáveis devem ser preenchidas

## Tooling

- Scripts do workspace `@stardust/web`:
  - Dev: `pnpm --filter @stardust/web run dev`
  - Build: `pnpm --filter @stardust/web run build`
  - Start (standalone): `pnpm --filter @stardust/web run start`
  - Qualidade: `pnpm --filter @stardust/web run check:code` (`lint` + `format`)
  - Tipos: `pnpm --filter @stardust/web run check:types`
  - Testes: `pnpm --filter @stardust/web run test:unit` / `pnpm --filter @stardust/web run test:unit:watch`
- Referencia geral: `documentation/tooling.md`.

## Estruturação de pastas

```
📦 Web
├─ public
└─ src
   ├─⚙️ app
   ├─🪨 constants
   ├─ 🎞️ queue
   │  ├─ jobs
   │  └─ ⚙️ inngest
   ├─ 🛜 rest
   │  ├─ controllers
   │  ├─ ⚙️ next
   ├─ 📟 rpc
   │  ├─ actions
   │  └─ ⚙️ next-safe-action
   └─ 🖥️ ui
      └─ <nome do módulo>
         ├─ styles
         ├─ hooks
         ├─ stores
         │  ├─ <nome do store>
         │  └─ zustand
         ├─ widgets
         │  ├─ components
         │  ├─ layouts
         │  ├─ pages
         │  └─ slots
         └─ contexts
```
