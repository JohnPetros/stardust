import type { CloseBackofficeSessionUseCase } from '@stardust/core/auth/use-cases'
import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'

type Schema = {
  body: {
    sessionId: string
  }
}

export class CloseBackofficeSessionController implements Controller<Schema> {
  constructor(private readonly useCase: CloseBackofficeSessionUseCase) {}

  // The session ID is added to the body by the session middleware.
  async handle(http: Http<Schema>): Promise<RestResponse> {
    const { sessionId } = await http.getBody()
    await this.useCase.execute({ sessionId })

    return http.statusNoContent().send()
  }
}
