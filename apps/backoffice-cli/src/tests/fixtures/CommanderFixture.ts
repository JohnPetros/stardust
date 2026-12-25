import { PassThrough } from 'node:stream'

import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

import { CommanderApp } from '@/cli/commander'
import type { HomeDirectoryFixture } from './HomeDirectoryFixture'
import type { PromptFixture } from './PromptFixture'
import { SeedAccountsFixture } from './SeedAccountsFixture'
import type { ServerFixture } from './ServerFixture'

type Servers = { staging: ServerFixture; production?: ServerFixture }

export type Star = { id: string; name: string; slug: string }

/** Types a command line in the tool, as the administrator would. */
export class CommanderFixture {
  constructor(
    private readonly servers: Servers,
    private readonly homeDirectory: HomeDirectoryFixture,
    private readonly prompt: PromptFixture,
  ) {}

  async run(...args: string[]) {
    let out = ''
    let error = ''
    const streams = { out: new PassThrough(), error: new PassThrough() }
    streams.out.on('data', (chunk) => {
      out += chunk
    })
    streams.error.on('data', (chunk) => {
      error += chunk
    })
    const { staging, production = staging } = this.servers
    const app = new CommanderApp({
      homeDirectory: this.homeDirectory.path,
      prompt: this.prompt,
      streams,
      baseUrls: {
        staging: staging.baseUrl,
        production: production.baseUrl,
        local: staging.baseUrl,
      },
      timeoutInMilliseconds: 20_000,
    })
    const exitCode = await app.run(args)

    return { exitCode, out, error }
  }

  /** The failure that `--json` writes after any notice. */
  readFailure(error: string): { code: string; message: string } {
    return JSON.parse(error.slice(error.indexOf('{'))).error
  }

  async login(environment: TerminalEnvironment = 'staging'): Promise<void> {
    this.prompt.answerAsAdmin()
    const { exitCode, error } = await this.run('login', '--env', environment)
    if (exitCode !== 0) throw new Error(`Login failed: ${error}`)
  }

  async listStars(environment: TerminalEnvironment = 'staging'): Promise<Star[]> {
    const { out } = await this.run('stars', 'list', '--env', environment, '--json')

    return JSON.parse(out).galaxies.flatMap((galaxy: { planets: { stars: Star[] }[] }) =>
      galaxy.planets.flatMap((planet) => planet.stars),
    )
  }

  async findStar(starId: string): Promise<Star | undefined> {
    const stars = await this.listStars()

    return stars.find((star) => star.id === starId)
  }

  async prepareRename(
    starId: string,
    name: string,
    environment: TerminalEnvironment = 'staging',
  ): Promise<string> {
    const { out, error } = await this.run(
      ...['stars', 'rename', starId, name, '--env', environment, '--json'],
    )
    if (!out) throw new Error(`The rename was not prepared: ${error}`)

    return JSON.parse(out).plan.id
  }

  /** Puts a renamed star back, so that the seed data is left as it was. */
  async undo(planId: string, environment: TerminalEnvironment = 'staging') {
    const flags = ['--env', environment, '--json']
    const { out, error } = await this.run('copies', 'restore', planId, ...flags)
    if (!out) throw new Error(`The copy was not restored: ${error}`)

    if (environment === 'production') {
      this.prompt.answer(SeedAccountsFixture.admin().password)
    }
    const applied = await this.run('plans', 'apply', JSON.parse(out).plan.id, ...flags)
    if (applied.exitCode !== 0) throw new Error(`Not restored: ${applied.error}`)
  }

  /** A name that no earlier run has used, so that its link is free. */
  createStarName(): string {
    return `Estrela ${Date.now().toString(36)} ${Math.floor(Math.random() * 1e6)}`
  }
}
