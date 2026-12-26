import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type { Command, Terminal } from '@stardust/core/global/interfaces'

import { CliError } from '@/errors'
import { SessionsStorage } from '@/storage'

const KEPT_SESSION = 'A sessão local foi mantida.'

export class LogoutCommand implements Command {
  constructor(
    private readonly service: BackofficeService,
    private readonly sessionsStorage: SessionsStorage,
  ) {}

  async handle(terminal: Terminal): Promise<void> {
    const environment = terminal.getEnvironment()
    const session = await this.sessionsStorage.find(environment)
    if (!session) throw CliError.loginRequired(environment)

    if (!SessionsStorage.isExpired(session)) await this.closeOnServer()
    await this.sessionsStorage
      .remove(environment)
      .catch((error) => CliError.rethrow(error, KEPT_SESSION))

    terminal.printResult(`Ambiente: ${environment}\nSessão encerrada.`, {
      environment,
      isLoggedOut: true,
    })
  }

  private async closeOnServer(): Promise<void> {
    const response = await this.service
      .closeSession()
      .catch((error) => CliError.rethrow(error, KEPT_SESSION))
    // A session that the Server no longer accepts is removed as well.
    if (response.statusCode === HTTP_STATUS_CODE.unauthorized) return
    if (!response.isFailure) return

    const refusal = new CliError('REFUSED', response.errorMessage)
    throw refusal.withConsequence(KEPT_SESSION)
  }
}
