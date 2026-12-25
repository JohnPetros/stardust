import {
  Command as CommanderProgram,
  CommanderError,
  InvalidArgumentError,
  Option,
} from 'commander'

import { AppError } from '@stardust/core/global/errors'
import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

import { DEFAULT_ENVIRONMENT, ENVIRONMENTS, EXIT_CODES } from '@/constants'
import { CliError } from '@/errors'
import { Output } from '@/terminal'
import type { CommandOptions } from '@/types'
import { version } from '../../../package.json'
import type { CommandGroupDependencies } from './CommandGroup'
import {
  CopiesCommandGroup,
  PlansCommandGroup,
  SessionCommandGroup,
  StarsCommandGroup,
} from './command-groups'

const HELP_TITLES: Record<string, string> = {
  'Usage:': 'Uso:',
  'Arguments:': 'Argumentos:',
  'Options:': 'Opções:',
  'Global Options:': 'Opções globais:',
  'Commands:': 'Comandos:',
}

// The library messages quote what was typed, so they are not shown.
const USAGE_MESSAGES: Record<string, string> = {
  'commander.unknownCommand': 'Comando desconhecido.',
  'commander.unknownOption': 'Opção desconhecida.',
  'commander.missingArgument': 'Falta um argumento obrigatório.',
  'commander.excessArguments': 'Há argumentos a mais.',
  'commander.optionMissingArgument': 'Falta o valor de uma opção.',
  'commander.invalidArgument':
    'Valor inválido: --env aceita staging, production ou local.',
  'commander.help': 'Informe um comando.',
}

function parseEnvironment(value: string): TerminalEnvironment {
  const environment = ENVIRONMENTS.find((known) => known === value)
  if (!environment) throw new InvalidArgumentError('invalid environment')

  return environment
}

export class CommanderApp {
  constructor(private readonly dependencies: CommandGroupDependencies) {}

  /** Runs one command line and resolves with the exit code. */
  async run(args: string[]): Promise<number> {
    const isJson = args.includes('--json')
    const program = this.createProgram(isJson)

    try {
      await program.parseAsync(args, { from: 'user' })
      return EXIT_CODES.success
    } catch (error) {
      if (error instanceof CommanderError) return this.handleUsage(error, isJson, program)

      const { env = DEFAULT_ENVIRONMENT, json = false } =
        program.opts<Partial<CommandOptions>>()
      return this.handleFailure(error, env, json)
    }
  }

  private createProgram(isJson: boolean): CommanderProgram {
    const program = new CommanderProgram('stardust')
    const environmentOption = new Option(
      '--env <environment>',
      'ambiente: staging (padrão), production ou local',
    ).argParser(parseEnvironment)

    program
      .description('Administra o StarDust pelo terminal.')
      .version(version, '-V, --version', 'mostra a versão')
      .helpOption('-h, --help', 'mostra a ajuda')
      .helpCommand('help [command]', 'mostra a ajuda de um comando')
      .addOption(environmentOption)
      .option('--json', 'mostra o resultado em JSON')
      .configureHelp({
        showGlobalOptions: true,
        styleTitle: (title) => HELP_TITLES[title] ?? title,
      })
      .configureOutput({
        writeOut: (text) => this.dependencies.streams.out.write(text),
        writeErr: (text) => {
          if (!isJson) this.dependencies.streams.error.write(text)
        },
        outputError: () => undefined,
      })
      .exitOverride()
    this.registerCommandGroups(program)

    return program
  }

  private registerCommandGroups(program: CommanderProgram): void {
    const groups = [
      new SessionCommandGroup(this.dependencies),
      new StarsCommandGroup(this.dependencies),
      new PlansCommandGroup(this.dependencies),
      new CopiesCommandGroup(this.dependencies),
    ]

    for (const group of groups) group.registerCommands(program)
  }

  private handleUsage(
    error: CommanderError,
    isJson: boolean,
    program: CommanderProgram,
  ): number {
    // Help and version end the program successfully.
    if (error.exitCode === EXIT_CODES.success) return EXIT_CODES.success

    // Without JSON, a missing command already shows the help on the error output.
    if (isJson || error.code !== 'commander.help') {
      const message = USAGE_MESSAGES[error.code] ?? 'Comando ou opção inválida.'
      const failure = new CliError('USAGE', `${message} Use "stardust --help".`)
      // JSON names the environment, unless the value given for it is the invalid one.
      const environment =
        isJson && error.code !== 'commander.invalidArgument'
          ? (program.opts<Partial<CommandOptions>>().env ?? DEFAULT_ENVIRONMENT)
          : undefined
      new Output(this.dependencies.streams, isJson).printFailure(failure, environment)
    }

    return EXIT_CODES.usage
  }

  private handleFailure(
    error: unknown,
    environment: TerminalEnvironment,
    isJson: boolean,
  ): number {
    const failure = this.toCliError(error)
    new Output(this.dependencies.streams, isJson).printFailure(failure, environment)

    return failure.exitCode
  }

  private toCliError(error: unknown): CliError {
    if (error instanceof CliError) return error
    if (error instanceof AppError) return new CliError('REFUSED', error.message)

    return new CliError(
      'REFUSED',
      'Falha inesperada na ferramenta. Confira o estado antes de repetir o comando.',
    )
  }
}
