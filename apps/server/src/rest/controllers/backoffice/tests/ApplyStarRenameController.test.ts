import { mock, type Mock } from 'ts-jest-mocker'
import { AppliedPlansFaker } from '@stardust/core/backoffice/entities/fakers'
import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'
import type { ApplyStarRenameUseCase } from '@stardust/core/backoffice/use-cases'
import type { Http } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { ApplyStarRenameController } from '../ApplyStarRenameController'

type Schema = {
  routeParams: { planId: string }
  body: { operation: StarRenameOperationDto }
}

describe('Apply Star Rename Controller', () => {
  let http: Mock<Http<Schema>>
  let useCase: Mock<ApplyStarRenameUseCase>
  let controller: ApplyStarRenameController

  beforeEach(() => {
    http = mock()
    useCase = mock()
    controller = new ApplyStarRenameController(useCase)
  })

  it('should apply the plan of the route for the authenticated account', async () => {
    const plan = AppliedPlansFaker.fakeDto()
    const response = new RestResponse()
    const body = { operation: plan.operation, accountId: 'another-account-id' }
    http.getRouteParams.mockReturnValue({ planId: plan.id })
    http.getBody.mockResolvedValue(body)
    http.getAccountId.mockResolvedValue(plan.accountId)
    useCase.execute.mockResolvedValue(plan)
    http.statusOk.mockReturnValue(http)
    http.send.mockReturnValue(response)

    const result = await controller.handle(http)

    expect(useCase.execute).toHaveBeenCalledWith({
      planId: plan.id,
      accountId: plan.accountId,
      operation: plan.operation,
    })
    expect(http.statusOk).toHaveBeenCalled()
    expect(http.send).toHaveBeenCalledWith({
      id: plan.id,
      operation: plan.operation,
      appliedAt: plan.appliedAt.toISOString(),
    })
    expect(result).toBe(response)
  })
})
