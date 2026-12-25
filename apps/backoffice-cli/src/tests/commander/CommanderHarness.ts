import { mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { Writable } from 'node:stream'

import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

import { CommanderApp } from '@/cli/commander'
import type { Prompt } from '@/types'
import { ADMIN, BackofficeServerMock } from './BackofficeServerMock'

export class FakePrompt implements Prompt {
  isInteractive = true
  answers: (string | null)[] = []
  questions: string[] = []

  async ask(question: string): Promise<string | null> {
    this.questions.push(question)

    return this.answers.shift() ?? null
  }

  async askSecret(question: string): Promise<string | null> {
    return await this.ask(question)
  }
}

export type Run = {
  exitCode: number
  out: string
  error: string
}

function collect(chunks: string[]): Writable {
  return new Writable({
    write(chunk, _, callback) {
      chunks.push(String(chunk))
      callback()
    },
  })
}

type Servers = Record<TerminalEnvironment, BackofficeServerMock>

/** Runs the whole program against fake Servers and a temporary home folder. */
export class CommanderHarness {
  readonly prompt = new FakePrompt()
  /** Everything that any run has written. */
  transcript = ''
  timeoutInMilliseconds = 5_000

  private constructor(
    readonly homeDirectory: string,
    readonly servers: Servers,
  ) {}

  static async create(): Promise<CommanderHarness> {
    const homeDirectory = await mkdtemp(join(tmpdir(), 'stardust-cli-test-'))
    const servers = {
      staging: await BackofficeServerMock.start('staging'),
      production: await BackofficeServerMock.start('production'),
      local: await BackofficeServerMock.start('local'),
    }
    servers.production.isPasswordRequired = true

    return new CommanderHarness(homeDirectory, servers)
  }

  get requestsCount(): number {
    return Object.values(this.servers).reduce(
      (count, { requests }) => count + requests.length,
      0,
    )
  }

  async run(args: string[], answers: (string | null)[] = []): Promise<Run> {
    const out: string[] = []
    const error: string[] = []
    this.prompt.answers = [...answers]
    const app = new CommanderApp({
      homeDirectory: this.homeDirectory,
      prompt: this.prompt,
      streams: { out: collect(out), error: collect(error) },
      baseUrls: {
        staging: this.servers.staging.url,
        production: this.servers.production.url,
        local: this.servers.local.url,
      },
      timeoutInMilliseconds: this.timeoutInMilliseconds,
    })
    const exitCode = await app.run(args)
    const result = { exitCode, out: out.join(''), error: error.join('') }
    this.transcript += `${result.out}${result.error}`

    return result
  }

  async login(environment: TerminalEnvironment = 'staging'): Promise<Run> {
    return await this.run(['login', '--env', environment], [ADMIN.email, ADMIN.password])
  }

  /** Prepares a rename and returns the ID of the saved plan. */
  async prepareRename(
    name: string,
    environment: TerminalEnvironment = 'staging',
  ): Promise<string> {
    const { star } = this.servers[environment]
    const { out } = await this.run([
      'stars',
      'rename',
      star.id,
      name,
      '--env',
      environment,
      '--json',
    ])

    return JSON.parse(out).plan.id
  }

  path(...segments: string[]): string {
    return join(this.homeDirectory, ...segments)
  }

  dataPath(
    environment: TerminalEnvironment,
    folder: 'plans' | 'copies',
    id = '',
  ): string {
    const fileName = id ? `${id}.json` : ''

    return this.path('.local/share/stardust', environment, folder, fileName)
  }

  async readJson(path: string) {
    return JSON.parse(await readFile(path, 'utf8'))
  }

  /** Every file and folder of the home folder, with its permissions. */
  async readHome(directory = this.homeDirectory) {
    const entries: {
      path: string
      mode: number
      isDirectory: boolean
      content: string
    }[] = []
    for (const name of await readdir(directory)) {
      const path = join(directory, name)
      const stats = await stat(path)
      const isDirectory = stats.isDirectory()
      entries.push({
        path: relative(this.homeDirectory, path),
        mode: stats.mode & 0o777,
        isDirectory,
        content: isDirectory ? '' : await readFile(path, 'utf8'),
      })
      if (isDirectory) entries.push(...(await this.readHome(path)))
    }

    return entries
  }

  async destroy(): Promise<void> {
    await Promise.all(Object.values(this.servers).map((server) => server.close()))
    await rm(this.homeDirectory, { recursive: true, force: true })
  }
}
