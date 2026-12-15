import { mock, type Mock } from 'ts-jest-mocker'

import type { Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import { StoryAttemptsFaker } from '@stardust/core/lesson/entities/fakers'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { GetStoryAttemptUseCase } from '@stardust/core/lesson/use-cases'

import { FetchStoryAttemptController } from '../FetchStoryAttemptController'

type Schema = {
  routeParams: { starId: string }
}

describe('Fetch Story Attempt Controller', () => {
  const starId = 'star-123'
  const userId = 'account-123'
  let http: Mock<Http<Schema>>
  let controller: FetchStoryAttemptController

  beforeEach(() => {
    jest.restoreAllMocks()
    http = mock()
    controller = new FetchStoryAttemptController(
      mock<StoryAttemptsRepository>(),
      mock<TextBlocksRepository>(),
      mock<QuestionsRepository>(),
    )
    http.getRouteParams.mockReturnValue({ starId })
    http.getAccountId.mockResolvedValue(userId)
    http.statusOk.mockReturnValue(http)
  })

  it('should pass the session account and star to the use case and respond ok', async () => {
    const restResponse = mock<RestResponse>()
    const attempt = StoryAttemptsFaker.fakeDto({ userId, starId })
    const executeSpy = jest
      .spyOn(GetStoryAttemptUseCase.prototype, 'execute')
      .mockResolvedValue(attempt)
    http.send.mockReturnValue(restResponse)

    const result = await controller.handle(http)

    expect(executeSpy).toHaveBeenCalledWith({ userId, starId })
    expect(http.statusOk).toHaveBeenCalledTimes(1)
    expect(http.send).toHaveBeenCalledWith(attempt)
    expect(result).toBe(restResponse)
  })
})
