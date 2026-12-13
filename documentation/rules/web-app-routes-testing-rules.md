# Regras de Teste de Rotas da App Web

Esta documentacao define os padroes para testar entradas da aplicacao `apps/web`
baseadas em `Next.js App Router`, com foco em paginas, composicao de borda e
fluxos reais de navegador.

## 1. Visao Geral

Os testes de rotas da app web validam a borda do `Next.js` em dois niveis
complementares:

1. **Teste de pagina/composicao** com `Jest`, para garantir que a pagina em
   `apps/web/src/app/**/page.tsx` resolve dependencias corretamente, reage a
   `params`/`searchParams` e delega para o widget esperado.
2. **Teste de fluxo real no navegador** com `Playwright`, para validar a rota
   publicada ao usuario final, incluindo renderizacao, requests HTTP, eventos
   client-side e estados de UI observaveis.

Diferente dos testes de `widgets`, o foco aqui nao e a View isolada. Diferente
das rotas do `apps/server`, o foco nao e a app Hono nem a persistencia direta
no banco. O objetivo e validar a borda web do monorepo: paginas do App Router,
rotas test-only da propria web e jornadas reais do navegador.

## 2. Escopo Coberto

Esta rule se aplica a:

- paginas em `apps/web/src/app/**/page.tsx`
- slots/defaults do App Router quando tiverem comportamento proprio
- paginas, layouts e endpoints testados no navegador, organizados em
  `apps/web/tests/**`
- rotas test-only ou handlers HTTP locais da app web quando forem suporte de um
  fluxo da propria web

Ela nao substitui:

- `widget-tests-rules.md` para `View`, `Hook` e `index.tsx`
- `handlers-testing-rules.md` para controllers REST da web
- `server-routes-testing-rules.md` para a borda HTTP do `apps/server`

## 3. Localizacao e Nomenclatura

### 3.1 Paginas e entradas do App Router

- **Localizacao:** co-localizada em `tests/` no diretorio da pagina.
- **Exemplo:**
  - pagina: `apps/web/src/app/(home)/profile/[userSlug]/api-keys/page.tsx`
  - teste: `apps/web/src/app/(home)/profile/[userSlug]/api-keys/tests/page.test.tsx`
- **Extensao:** `.test.tsx`

### 3.2 Fluxos reais de navegador

- **Localizacao:** `apps/web/tests/<dominio>/<tipo>/`, onde `<tipo>` e `pages`,
  `layouts` ou `endpoints`.
- **Nome:** `<nome>.<tipo-singular>.test.ts`.
- **Runner:** `@playwright/test`

| Tipo     | Diretorio                    | Sufixo             | O que cobre                                                                                                |
| -------- | ---------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------- |
| Pagina   | `<dominio>/pages/`           | `.page.test.ts`    | A pagina renderizada por uma rota                                                                          |
| Layout   | `<dominio>/layouts/`         | `.layout.test.ts`  | Comportamento do layout compartilhado entre paginas, como o shell da aplicacao e o dialogo de feedback     |
| Endpoint | `<dominio>/endpoints/`       | `.endpoint.test.ts`| Um handler HTTP da web que responde sem renderizar pagina                                                  |

```text
apps/web/tests/
├── auth/
│   └── pages/
│       ├── sign-in.page.test.ts
│       └── sign-up.page.test.ts
└── reporting/
    └── layouts/
        └── feedback-dialog.layout.test.ts
```

Nao repita o tipo no nome: use `sign-in.page.test.ts`, nao
`sign-in-page.page.test.ts`. O dominio espelha o modulo (`auth`, `challenging`,
`profile`, `reporting`, `shop`, `space`).

Os helpers compartilhados continuam em `apps/web/src/app/tests/shared/` (veja a
secao 7) e sao importados pelo alias `@/app/tests/shared/...`. Nao crie arquivos
`*.test.ts` em `apps/web/src/app/tests/`: o Jest e o Playwright ignoram essa pasta.

## 4. Ferramentas e Stack

### 4.1 Testes de pagina/composicao

- Runner: `jest`
- Mocking: `jest.mock(...)`
- DTOs e payloads: `Fakers` do core quando fizer sentido
- Responses HTTP: `RestResponse`

### 4.2 Testes de fluxo real

- Runner: `@playwright/test`
- `test` e `expect` importados de
  `@/app/tests/shared/fixtures/BrowserErrorsFixture` (veja a secao 6.1.2)
- Browser inicial: `chromium`
- Infra test-only:
  - `apps/web/playwright.config.ts`
  - `apps/web/src/app/api/tests/server/**`
  - `ServerMock(page)`
  - `window.__STARDUST_PROFILE_CHANNEL_MOCK__`

## 5. Padrrao para Testes de Pagina

Os testes co-localizados em `page.test.tsx` devem tratar a pagina como uma
funcao async de composicao do App Router.

### 5.1 O que validar

1. Resolucao de dependencias de borda, como `NextServerRestClient`.
2. Instanciacao dos `services` corretos com o `restClient` resolvido.
3. Reacao a `params: Promise<...>` e `searchParams` quando existirem.
4. Caminhos de sucesso, `notFound()` e redirecionamentos observaveis.
5. Delegacao para o widget/pagina final, sem testar a implementacao interna do
   widget.

### 5.2 Padrrao observado

```tsx
import Page from '../page'

jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('Not found')
  }),
}))

jest.mock('@/rest/next/NextServerRestClient', () => ({
  NextServerRestClient: jest.fn(),
}))

describe('API Keys Page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should render the page for the authenticated engineer owner', async () => {
    const result = await Page({ params: Promise.resolve({ userSlug: 'john-doe' }) })

    expect(typeof result.type).toBe('function')
  })
})
```

### 5.3 Regras especificas

- Mantenha `params` no mesmo shape usado pelo App Router atual: `Promise.resolve(...)`.
- Mocke apenas a borda web imediata da pagina: `next/navigation`,
  `NextServerRestClient` e factories de `services` consumidos pela pagina.
- Nao reescreva a logica do widget em assertions de pagina; apenas confirme que
  a pagina chegou ao ponto correto de composicao.
- Para `notFound()`, use o padrao existente de mockar `next/navigation` e fazer
  o teste falhar por excecao controlada.

## 6. Padrrao para Testes de Fluxo Real com Playwright

Use Playwright quando a cobertura depender da rota publicada, do navegador real
e da interacao entre SSR, hidracao, requests client-side e eventos assincronos.

### 6.1 O que validar

1. Renderizacao inicial da rota real.
2. Requests HTTP disparadas pela pagina.
3. Estados de UI progressivos e mensagens visiveis.
4. Efeitos client-side baseados em eventos ou bridges test-only.
5. Contratos publicos observaveis, como links, loading e mensagens de sucesso.

### 6.1.1 Navegacao obrigatoria

Toda suite de fluxo real de navegador deve conter pelo menos um teste de
navegacao observavel. O teste nao pode validar a tela apenas por meio de
`page.goto()` direto na rota sob teste.

Para rotas protegidas, a cobertura minima obrigatoria e:

1. preparar uma sessao autenticada com `ServerMock(page)`;
2. abrir uma rota protegida de origem, como `/space`;
3. acionar um link ou controle visivel da aplicacao para chegar à rota sob
   teste;
4. confirmar a URL final com `expect(page).toHaveURL(...)` e validar o
   conteúdo principal da rota;
5. abrir a rota sob teste sem sessao e confirmar o redirecionamento para login,
   incluindo a rota de retorno quando esse contrato existir.

Quando a rota for publica, o teste deve cobrir a navegacao de entrada ou de
saida mais relevante do fluxo, como um link para a rota, retorno após uma
acao concluida ou redirecionamento de erro.

Use `page.waitForURL(...)` ou `expect(page).toHaveURL(...)` para sincronizar a
navegacao. Nao considere a existencia estatica de um link suficiente: o teste
deve clicar no controle e observar a mudanca de rota. Requests disparadas
durante a transicao devem ser aguardadas com `page.waitForRequest(...)` ou
`page.waitForResponse(...)` quando fizerem parte do contrato validado.

Testes co-localizados de composicao de `page.tsx` com Jest nao precisam abrir
um navegador nem duplicar este fluxo; a exigencia se aplica às suites em
`apps/web/tests/**`.

### 6.1.2 Erros do navegador

Toda suite importa `test` e `expect` de
`@/app/tests/shared/fixtures/BrowserErrorsFixture`, nunca direto de
`@playwright/test` (tipos continuam vindo de `@playwright/test`). O fixture
reprova o cenario quando ha um erro nao capturado (`pageerror`) ou um
`console.error` da aplicacao ou do React, inclusive os avisos do React em
`next dev`. As mensagens de rede do proprio navegador (`Failed to load resource`
e bloqueio de CORS) ficam de fora: o resultado de uma requisicao e validado pelas
assercoes do cenario.

- Um cenario que provoca erros de proposito os declara com
  `browserErrors.allow(...)`, com o padrao mais especifico possivel.
- Ruido do ambiente de teste que vale para toda suite fica na lista do fixture,
  com o motivo. Nao use essa lista para esconder um defeito da aplicacao.
- O fixture so ve o navegador: erros apenas do servidor e paginas que nenhuma
  jornada abre ficam fora.

### 6.2 Infra padrao

- A suite deve subir a app web local via `webServer` do Playwright.
- Requests da pagina devem apontar para `/api/tests/server` durante a suite.
- Cada teste deve configurar seu proprio cenario via `ServerMock(page)`.
- `ServerMock(page)` deve ser tratado como a factory function canonica para o mock server dos testes de integracao da web.
- Nao duplique helpers locais como `createServerMock(...)` nas suites; extraia ou reutilize a implementacao compartilhada em `apps/web/src/app/tests/shared/mocks/ServerMock.ts`.
- Eventos realtime fake devem ser disparados por
  `window.__STARDUST_PROFILE_CHANNEL_MOCK__`.

### 6.3 Regras de escrita

- Agrupe a suite por rota com `test.describe('/rota', ...)`.
- Prefira helpers locais da propria suite para manter o cenario legivel, como:
  - `goto<Route>Page(...)`
  - `fillValid<Form>(...)`
  - `emit<Event>(...)`
- Use `page.waitForRequest(...)` e `page.waitForResponse(...)` quando o teste
  depender explicitamente do ciclo da request.
- Use `getByTestId`, `getByRole` e `expect(locator)` com auto-waiting.
- Evite `waitForTimeout` como mecanismo principal de sincronizacao.
- Antes de trocar o `ServerMock` no meio do cenario para simular o efeito de uma
  acao, espere as cargas da propria pagina terminarem. Um elemento visivel nao
  garante isso: uma recarga ainda pendente pode ler o estado novo e mudar a tela
  antes da acao.
- Nesse caso, valide tambem a request da acao. O estado trocado, sozinho, pode
  satisfazer as assercoes seguintes mesmo que a acao nao tenha acontecido.

### 6.4 Exemplo observado

```ts
test.describe('/auth/sign-up', () => {
  test('waits for realtime user creation before showing success', async ({ page }) => {
    await gotoSignUpPage(page)

    const signUpResponsePromise = page.waitForResponse((response) => {
      return (
        response.request().method() === 'POST' &&
        response.url().endsWith('/api/tests/server/auth/sign-up')
      )
    })

    await page.getByTestId('submit-button').click()
    await signUpResponsePromise

    await emitUserCreated(page, payload)

    await expect(page.getByTestId('sign-up-success-message')).toBeVisible()
  })
})
```

## 7. Regras para Infra Test-Only da Web

- O codigo de suporte fica em `apps/web/src/app/tests/shared/`, e nao junto dos
  testes em `apps/web/tests/`, porque o codigo de producao o importa
  (`ClientProvidersView` e as rotas `app/api/tests/server`).
- Mocks stateful compartilhados devem ficar em `apps/web/src/app/tests/shared/mocks/`.
- Fixtures do Playwright compartilhados entre suites ficam em
  `apps/web/src/app/tests/shared/fixtures/` e nao recebem testes dedicados.
- Factories de suporte compartilhadas entre suites de Playwright devem ficar em `apps/web/src/app/tests/shared/mocks/` quando controlarem estado ou contratos HTTP test-only.
- Utils browser-safe e bridges globais devem ficar em
  `apps/web/src/app/tests/shared/utils/`.
- Tipos globais e tipos compartilhados de suporte devem ficar em
  `apps/web/src/app/tests/shared/types/`.
- Rotas test-only da web devem ser protegidas por `MODE=testing`.
- Quando a app tiver middleware global, a infraestrutura test-only deve escapar
  explicitamente dos fluxos de autenticacao que causariam recursao.

## 8. O Que Evitar

- Nao testar pagina do App Router renderizando internamente o widget inteiro com
  `render(...)` se o objetivo e validar composicao de borda.
- Nao usar Playwright para substituir testes de widget ja cobertos em Jest.
- Nao depender de websocket real, Supabase realtime real ou backend real quando
  a suite tiver boundary test-only definido.
- Nao acoplar o teste a detalhes cosmeticos do layout com seletores CSS
  estruturais.
- Nao compartilhar estado de rotas fake entre cenarios.
- Nao criar versoes paralelas de `ServerMock(page)` dentro de arquivos de teste; evolua a factory compartilhada para manter compatibilidade com todas as suites de integracao.

## 9. Checklist

1. O teste cobre uma entrada real da app web, e nao apenas um widget isolado.
2. A localizacao do arquivo segue `tests/page.test.tsx` (Jest) ou `apps/web/tests/<dominio>/<tipo>/` (Playwright).
3. Se for pagina App Router, `params`/`searchParams` foram simulados no shape real.
4. Se for Playwright, o cenario configurou explicitamente `ServerMock(page)`.
5. Se o teste precisou de mock server, reutilizou a factory compartilhada em vez de duplicar implementacao local.
   Se for Playwright, `test` veio do `BrowserErrorsFixture`.
6. O teste validou comportamento observavel da rota: renderizacao,
   redirecionamento, request, mensagem, link ou loading.
7. A suite possui pelo menos um teste que navega de uma rota/estado de origem
   para a rota sob teste por meio de um controle visivel.
8. Para rotas protegidas, a suite cobre tanto a navegacao autenticada quanto o
   redirecionamento de acesso sem sessao.
9. O teste nao duplicou responsabilidade que ja pertence a `widget` ou
   `controller` unitariamente testado em outra camada.

## Tooling

- Workspace web: `pnpm --filter @stardust/web run test:unit`
- Paginas, slots e rotas em Jest (projeto `app`): `pnpm --filter @stardust/web run test:app`
- Suite Playwright web: `pnpm --filter @stardust/web run test:integration`
- Qualidade local: `pnpm --filter @stardust/web run check:types` e
  `pnpm --filter @stardust/web run check:code`
- Referencia geral: `documentation/tooling.md`
