import type { Writable } from 'node:stream'
import type { Command as CommanderProgram } from 'commander'

import type { BackofficeService as IBackofficeService } from '@stardust/core/backoffice/interfaces'
import { HTTP_HEADERS } from '@stardust/core/global/constants'
import type { Terminal, TerminalEnvironment } from '@stardust/core/global/interfaces'

import { DEFAULT_ENVIRONMENT } from '@/constants'
import { CliError } from '@/errors'
import { AxiosRestClient } from '@/rest/axios'
import { BackofficeService } from '@/rest/services'
import { CopiesStorage, PlansStorage, PrivateRecords, SessionsStorage } from '@/storage'
import { Output } from '@/terminal'
import type { CommandOptions, Prompt, StoredSession } from '@/types'
import { CommanderTerminal } from './CommanderTerminal'

export type CommandGroupDependencies = {
  homeDirectory: string
  prompt: Prompt
  streams: { out: Writable; error: Writable }
  baseUrls: Record<TerminalEnvironment, string>
  timeoutInMilliseconds: number
}

export abstract class CommandGroup {
  protected readonly sessionsStorage: SessionsStorage
  protected readonly plansStorage: PlansStorage
  protected readonly copiesStorage: CopiesStorage

  constructor(protected readonly dependencies: CommandGroupDependencies) {
    this.sessionsStorage = new SessionsStorage(dependencies.homeDirectory)
    this.plansStorage = new PlansStorage(dependencies.homeDirectory)
    this.copiesStorage = new CopiesStorage(dependencies.homeDirectory)
  }

  abstract registerCommands(program: CommanderProgram): void

  protected readOptions(command: CommanderProgram): CommandOptions {
    const { env = DEFAULT_ENVIRONMENT, json = false } =
      command.optsWithGlobals<Partial<CommandOptions>>()

    return { env, json }
  }

  protected createTerminal<Input>(
    options: CommandOptions,
    input: Input,
  ): Terminal<Input> {
    const output = new Output(this.dependencies.streams, options.json)

    return new CommanderTerminal(options.env, input, output, this.dependencies.prompt)
  }

  /**
   * A record of another environment is reported before a session is asked for:
   * otherwise a missing `--env` would ask for a login in the wrong environment.
   */
  protected requireSameEnvironment(
    record: { id: string; environment: TerminalEnvironment; createdAt: string } | null,
    environment: TerminalEnvironment,
    label: 'plano' | 'cópia',
  ): void {
    if (record) PrivateRecords.require(record, environment, label)
  }

  /** For commands that need a session: fails without touching the network. */
  protected async createService(
    environment: TerminalEnvironment,
  ): Promise<IBackofficeService> {
    const session = await this.sessionsStorage.find(environment)
    if (!session || SessionsStorage.isExpired(session)) {
      throw CliError.loginRequired(environment)
    }

    return this.composeService(environment, session)
  }

  /** For `login` and `logout`: takes the saved session, if there is one. */
  protected async createSessionService(
    environment: TerminalEnvironment,
  ): Promise<IBackofficeService> {
    const session = await this.sessionsStorage.find(environment)

    return this.composeService(environment, session)
  }

  private composeService(
    environment: TerminalEnvironment,
    session: StoredSession | null,
  ): IBackofficeService {
    const { baseUrls, timeoutInMilliseconds } = this.dependencies
    const restClient = AxiosRestClient({ timeoutInMilliseconds })
    restClient.setBaseUrl(baseUrls[environment])
    if (session) restClient.setHeader(HTTP_HEADERS.xBackofficeSession, session.code)

    return BackofficeService(restClient)
  }
}
