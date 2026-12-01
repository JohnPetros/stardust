import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

import type { ToolsInput } from '@mastra/core/agent'
import { MCPClient } from '@mastra/mcp'
import '@playwright/mcp'
import { chromium } from 'playwright-core'

import { AppError } from '@/errors/app-error'
import {
  buildOriginGuardSource,
  ORIGIN_GUARD_PROBE_URL,
  ORIGIN_GUARD_READY_TITLE,
} from '@/mastra/agents/e2e-tester/browser/origin-guard'
import { BROWSER_TOOLS_ALLOWLIST } from '@/mastra/agents/e2e-tester/constants/browser-tools-allowlist'
import { STAGING_WEB_URL } from '@/mastra/agents/e2e-tester/constants/staging-target'

const SERVER_NAME = 'browser'
const SCREENSHOT_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg'])
const TRACE_LINK_PATTERN = /\[Trace[^\]]*\]\(([^)]+\.trace)\)/
const START_TRACING_TOOL = 'browser_start_tracing'
const STOP_TRACING_TOOL = 'browser_stop_tracing'
const BROWSER_UNAVAILABLE_MESSAGE = 'Não foi possível iniciar o navegador de teste.'
const ORIGIN_GUARD_FILE = 'origin-guard.cjs'

type JsonSchema = Record<string, unknown>

type StandardJsonSchema = {
  '~standard': {
    jsonSchema?: {
      input: (options: unknown) => JsonSchema
      output: (options: unknown) => JsonSchema
    }
  } & Record<string, unknown>
}

export type BrowserTool = {
  id: string
  description?: string
  inputSchema?: unknown
  execute?: (input: Record<string, unknown>, context?: unknown) => Promise<unknown>
}

export type BrowserMcpClient = {
  listToolsets(): Promise<Record<string, Record<string, BrowserTool>>>
  disconnect(): Promise<void>
}

export type BrowserMcpClientOptions = ConstructorParameters<typeof MCPClient>[0]

export type BrowserSessionDependencies = {
  createClient?: (options: BrowserMcpClientOptions) => BrowserMcpClient
  resolveExecutablePath?: () => string
  resolveCliPath?: () => string
  env?: Record<string, string | undefined>
  /** Overridden only by tests: production keeps the staging default. */
  allowedOrigin?: string
}

export type BrowserSessionStartOptions = {
  caseDirectory: string
  storageStatePath?: string
  signal: AbortSignal
}

type BrowserSessionParams = {
  client: BrowserMcpClient
  rawTools: Record<string, BrowserTool>
  caseDirectory: string
  outputDirectory: string
  signal: AbortSignal
  allowedOrigin: string
}

type ToolResult = {
  isError?: boolean
  content?: Array<{ type?: string; text?: string }>
}

export class BrowserSession {
  private readonly client: BrowserMcpClient
  private readonly rawTools: Record<string, BrowserTool>
  private readonly caseDirectory: string
  private readonly outputDirectory: string
  private readonly signal: AbortSignal
  private readonly allowedOrigin: string
  private readonly exposedTools: ToolsInput
  private readonly onAbort = () => {
    void this.close()
  }
  private closing: Promise<void> | null = null

  private constructor(params: BrowserSessionParams) {
    this.client = params.client
    this.rawTools = params.rawTools
    this.caseDirectory = params.caseDirectory
    this.outputDirectory = params.outputDirectory
    this.signal = params.signal
    this.allowedOrigin = params.allowedOrigin
    this.exposedTools = this.buildExposedTools()
    this.signal.addEventListener('abort', this.onAbort, { once: true })
  }

  static async start(
    options: BrowserSessionStartOptions,
    dependencies: BrowserSessionDependencies = {},
  ): Promise<BrowserSession> {
    const {
      createClient = BrowserSession.createDefaultClient,
      resolveExecutablePath = BrowserSession.resolveDefaultExecutablePath,
      resolveCliPath = BrowserSession.resolveDefaultCliPath,
      env = process.env,
      allowedOrigin = STAGING_WEB_URL,
    } = dependencies
    const { caseDirectory, storageStatePath, signal } = options
    const outputDirectory = join(caseDirectory, 'output')
    let client: BrowserMcpClient | undefined

    try {
      signal.throwIfAborted()
      await mkdir(outputDirectory, { recursive: true, mode: 0o700 })
      const originGuardPath = join(caseDirectory, ORIGIN_GUARD_FILE)
      await writeFile(originGuardPath, buildOriginGuardSource(allowedOrigin), {
        mode: 0o600,
      })

      const args = [
        resolveCliPath(),
        '--headless',
        '--isolated',
        '--sandbox',
        '--executable-path',
        resolveExecutablePath(),
        '--output-dir',
        outputDirectory,
        '--caps',
        'devtools',
        '--image-responses',
        'allow',
        '--init-page',
        originGuardPath,
      ]
      if (storageStatePath) args.push('--storage-state', storageStatePath)

      client = createClient({
        id: `e2e-tester-browser-${randomUUID()}`,
        registerProcessHooks: false,
        servers: {
          [SERVER_NAME]: {
            command: process.execPath,
            args,
            env: BrowserSession.buildEnv(caseDirectory, env),
            inheritDefaultEnv: false,
            stderr: 'ignore',
            cwd: caseDirectory,
          },
        },
      })

      const rawTools = await BrowserSession.openBrowser(client, signal)
      // The signal may abort between the end of the startup and this line.
      signal.throwIfAborted()

      return new BrowserSession({
        client,
        rawTools,
        caseDirectory,
        outputDirectory,
        signal,
        allowedOrigin,
      })
    } catch (error) {
      await client?.disconnect().catch(() => undefined)

      if (signal.aborted) throw error
      if (error instanceof AppError && error.details?.code === 'browser_unavailable') {
        throw error
      }

      throw BrowserSession.unavailable()
    }
  }

  tools(): ToolsInput {
    return this.exposedTools
  }

  async startTracing(): Promise<void> {
    const result = await this.callRawTool(START_TRACING_TOOL)

    if (result.isError) {
      throw new AppError('Não foi possível iniciar o trace do navegador.', 'Trace', {
        code: 'browser_tracing_failed',
      })
    }
  }

  async stopTracing(): Promise<string> {
    const result = await this.callRawTool(STOP_TRACING_TOOL)

    if (result.isError) {
      throw new AppError('Não foi possível finalizar o trace do navegador.', 'Trace', {
        code: 'browser_tracing_failed',
      })
    }

    const text = BrowserSession.readText(result)
    const link = TRACE_LINK_PATTERN.exec(text)?.[1]

    return link
      ? dirname(resolve(this.caseDirectory, link))
      : join(this.outputDirectory, 'traces')
  }

  async collectScreenshots(): Promise<string[]> {
    const entries = await readdir(this.outputDirectory, { withFileTypes: true }).catch(
      () => [],
    )

    return entries
      .filter((entry) => entry.isFile())
      .filter((entry) =>
        SCREENSHOT_EXTENSIONS.has(BrowserSession.extensionOf(entry.name)),
      )
      .map((entry) => join(this.outputDirectory, entry.name))
      .sort()
  }

  close(): Promise<void> {
    if (!this.closing) {
      this.closing = this.shutdown()
    }

    return this.closing
  }

  private async shutdown(): Promise<void> {
    this.signal.removeEventListener('abort', this.onAbort)

    try {
      await this.client.disconnect()
    } catch {
      // The child process is released with the client; the directory is removed below.
    } finally {
      await rm(this.caseDirectory, { recursive: true, force: true })
    }
  }

  private buildExposedTools(): ToolsInput {
    const exposed: Record<string, unknown> = {}

    for (const name of BROWSER_TOOLS_ALLOWLIST) {
      const tool = this.rawTools[name]
      if (!tool) continue

      exposed[name] = this.wrapTool(name, tool)
    }

    return exposed as ToolsInput
  }

  private wrapTool(name: string, tool: BrowserTool): BrowserTool {
    const wrapped = Object.assign(
      Object.create(Object.getPrototypeOf(tool)),
      tool,
    ) as BrowserTool

    wrapped.inputSchema = BrowserSession.withoutFilename(tool.inputSchema)
    wrapped.execute = async (input, context) => {
      const { filename: _filename, ...safeInput } = input ?? {}

      const opensUrl =
        name === 'browser_navigate' ||
        (safeInput.url !== undefined && safeInput.url !== null && safeInput.url !== '')

      if (opensUrl && !this.isAllowedUrl(safeInput.url)) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text: `Navigation blocked: only ${this.allowedOrigin} is allowed.`,
            },
          ],
        }
      }

      if (!tool.execute) throw new Error(`Browser tool ${name} is not executable.`)

      // Forward the address that was checked, not the raw text the model wrote.
      const checkedInput = opensUrl
        ? { ...safeInput, url: new URL(safeInput.url as string).href }
        : safeInput

      return tool.execute(checkedInput, context)
    }

    return wrapped
  }

  private async callRawTool(name: string): Promise<ToolResult> {
    const tool = this.rawTools[name]

    if (!tool?.execute) {
      throw new AppError(`A ferramenta ${name} não está disponível.`, 'Trace', {
        code: 'browser_tracing_failed',
      })
    }

    return (await tool.execute({}, {})) as ToolResult
  }

  // The MCP client cannot be interrupted, so an abort ends the wait and disconnects it. The
  // client retries tool discovery and may start the server again while it disconnects, so it
  // is disconnected once more after the abandoned startup settles.
  private static openBrowser(
    client: BrowserMcpClient,
    signal: AbortSignal,
  ): Promise<Record<string, BrowserTool>> {
    signal.throwIfAborted()
    const startup = BrowserSession.listAndProbe(client, signal)

    return new Promise((resolve, reject) => {
      const release = () => client.disconnect().catch(() => undefined)
      const onAbort = () => {
        void Promise.allSettled([startup, release()]).then(release)
        reject(signal.reason)
      }

      signal.addEventListener('abort', onAbort, { once: true })
      void startup
        .then(resolve, reject)
        .finally(() => signal.removeEventListener('abort', onAbort))
    })
  }

  private static async listAndProbe(
    client: BrowserMcpClient,
    signal: AbortSignal,
  ): Promise<Record<string, BrowserTool>> {
    const toolsets = await client.listToolsets()
    const rawTools = toolsets[SERVER_NAME]

    if (!rawTools?.browser_navigate) {
      throw new Error('browser tools are missing')
    }

    await BrowserSession.probeBrowser(rawTools, signal)

    return rawTools
  }

  // Proves that the browser started and that the origin guard answers, before any case step.
  private static async probeBrowser(
    rawTools: Record<string, BrowserTool>,
    signal: AbortSignal,
  ): Promise<void> {
    const open = async (url: string): Promise<ToolResult> => {
      signal.throwIfAborted()
      const result = (await rawTools.browser_navigate.execute?.({ url }, {})) as
        | ToolResult
        | undefined

      if (!result || result.isError) throw new Error('browser did not start')

      return result
    }

    const guard = await open(ORIGIN_GUARD_PROBE_URL)

    if (!BrowserSession.readText(guard).includes(ORIGIN_GUARD_READY_TITLE)) {
      throw new Error('origin guard did not answer')
    }

    await open('about:blank')
  }

  private static withoutFilename(schema: unknown): unknown {
    const standard = (schema as StandardJsonSchema | undefined)?.['~standard']
    const jsonSchema = standard?.jsonSchema

    if (!standard || !jsonSchema) return schema

    const strip = (json: JsonSchema): JsonSchema => {
      const { filename: _filename, ...properties } = (json.properties ?? {}) as JsonSchema
      const required = Array.isArray(json.required)
        ? json.required.filter((field) => field !== 'filename')
        : undefined

      return {
        ...json,
        properties,
        ...(required ? { required } : {}),
      }
    }

    return {
      '~standard': {
        ...standard,
        jsonSchema: {
          input: (options: unknown) => strip(jsonSchema.input(options)),
          output: (options: unknown) => jsonSchema.output(options),
        },
      },
    }
  }

  private isAllowedUrl(url: unknown): boolean {
    if (typeof url !== 'string') return false

    try {
      return new URL(url).origin === new URL(this.allowedOrigin).origin
    } catch {
      return false
    }
  }

  private static buildEnv(
    caseDirectory: string,
    source: Record<string, string | undefined>,
  ): Record<string, string> {
    const env: Record<string, string> = { HOME: caseDirectory }

    if (source.PATH) env.PATH = source.PATH
    if (source.PLAYWRIGHT_BROWSERS_PATH) {
      env.PLAYWRIGHT_BROWSERS_PATH = source.PLAYWRIGHT_BROWSERS_PATH
    }

    return env
  }

  private static readText(result: ToolResult): string {
    return (result.content ?? [])
      .map((part) => (part.type === 'text' && part.text ? part.text : ''))
      .join('\n')
  }

  private static extensionOf(fileName: string): string {
    const index = fileName.lastIndexOf('.')

    return index === -1 ? '' : fileName.slice(index).toLowerCase()
  }

  private static unavailable(): AppError {
    return new AppError(BROWSER_UNAVAILABLE_MESSAGE, 'Navegador indisponível', {
      code: 'browser_unavailable',
    })
  }

  private static createDefaultClient(options: BrowserMcpClientOptions): BrowserMcpClient {
    return new MCPClient(options) as unknown as BrowserMcpClient
  }

  private static resolveDefaultExecutablePath(): string {
    const executablePath = chromium.executablePath()

    if (!existsSync(executablePath)) throw BrowserSession.unavailable()

    return executablePath
  }

  private static resolveDefaultCliPath(): string {
    const require = createRequire(import.meta.url)

    // The side-effect import above makes `mastra build` install @playwright/mcp in
    // .mastra/output/node_modules; its cli.js is not an exported subpath, so it is located
    // through package.json.
    return join(dirname(require.resolve('@playwright/mcp/package.json')), 'cli.js')
  }
}
