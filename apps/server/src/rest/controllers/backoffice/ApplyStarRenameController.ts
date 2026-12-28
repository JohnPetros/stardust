import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'
import type { ApplyStarRenameUseCase } from '@stardust/core/backoffice/use-cases'
import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'

type Schema = {
  routeParams: {
    planId: string
  }
  body: {
    operation: StarRenameOperationDto
  }
}

export class ApplyStarRenameController implements Controller<Schema> {
  constructor(private readonly useCase: ApplyStarRenameUseCase) {}

  async handle(http: Http<Schema>): Promise<RestResponse> {
    const { planId } = http.getRouteParams()
    const { operation } = await http.getBody()
    const accountId = await http.getAccountId()
    const plan = await this.useCase.execute({ planId, accountId, operation })

    return http.statusOk().send({
      id: plan.id,
      operation: plan.operation,
      appliedAt: plan.appliedAt.toISOString(),
    })
  }
}
