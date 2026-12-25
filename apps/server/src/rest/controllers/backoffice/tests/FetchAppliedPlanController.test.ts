import { mock, type Mock } from 'ts-jest-mocker'
import type { GetAppliedPlanUseCase } from '@stardust/core/backoffice/use-cases'
import type { Http } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { FetchAppliedPlanController } from '../FetchAppliedPlanController'

describe('Fetch Applied Plan Controller', () => {
  let http: Mock<Http<{ routeParams: { planId: string } }>>
  let useCase: Mock<GetAppliedPlanUseCase>
  let controller: FetchAppliedPlanController

  beforeEach(() => {
    http = mock()
    useCase = mock()
    controller = new FetchAppliedPlanController(useCase)
  })

  it('should answer 200 telling whether the plan of the route was applied', async () => {
    const status = { isApplied: true, appliedAt: '2027-01-01T00:00:00.000Z' }
    const response = new RestResponse({ body: status })
    http.getRouteParams.mockReturnValue({ planId: 'plan-id' })
    useCase.execute.mockResolvedValue(status)
    http.statusOk.mockReturnValue(http)
    http.send.mockReturnValue(response)

    const result = await controller.handle(http)

    expect(useCase.execute).toHaveBeenCalledWith({ planId: 'plan-id' })
    expect(http.statusOk).toHaveBeenCalled()
    expect(http.send).toHaveBeenCalledWith(status)
    expect(result).toBe(response)
  })
})
