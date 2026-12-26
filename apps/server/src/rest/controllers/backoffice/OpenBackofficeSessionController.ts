import type { OpenBackofficeSessionUseCase } from '@stardust/core/auth/use-cases'
import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'

export class OpenBackofficeSessionController implements Controller {
  constructor(private readonly useCase: OpenBackofficeSessionUseCase) {}

  // The account is the one whose password was verified, never one sent in the body.
  async handle(http: Http): Promise<RestResponse> {
    const accountId = await http.getAccountId()
    const session = await this.useCase.execute({ accountId })

    return http.statusCreated().send(session)
  }
}
