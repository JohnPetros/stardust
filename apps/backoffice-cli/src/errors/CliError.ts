import { AppError } from '@stardust/core/global/errors'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type { TerminalEnvironment } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'

import { EXIT_CODES } from '@/constants'

export type CliErrorCode =
  | 'USAGE'
  | 'LOGIN_REQUIRED'
  | 'TERMINAL_REQUIRED'
  | 'CANCELLED'
  | 'REFUSED'
  | 'UNREACHABLE'
  | 'LOCAL_FILE'
  | 'UNCONFIRMED'

const EXIT_CODE_BY_ERROR_CODE: Record<CliErrorCode, number> = {
  USAGE: EXIT_CODES.usage,
  LOGIN_REQUIRED: EXIT_CODES.loginRequired,
  TERMINAL_REQUIRED: EXIT_CODES.failure,
  CANCELLED: EXIT_CODES.failure,
  REFUSED: EXIT_CODES.failure,
  UNREACHABLE: EXIT_CODES.failure,
  LOCAL_FILE: EXIT_CODES.failure,
  UNCONFIRMED: EXIT_CODES.unconfirmed,
}

export class CliError extends AppError {
  readonly exitCode: number

  constructor(
    readonly code: CliErrorCode,
    message: string,
  ) {
    super(message, 'Erro da ferramenta stardust')
    this.exitCode = EXIT_CODE_BY_ERROR_CODE[code]
  }

  static loginRequired(environment: TerminalEnvironment): CliError {
    return new CliError(
      'LOGIN_REQUIRED',
      `Não há uma sessão válida em ${environment}. Entre com "stardust login --env ${environment}".`,
    )
  }

  static fromResponse(
    response: RestResponse<unknown>,
    environment: TerminalEnvironment,
  ): CliError {
    if (response.statusCode === HTTP_STATUS_CODE.unauthorized) {
      return CliError.loginRequired(environment)
    }

    return new CliError('REFUSED', response.errorMessage)
  }

  /** Rethrows a failure, adding what it did and did not change. */
  static rethrow(error: unknown, consequence: string): never {
    if (error instanceof CliError) throw error.withConsequence(consequence)

    throw error
  }

  withConsequence(consequence: string): CliError {
    const sentence = this.message.replace(/[.\s]*$/, '.')

    return new CliError(this.code, `${sentence} ${consequence}`)
  }
}
