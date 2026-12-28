import { Password } from '@stardust/core/auth/structures'
import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Command, Terminal } from '@stardust/core/global/interfaces'
import { Email } from '@stardust/core/global/structures'

import { CliError } from '@/errors'
import type { SessionsStorage } from '@/storage'
import { quoteContent, toVisibleText } from '@/terminal'

export class LoginCommand implements Command {
  constructor(
    private readonly service: BackofficeService,
    private readonly sessionsStorage: SessionsStorage,
  ) {}

  async handle(terminal: Terminal): Promise<void> {
    const environment = terminal.getEnvironment()
    const previousSession = await this.sessionsStorage.find(environment)
    const { email, password } = await this.askCredentials(terminal)

    const response = await this.service
      .openSession(email, password)
      .catch((error) => CliError.rethrow(error, 'Nenhuma sessão foi salva.'))
    // A 401 here is a wrong password, not a session to be renewed.
    if (response.isFailure) {
      const refusal = new CliError('REFUSED', response.errorMessage)
      throw refusal.withConsequence('Nenhuma sessão foi criada.')
    }

    const { code, accountId, expiresAt } = response.body
    const session = { code, email: email.value, accountId, expiresAt }
    await this.sessionsStorage
      .save(environment, session)
      .catch((error) =>
        CliError.rethrow(error, 'A sessão não foi salva neste computador.'),
      )
    // The service still carries the code of the session that was saved before.
    if (previousSession) await this.closePreviousSession(terminal)

    terminal.printResult(
      [
        `Ambiente: ${environment}`,
        `Sessão iniciada como ${quoteContent(email.value)}.`,
        `Válida até ${toVisibleText(expiresAt)}.`,
      ].join('\n'),
      { environment, email: email.value, accountId, expiresAt },
    )
  }

  private async askCredentials(terminal: Terminal) {
    const email = await terminal.ask('E-mail: ')
    const password = await terminal.askSecret('Senha: ')

    try {
      return { email: Email.create(email.trim()), password: Password.create(password) }
    } catch {
      throw new CliError(
        'REFUSED',
        'E-mail inválido ou senha com menos de 6 caracteres. Nenhum pedido foi feito.',
      )
    }
  }

  private async closePreviousSession(terminal: Terminal): Promise<void> {
    const response = await this.service.closeSession().catch(() => null)
    // A 401 means that the previous session was already over.
    if (response && (response.isSuccessful || response.statusCode === 401)) return

    terminal.printNotice(
      'Não foi possível encerrar a sessão anterior no Server. Ela expira sozinha em até 7 dias.',
    )
  }
}
