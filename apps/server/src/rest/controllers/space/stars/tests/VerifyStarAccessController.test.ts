import { mock, type Mock } from 'ts-jest-mocker'

import type { Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import { StarLockedError, StarNotFoundError } from '@stardust/core/space/errors'
import type {
  GalaxiesRepository,
  PlanetsRepository,
  StarsRepository,
} from '@stardust/core/space/interfaces'
import { GetStarCompletionUseCase } from '@stardust/core/space/use-cases'

import { VerifyStarAccessController } from '../VerifyStarAccessController'

type Schema = {
  routeParams: { starId: string }
  body: { completedStarsIds: string[]; openedPlanetsIds: string[] }
}

describe('Verify Star Access Controller', () => {
  const starId = 'star-123'
  const trailFacts = {
    completedStarsIds: ['completed-star'],
    openedPlanetsIds: ['opened-planet'],
  }
  let http: Mock<Http<Schema>>
  let controller: VerifyStarAccessController

  beforeEach(() => {
    jest.restoreAllMocks()
    http = mock()
    controller = new VerifyStarAccessController(
      mock<StarsRepository>(),
      mock<PlanetsRepository>(),
      mock<GalaxiesRepository>(),
    )
    http.getRouteParams.mockReturnValue({ starId })
    http.getBody.mockResolvedValue(trailFacts)
  })

  it('should pass the request without extending the body when the star is accessible', async () => {
    const restResponse = mock<RestResponse>()
    const executeSpy = jest
      .spyOn(GetStarCompletionUseCase.prototype, 'execute')
      .mockResolvedValue({
        isLastGalaxyStar: false,
        isFirstGalaxy: true,
        isAlreadyCompleted: false,
        completedPlanetName: null,
      })
    http.pass.mockResolvedValue(restResponse)

    const result = await controller.handle(http)

    expect(executeSpy).toHaveBeenCalledWith({ starId, ...trailFacts })
    expect(http.extendBody).not.toHaveBeenCalled()
    expect(result).toBe(restResponse)
  })

  it.each([new StarNotFoundError(), new StarLockedError()])(
    'should propagate "$message" without passing the request',
    async (error) => {
      jest.spyOn(GetStarCompletionUseCase.prototype, 'execute').mockRejectedValue(error)

      await expect(controller.handle(http)).rejects.toThrow(error)

      expect(http.pass).not.toHaveBeenCalled()
    },
  )
})
