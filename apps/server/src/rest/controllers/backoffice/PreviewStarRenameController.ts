import type { PreviewStarRenameUseCase } from '@stardust/core/backoffice/use-cases'
import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'

import { ENV } from '@/constants'

type Schema = {
  body: {
    starId: string
    name?: string
    restoredPlanId?: string
  }
}

export class PreviewStarRenameController implements Controller<Schema> {
  constructor(private readonly useCase: PreviewStarRenameUseCase) {}

  async handle(http: Http<Schema>): Promise<RestResponse> {
    const { starId, name, restoredPlanId } = await http.getBody()
    // The validation accepts exactly one of the name and the plan to restore.
    const operation = await this.useCase.execute(
      restoredPlanId ? { starId, restoredPlanId } : { starId, name: String(name) },
    )

    return http.statusOk().send({
      operation,
      isPasswordRequired: ENV.environment === 'production',
    })
  }
}
