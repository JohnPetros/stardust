import type { GetAppliedPlanUseCase } from '@stardust/core/backoffice/use-cases'
import type { Controller, Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'

type Schema = {
  routeParams: {
    planId: string
  }
}

export class FetchAppliedPlanController implements Controller<Schema> {
  constructor(private readonly useCase: GetAppliedPlanUseCase) {}

  async handle(http: Http<Schema>): Promise<RestResponse> {
    const { planId } = http.getRouteParams()
    const status = await this.useCase.execute({ planId })

    return http.statusOk().send(status)
  }
}
