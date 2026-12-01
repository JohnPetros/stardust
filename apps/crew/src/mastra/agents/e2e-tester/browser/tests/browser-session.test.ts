import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AppError } from '@/errors/app-error'
import { ExplorerLogin } from '@/mastra/agents/e2e-tester/browser/explorer-login'
import {
  type BrowserMcpClient,
  type BrowserMcpClientOptions,
  type BrowserTool,
  BrowserSession,
} from '@/mastra/agents/e2e-tester/browser/browser-session'
import {
  ORIGIN_GUARD_PROBE_URL,
  ORIGIN_GUARD_READY_TITLE,
} from '@/mastra/agents/e2e-tester/browser/origin-guard'
import { BROWSER_TOOLS_ALLOWLIST } from '@/mastra/agents/e2e-tester/constants/browser-tools-allowlist'
import { STAGING_WEB_URL } from '@/mastra/agents/e2e-tester/constants/staging-target'

const FORBIDDEN_TOOLS = [
  'browser_evaluate',
  'browser_run_code_unsafe',
  'browser_file_upload',
  'browser_network_request',
  'browser_start_tracing',
  'browser_stop_tracing',
  'browser_storage_state',
  'browser_cookie_get',
  'browser_route',
  'browser_close',
  'browser_resize',
  'browser_start_video',
]

const TRACE_RESULT = {
  content: [
    {
      type: 'text',
      text: '### Result\n- [Trace](traces/trace.trace)\n- [Network log](traces/trace.network)',
    },
  ],
}

const NAVIGATION_RESULT = {
  content: [{ type: 'text', text: `- Page Title: ${ORIGIN_GUARD_READY_TITLE}` }],
}

function fakeSchema() {
  return {
    '~standard': {
      version: 1,
      vendor: 'json-schema',
      validate: (value: unknown) => ({ value }),
      jsonSchema: {
        input: () => ({
          type: 'object',
          properties: { url: { type: 'string' }, filename: { type: 'string' } },
          required: ['url', 'filename'],
        }),
        output: () => ({ type: 'object' }),
      },
    },
  }
}

function fakeTool(name: string, result: unknown = { content: [] }): BrowserTool {
  return {
    id: `browser_${name}`,
    description: name,
    inputSchema: fakeSchema(),
    execute: vi.fn(async () => result),
  }
}

type ServerDefinition = {
  command: string
  args: string[]
  env: Record<string, string>
  inheritDefaultEnv: boolean
}

class FakeMcp {
  readonly tools: Record<string, BrowserTool> = {}
  readonly disconnect = vi.fn(async () => undefined)
  readonly listToolsets = vi.fn(async () => ({ browser: this.tools }))
  options: BrowserMcpClientOptions | undefined

  get server(): ServerDefinition {
    if (!this.options) throw new Error('client was not created')

    return this.options.servers.browser as unknown as ServerDefinition
  }

  constructor() {
    for (const name of [...BROWSER_TOOLS_ALLOWLIST, ...FORBIDDEN_TOOLS]) {
      this.tools[name] = fakeTool(name)
    }
    this.tools.browser_navigate = fakeTool('browser_navigate', NAVIGATION_RESULT)
    this.tools.browser_start_tracing = fakeTool('browser_start_tracing')
    this.tools.browser_stop_tracing = fakeTool('browser_stop_tracing', TRACE_RESULT)
  }

  readonly createClient = (options: BrowserMcpClientOptions): BrowserMcpClient => {
    this.options = options

    return this
  }
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined
  const promise = new Promise<T>((settle) => {
    resolve = settle
  })

  return { promise, resolve }
}

describe('BrowserSession', () => {
  let root: string
  let caseDirectory: string
  let controller: AbortController

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'browser-session-test-'))
    caseDirectory = join(root, 'case')
    controller = new AbortController()
  })

  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  function start(mcp: FakeMcp, storageStatePath?: string) {
    return BrowserSession.start(
      { caseDirectory, storageStatePath, signal: controller.signal },
      {
        createClient: mcp.createClient,
        resolveCliPath: () => '/app/node_modules/@playwright/mcp/cli.js',
        resolveExecutablePath: () => '/ms-playwright/chromium/chrome',
        env: {
          PATH: '/usr/bin',
          PLAYWRIGHT_BROWSERS_PATH: '/ms-playwright',
          ANTHROPIC_API_KEY: 'must-not-leak',
        },
      },
    )
  }

  it('starts the Playwright MCP server with the contracted arguments and minimal env', async () => {
    const mcp = new FakeMcp()

    await start(mcp)

    const { server } = mcp

    expect(mcp.options?.registerProcessHooks).toBe(false)
    expect(server.command).toBe(process.execPath)
    expect(server.inheritDefaultEnv).toBe(false)
    expect(server.args).toEqual([
      '/app/node_modules/@playwright/mcp/cli.js',
      '--headless',
      '--isolated',
      '--sandbox',
      '--executable-path',
      '/ms-playwright/chromium/chrome',
      '--output-dir',
      join(caseDirectory, 'output'),
      '--caps',
      'devtools',
      '--image-responses',
      'allow',
      '--init-page',
      join(caseDirectory, 'origin-guard.cjs'),
    ])
    expect(server.env).toEqual({
      PATH: '/usr/bin',
      HOME: caseDirectory,
      PLAYWRIGHT_BROWSERS_PATH: '/ms-playwright',
    })
  })

  it('adds the storage state only when the case needs a session', async () => {
    const mcp = new FakeMcp()

    await start(mcp, '/tmp/case/storage-state.json')

    const { args } = mcp.server
    const index = args.indexOf('--storage-state')

    expect(args[index + 1]).toBe('/tmp/case/storage-state.json')
  })

  it('omits PLAYWRIGHT_BROWSERS_PATH from the env when it is not defined', async () => {
    const mcp = new FakeMcp()

    await BrowserSession.start(
      { caseDirectory, signal: controller.signal },
      {
        createClient: mcp.createClient,
        resolveCliPath: () => '/cli.js',
        resolveExecutablePath: () => '/chrome',
        env: { PATH: '/usr/bin' },
      },
    )

    const { env } = mcp.server

    expect(env).toEqual({ PATH: '/usr/bin', HOME: caseDirectory })
  })

  it('writes the origin guard of the staging and probes it before any case step', async () => {
    const mcp = new FakeMcp()

    await start(mcp)

    const source = await readFile(join(caseDirectory, 'origin-guard.cjs'), 'utf8')

    expect(source).toContain(`const ALLOWED_ORIGIN = "${STAGING_WEB_URL}"`)
    expect(
      vi.mocked(mcp.tools.browser_navigate.execute as () => unknown).mock.calls,
    ).toEqual([
      [{ url: ORIGIN_GUARD_PROBE_URL }, {}],
      [{ url: 'about:blank' }, {}],
    ])
  })

  it('fails with browser_unavailable when the origin guard does not answer', async () => {
    const mcp = new FakeMcp()
    mcp.tools.browser_navigate = fakeTool('navigate', {
      content: [{ type: 'text', text: '- Page Title: somewhere else' }],
    })

    const error = await start(mcp).catch((caught) => caught)

    expect(error.details).toEqual({ code: 'browser_unavailable' })
    expect(mcp.disconnect).toHaveBeenCalledTimes(1)
  })

  it('applies an overridden origin to both the guard and the tool wrapper', async () => {
    const mcp = new FakeMcp()
    const session = await BrowserSession.start(
      { caseDirectory, signal: controller.signal },
      {
        createClient: mcp.createClient,
        resolveCliPath: () => '/cli.js',
        resolveExecutablePath: () => '/chrome',
        env: {},
        allowedOrigin: 'http://127.0.0.1:4321',
      },
    )
    const navigate = session.tools().browser_navigate as unknown as BrowserTool

    const allowed = await navigate.execute?.({ url: 'http://127.0.0.1:4321/a' }, {})
    const blocked = (await navigate.execute?.({ url: STAGING_WEB_URL }, {})) as {
      isError: boolean
    }

    expect(await readFile(join(caseDirectory, 'origin-guard.cjs'), 'utf8')).toContain(
      'const ALLOWED_ORIGIN = "http://127.0.0.1:4321"',
    )
    expect(allowed).toEqual(NAVIGATION_RESULT)
    expect(blocked.isError).toBe(true)
  })

  it.each([
    'https://example.com/',
    'file:///etc/passwd',
    'data:text/html,x',
    'about:blank',
  ])('blocks browser_tabs opening %s without calling the browser', async (url) => {
    const mcp = new FakeMcp()
    const session = await start(mcp)
    const tabs = session.tools().browser_tabs as unknown as BrowserTool

    const result = (await tabs.execute?.({ action: 'new', url }, {})) as {
      isError: boolean
    }

    expect(result.isError).toBe(true)
    expect(mcp.tools.browser_tabs.execute).not.toHaveBeenCalled()
  })

  it.each(['browser_navigate', 'browser_tabs'])(
    'forwards to %s the address it checked, not the raw text',
    async (name) => {
      const mcp = new FakeMcp()
      const session = await start(mcp)
      const tool = session.tools()[name] as unknown as BrowserTool

      await tool.execute?.({ url: 'https:/web-staging.stardust-app.com.br/space' }, {})

      expect(mcp.tools[name].execute).toHaveBeenLastCalledWith(
        { url: `${STAGING_WEB_URL}/space` },
        {},
      )
    },
  )

  it.each([
    { action: 'list' },
    { action: 'new', url: '' },
    { action: 'new', url: `${STAGING_WEB_URL}/space` },
  ])('lets browser_tabs run with %o', async (input) => {
    const mcp = new FakeMcp()
    const session = await start(mcp)
    const tabs = session.tools().browser_tabs as unknown as BrowserTool

    await tabs.execute?.(input, {})

    expect(mcp.tools.browser_tabs.execute).toHaveBeenCalledWith(input, {})
  })

  it('exposes exactly the 17 allowlisted tools and none of the forbidden ones', async () => {
    const session = await start(new FakeMcp())
    const names = Object.keys(session.tools())

    expect(names.sort()).toEqual([...BROWSER_TOOLS_ALLOWLIST].sort())
    expect(names).toHaveLength(17)
    for (const forbidden of FORBIDDEN_TOOLS) {
      expect(names).not.toContain(forbidden)
    }
  })

  it('removes the filename parameter from the exposed schema and from the calls', async () => {
    const mcp = new FakeMcp()
    const session = await start(mcp)
    const tool = session.tools().browser_take_screenshot as unknown as BrowserTool
    const schema = (
      tool.inputSchema as {
        '~standard': { jsonSchema: { input: (o: unknown) => Record<string, unknown> } }
      }
    )['~standard'].jsonSchema.input({})

    expect(schema.properties).toEqual({ url: { type: 'string' } })
    expect(schema.required).toEqual(['url'])

    await tool.execute?.({ filename: '/etc/passwd', element: 'button' }, {})

    expect(mcp.tools.browser_take_screenshot.execute).toHaveBeenCalledWith(
      { element: 'button' },
      {},
    )
  })

  it('navigates inside the staging origin', async () => {
    const mcp = new FakeMcp()
    const session = await start(mcp)
    const navigate = session.tools().browser_navigate as unknown as BrowserTool
    const url = `${STAGING_WEB_URL}/space`

    await navigate.execute?.({ url }, {})

    expect(mcp.tools.browser_navigate.execute).toHaveBeenLastCalledWith({ url }, {})
  })

  it.each([
    'https://example.com/',
    'https://web-staging.stardust-app.com.br.evil.com/',
    'http://web-staging.stardust-app.com.br/',
    'https://web-staging.stardust-app.com.br:8443/',
    'file:///etc/passwd',
    'javascript:alert(1)',
    '/relative',
  ])(
    'blocks browser_navigate to %s with a tool error and without navigating',
    async (url) => {
      const mcp = new FakeMcp()
      const session = await start(mcp)
      const navigate = session.tools().browser_navigate as unknown as BrowserTool
      const calls = vi.mocked(mcp.tools.browser_navigate.execute as () => unknown).mock
        .calls.length

      const result = (await navigate.execute?.({ url }, {})) as { isError: boolean }

      expect(result.isError).toBe(true)
      expect(mcp.tools.browser_navigate.execute).toHaveBeenCalledTimes(calls)
    },
  )

  it('records tracing through the raw tools and returns the trace directory', async () => {
    const mcp = new FakeMcp()
    const session = await start(mcp)

    await session.startTracing()
    const directory = await session.stopTracing()

    expect(mcp.tools.browser_start_tracing.execute).toHaveBeenCalledTimes(1)
    expect(mcp.tools.browser_stop_tracing.execute).toHaveBeenCalledTimes(1)
    expect(directory).toBe(join(caseDirectory, 'traces'))
  })

  it('falls back to the output directory when the trace link is not reported', async () => {
    const mcp = new FakeMcp()
    mcp.tools.browser_stop_tracing = fakeTool('stop', {
      content: [{ type: 'text', text: 'ok' }],
    })
    const session = await start(mcp)

    expect(await session.stopTracing()).toBe(join(caseDirectory, 'output', 'traces'))
  })

  it('fails the tracing calls when the browser reports an error', async () => {
    const mcp = new FakeMcp()
    mcp.tools.browser_start_tracing = fakeTool('start', { isError: true, content: [] })
    const session = await start(mcp)

    await expect(session.startTracing()).rejects.toMatchObject({
      details: { code: 'browser_tracing_failed' },
    })
  })

  it('collects only the screenshots saved in the output directory', async () => {
    const session = await start(new FakeMcp())
    const output = join(caseDirectory, 'output')

    await mkdir(join(output, 'traces'), { recursive: true })
    await writeFile(join(output, 'page-2.png'), 'a')
    await writeFile(join(output, 'page-1.jpeg'), 'b')
    await writeFile(join(output, 'snapshot.yml'), 'c')
    await writeFile(join(output, 'traces', 'inner.png'), 'd')

    expect(await session.collectScreenshots()).toEqual([
      join(output, 'page-1.jpeg'),
      join(output, 'page-2.png'),
    ])
  })

  it('closes idempotently: disconnects once and removes the case directory', async () => {
    const mcp = new FakeMcp()
    const session = await start(mcp)
    await writeFile(join(caseDirectory, 'storage-state.json'), '{}')

    await Promise.all([session.close(), session.close()])
    await session.close()

    expect(mcp.disconnect).toHaveBeenCalledTimes(1)
    expect(existsSync(caseDirectory)).toBe(false)
  })

  it('still removes the case directory when disconnecting fails', async () => {
    const mcp = new FakeMcp()
    mcp.disconnect.mockRejectedValueOnce(new Error('boom'))
    const session = await start(mcp)

    await expect(session.close()).resolves.toBeUndefined()

    expect(existsSync(caseDirectory)).toBe(false)
  })

  it('closes the session when the signal aborts', async () => {
    const mcp = new FakeMcp()
    const session = await start(mcp)

    controller.abort(new AppError('cancelled', 'Cancelado', { code: 'cancelled' }))
    await session.close()

    expect(mcp.disconnect).toHaveBeenCalledTimes(1)
    expect(existsSync(caseDirectory)).toBe(false)
  })

  it('fails with browser_unavailable when the MCP server does not start', async () => {
    const mcp = new FakeMcp()
    mcp.listToolsets.mockRejectedValueOnce(new Error('spawn failed'))

    const error = await start(mcp).catch((caught) => caught)

    expect(error).toBeInstanceOf(AppError)
    expect(error.details).toEqual({ code: 'browser_unavailable' })
    expect(mcp.disconnect).toHaveBeenCalledTimes(1)
  })

  it('fails with browser_unavailable when the Chromium does not launch', async () => {
    const mcp = new FakeMcp()
    mcp.tools.browser_navigate = fakeTool('navigate', {
      isError: true,
      content: [{ type: 'text', text: "Executable doesn't exist" }],
    })

    const error = await start(mcp).catch((caught) => caught)

    expect(error.details).toEqual({ code: 'browser_unavailable' })
    expect(mcp.disconnect).toHaveBeenCalledTimes(1)
  })

  it('fails with browser_unavailable when the Chromium executable is missing', async () => {
    const mcp = new FakeMcp()

    const error = await BrowserSession.start(
      { caseDirectory, signal: controller.signal },
      {
        createClient: mcp.createClient,
        resolveCliPath: () => '/cli.js',
        resolveExecutablePath: () => {
          throw new AppError('missing', 'Navegador indisponível', {
            code: 'browser_unavailable',
          })
        },
      },
    ).catch((caught) => caught)

    expect(error.details).toEqual({ code: 'browser_unavailable' })
  })

  it('stops waiting and releases the client when aborted while the tools are listed', async () => {
    const mcp = new FakeMcp()
    const listing = deferred<{ browser: Record<string, BrowserTool> }>()
    mcp.listToolsets.mockReturnValueOnce(listing.promise)
    const reason = new AppError('cancelled', 'Cancelado', { code: 'cancelled' })
    const starting = start(mcp)
    await vi.waitFor(() => expect(mcp.listToolsets).toHaveBeenCalled())

    controller.abort(reason)

    await expect(starting).rejects.toBe(reason)
    expect(mcp.disconnect).toHaveBeenCalled()
    const releases = mcp.disconnect.mock.calls.length

    // The client may start the server again while it retries, so it is released once more.
    listing.resolve({ browser: mcp.tools })

    await vi.waitFor(() =>
      expect(mcp.disconnect.mock.calls.length).toBeGreaterThan(releases),
    )
    expect(mcp.tools.browser_navigate.execute).not.toHaveBeenCalled()
  })

  it('stops waiting and releases the client when aborted during the browser probe', async () => {
    const mcp = new FakeMcp()
    const navigation = deferred<unknown>()
    const navigate = vi.fn(() => navigation.promise)
    mcp.tools.browser_navigate = { id: 'browser_navigate', execute: navigate }
    const reason = new AppError('timeout', 'Tempo esgotado', { code: 'timeout' })
    const starting = start(mcp)
    await vi.waitFor(() => expect(navigate).toHaveBeenCalled())

    controller.abort(reason)

    await expect(starting).rejects.toBe(reason)
    expect(mcp.disconnect).toHaveBeenCalled()

    navigation.resolve(NAVIGATION_RESULT)
    await new Promise((resolve) => setImmediate(resolve))

    expect(navigate).toHaveBeenCalledTimes(1)
  })

  it('does not start when the signal is already aborted', async () => {
    const mcp = new FakeMcp()
    const reason = new AppError('cancelled', 'Cancelado', { code: 'cancelled' })
    controller.abort(reason)

    await expect(start(mcp)).rejects.toBe(reason)
    expect(mcp.listToolsets).not.toHaveBeenCalled()
  })

  it('launches the login Chromium with the sandbox enabled', async () => {
    const launcher = vi.fn(async () => {
      throw new Error('launch failed')
    })
    const login = new ExplorerLogin({
      launcher,
      readPassword: () => 'test-explorer-password',
      resolveExecutablePath: () => '/chrome',
    })

    await expect(
      login.login({ directory: root, signal: controller.signal }),
    ).rejects.toMatchObject({
      details: { code: 'explorer_login_failed', isBrowserUnavailable: true },
    })

    expect(launcher).toHaveBeenCalledWith({
      executablePath: '/chrome',
      headless: true,
      chromiumSandbox: true,
    })
  })

  function fakeLogin(urls: { form: string[]; destination: string }) {
    const events: string[] = []
    const fill = vi.fn(async (_selector: string, _value: string) => undefined)
    let fields = 0
    const page = {
      goto: vi.fn(async () => undefined),
      waitForSelector: vi.fn(async (selector: string) => {
        const url = urls.form[Math.min(fields++, urls.form.length - 1)]
        events.push(`wait ${selector}`)

        return {
          ownerFrame: async () => ({
            url: () => {
              events.push(`check ${selector}`)

              return url
            },
          }),
          fill: async (value: string) => {
            events.push(`fill ${selector}`)
            await fill(selector, value)
          },
        }
      }),
      click: vi.fn(async () => undefined),
      waitForURL: vi.fn(async (matches: (url: URL) => boolean) => {
        if (!matches(new URL(urls.destination))) throw new Error('timeout')
      }),
    }
    const storageState = vi.fn(async ({ path }: { path: string }) => {
      await writeFile(path, JSON.stringify({ cookies: [], origins: [] }))
    })
    const close = vi.fn(async () => undefined)
    const login = new ExplorerLogin({
      launcher: async () => ({
        newContext: async () => ({ newPage: async () => page, storageState }),
        close,
      }),
      readPassword: () => 'test-explorer-password',
      resolveExecutablePath: () => '/chrome',
    })
    const run = () => login.login({ directory: root, signal: controller.signal })

    return { run, events, fill, storageState, close }
  }

  const signIn = `${STAGING_WEB_URL}/auth/sign-in`

  it('fills the login form and saves the session on the staging origin', async () => {
    const login = fakeLogin({ form: [signIn], destination: `${STAGING_WEB_URL}/space` })

    const result = await login.run()

    expect(login.events).toEqual(
      ['input[type="email"]', 'input[type="password"]'].flatMap((selector) => [
        `wait ${selector}`,
        `check ${selector}`,
        `fill ${selector}`,
      ]),
    )
    expect(result.storageStatePath).toBe(join(root, 'storage-state.json'))
  })

  it.each([
    'https://example.com/auth/sign-in',
    'https://web-staging.stardust-app.com.br.evil.com/auth/sign-in',
    'http://web-staging.stardust-app.com.br/auth/sign-in',
  ])('fills nothing when the login page is at %s', async (url) => {
    const login = fakeLogin({ form: [url], destination: `${STAGING_WEB_URL}/space` })

    await expect(login.run()).rejects.toMatchObject({
      details: { code: 'explorer_login_failed' },
    })
    await expect(login.run()).rejects.not.toHaveProperty('details.isBrowserUnavailable')
    expect(login.fill).not.toHaveBeenCalled()
    expect(login.storageState).not.toHaveBeenCalled()
    expect(login.close).toHaveBeenCalledTimes(2)
  })

  it('does not type the password when the page leaves staging after the e-mail', async () => {
    const login = fakeLogin({
      form: [signIn, 'https://example.com/auth/sign-in'],
      destination: `${STAGING_WEB_URL}/space`,
    })

    await expect(login.run()).rejects.toMatchObject({
      details: { code: 'explorer_login_failed' },
    })
    expect(login.fill).toHaveBeenCalledTimes(1)
    expect(login.fill).not.toHaveBeenCalledWith(
      'input[type="password"]',
      expect.anything(),
    )
  })

  it.each(['https://example.com/space', `${STAGING_WEB_URL}/auth/sign-in`])(
    'saves no session when the destination is %s',
    async (destination) => {
      const login = fakeLogin({ form: [signIn], destination })

      await expect(login.run()).rejects.toMatchObject({
        details: { code: 'explorer_login_failed' },
      })
      expect(login.storageState).not.toHaveBeenCalled()
    },
  )
})
