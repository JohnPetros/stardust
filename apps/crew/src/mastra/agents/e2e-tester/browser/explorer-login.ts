import { chmod, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { chromium } from 'playwright-core'

import { env } from '@/env'
import { AppError } from '@/errors/app-error'
import {
  EXPLORER_EMAIL,
  STAGING_WEB_URL,
} from '@/mastra/agents/e2e-tester/constants/staging-target'

const LOGIN_TIMEOUT_MS = 30_000
const MIN_SECRET_LENGTH = 16
const STORAGE_STATE_FILE = 'storage-state.json'

export type LoginField = {
  ownerFrame(): Promise<{ url(): string } | null>
  fill(value: string, options?: { timeout?: number }): Promise<void>
}

export type LoginPage = {
  goto(url: string, options?: { timeout?: number }): Promise<unknown>
  waitForSelector(
    selector: string,
    options?: { timeout?: number },
  ): Promise<LoginField | null>
  click(selector: string, options?: { timeout?: number }): Promise<void>
  waitForURL(url: (url: URL) => boolean, options?: { timeout?: number }): Promise<void>
}

export type LoginContext = {
  newPage(): Promise<LoginPage>
  storageState(options: { path: string }): Promise<unknown>
}

export type LoginBrowser = {
  newContext(): Promise<LoginContext>
  close(): Promise<void>
}

export type ExplorerLoginLauncher = (options: {
  executablePath: string
  headless: true
  chromiumSandbox: true
}) => Promise<LoginBrowser>

type ExplorerLoginDependencies = {
  launcher?: ExplorerLoginLauncher
  readPassword?: () => string | undefined
  resolveExecutablePath?: () => string
}

type ExplorerLoginOptions = {
  directory: string
  signal: AbortSignal
}

export type ExplorerLoginResult = {
  storageStatePath: string
  secretValues: string[]
}

type StorageState = {
  cookies?: Array<{ value?: unknown }>
  origins?: Array<{ localStorage?: Array<{ value?: unknown }> }>
}

export class ExplorerLogin {
  private readonly launcher: ExplorerLoginLauncher
  private readonly readPassword: () => string | undefined
  private readonly resolveExecutablePath: () => string

  constructor(dependencies: ExplorerLoginDependencies = {}) {
    this.launcher =
      dependencies.launcher ??
      ((options) => chromium.launch(options) as Promise<LoginBrowser>)
    this.readPassword = dependencies.readPassword ?? (() => env.USER_EXPLORER_PASSWORD)
    this.resolveExecutablePath =
      dependencies.resolveExecutablePath ?? (() => chromium.executablePath())
  }

  async login({ directory, signal }: ExplorerLoginOptions): Promise<ExplorerLoginResult> {
    const password = this.readPassword()

    if (!password) {
      throw new AppError(
        'A credencial da conta Explorer não está configurada.',
        'Credencial ausente',
        { code: 'explorer_credentials_missing' },
      )
    }

    const storageStatePath = join(directory, STORAGE_STATE_FILE)
    let browser: LoginBrowser | undefined
    const closeOnAbort = () => {
      void browser?.close().catch(() => undefined)
    }
    signal.addEventListener('abort', closeOnAbort, { once: true })

    try {
      signal.throwIfAborted()
      browser = await this.launchBrowser()
      signal.throwIfAborted()

      const context = await browser.newContext()
      const page = await context.newPage()

      await page.goto(`${STAGING_WEB_URL}/auth/sign-in`, { timeout: LOGIN_TIMEOUT_MS })
      await this.fillOnStaging(page, 'input[type="email"]', EXPLORER_EMAIL)
      await this.fillOnStaging(page, 'input[type="password"]', password)
      await page.click('button[type="submit"]', { timeout: LOGIN_TIMEOUT_MS })
      await page.waitForURL(
        (url) => this.isStagingUrl(url) && !url.pathname.startsWith('/auth'),
        { timeout: LOGIN_TIMEOUT_MS },
      )

      await context.storageState({ path: storageStatePath })
      await chmod(storageStatePath, 0o600)

      return {
        storageStatePath,
        secretValues: await this.readSecretValues(storageStatePath),
      }
    } catch (error) {
      if (signal.aborted) throw signal.reason ?? error

      throw this.loginFailed(!browser)
    } finally {
      signal.removeEventListener('abort', closeOnAbort)
      await browser?.close().catch(() => undefined)
    }
  }

  private launchBrowser(): Promise<LoginBrowser> {
    return this.launcher({
      executablePath: this.resolveExecutablePath(),
      headless: true,
      chromiumSandbox: true,
    })
  }

  // A Chromium that never launched is an environment failure, which the workflow tells
  // apart from a refused sign-in.
  private loginFailed(isBrowserUnavailable: boolean): AppError {
    return new AppError(
      'Não foi possível autenticar a conta Explorer no staging.',
      'Login do Explorer falhou',
      {
        code: 'explorer_login_failed',
        ...(isBrowserUnavailable && { isBrowserUnavailable }),
      },
    )
  }

  // The field handle belongs to the checked document, so the fill does not retry on a page
  // loaded after the check. Only a navigation committing during the fill itself remains.
  private async fillOnStaging(
    page: LoginPage,
    selector: string,
    value: string,
  ): Promise<void> {
    const field = await page.waitForSelector(selector, { timeout: LOGIN_TIMEOUT_MS })
    const frame = await field?.ownerFrame()

    if (!field || !frame || !this.isStagingUrl(new URL(frame.url()))) {
      throw new Error('the login field is not on the staging origin')
    }

    await field.fill(value, { timeout: LOGIN_TIMEOUT_MS })
  }

  private isStagingUrl(url: URL): boolean {
    return url.origin === new URL(STAGING_WEB_URL).origin
  }

  private async readSecretValues(storageStatePath: string): Promise<string[]> {
    const state = JSON.parse(await readFile(storageStatePath, 'utf8')) as StorageState
    const values = new Set<string>()

    const collect = (value: unknown) => {
      if (typeof value !== 'string' || value.length < MIN_SECRET_LENGTH) return

      values.add(value)
      this.collectNestedStrings(value, values)
    }

    for (const cookie of state.cookies ?? []) collect(cookie.value)

    for (const origin of state.origins ?? []) {
      for (const entry of origin.localStorage ?? []) collect(entry.value)
    }

    return [...values]
  }

  private collectNestedStrings(raw: string, values: Set<string>): void {
    const parsed = this.tryParseJson(raw)
    if (parsed === undefined) return

    const visit = (node: unknown) => {
      if (typeof node === 'string') {
        if (node.length >= MIN_SECRET_LENGTH) values.add(node)
        return
      }
      if (Array.isArray(node)) return node.forEach(visit)
      if (node && typeof node === 'object') Object.values(node).forEach(visit)
    }

    visit(parsed)
  }

  private tryParseJson(raw: string): unknown {
    const trimmed = raw.trim()
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return undefined

    try {
      return JSON.parse(trimmed)
    } catch {
      return undefined
    }
  }
}
