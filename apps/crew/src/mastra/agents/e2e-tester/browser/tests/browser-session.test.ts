import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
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
    this.tools.browser_start_tracing = fakeTool('browser_start_tracing')
    this.tools.browser_stop_tracing = fakeTool('browser_stop_tracing', TRACE_RESULT)
  }

  readonly createClient = (options: BrowserMcpClientOptions): BrowserMcpClient => {
    this.options = options

    return this
  }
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
    ).rejects.toMatchObject({ details: { code: 'explorer_login_failed' } })

    expect(launcher).toHaveBeenCalledWith({
      executablePath: '/chrome',
      headless: true,
      chromiumSandbox: true,
    })
  })
})
