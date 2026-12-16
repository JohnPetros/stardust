import { mock, type Mock } from 'ts-jest-mocker'

import type { Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { CompleteStoryAttemptUseCase } from '@stardust/core/lesson/use-cases'

import { CompleteStoryAttemptController } from '../CompleteStoryAttemptController'

type Schema = {
  routeParams: { starId: string }
}

describe('Complete Story Attempt Controller', () => {
  const starId = 'star-123'
  const userId = 'account-123'
  let http: Mock<Http<Schema>>
  let controller: CompleteStoryAttemptController

  beforeEach(() => {
    jest.restoreAllMocks()
    http = mock()
    controller = new CompleteStoryAttemptController(
      mock<StoryAttemptsRepository>(),
      mock<TextBlocksRepository>(),
      mock<QuestionsRepository>(),
    )
    http.getRouteParams.mockReturnValue({ starId })
    http.getAccountId.mockResolvedValue(userId)
    http.statusOk.mockReturnValue(http)
  })

  it('should complete the attempt of the session account and respond with the counts', async () => {
    const restResponse = mock<RestResponse>()
    const completion = { questionsCount: 2, incorrectAnswersCount: 1 }
    const executeSpy = jest
      .spyOn(CompleteStoryAttemptUseCase.prototype, 'execute')
      .mockResolvedValue(completion)
    http.send.mockReturnValue(restResponse)

    const result = await controller.handle(http)

    expect(executeSpy).toHaveBeenCalledWith({ userId, starId })
    expect(http.statusOk).toHaveBeenCalledTimes(1)
    expect(http.send).toHaveBeenCalledWith(completion)
    expect(result).toBe(restResponse)
  })
})
