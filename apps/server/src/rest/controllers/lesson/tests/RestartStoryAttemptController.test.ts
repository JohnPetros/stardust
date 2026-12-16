import { mock, type Mock } from 'ts-jest-mocker'

import type { Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import type { StoryAttemptsRepository } from '@stardust/core/lesson/interfaces'
import { RestartStoryAttemptUseCase } from '@stardust/core/lesson/use-cases'

import { RestartStoryAttemptController } from '../RestartStoryAttemptController'

type Schema = {
  routeParams: { starId: string }
}

describe('Restart Story Attempt Controller', () => {
  const starId = 'star-123'
  const userId = 'account-123'
  let http: Mock<Http<Schema>>
  let controller: RestartStoryAttemptController

  beforeEach(() => {
    jest.restoreAllMocks()
    http = mock()
    controller = new RestartStoryAttemptController(mock<StoryAttemptsRepository>())
    http.getRouteParams.mockReturnValue({ starId })
    http.getAccountId.mockResolvedValue(userId)
    http.statusNoContent.mockReturnValue(http)
  })

  it('should restart the attempt of the session account and respond with no content', async () => {
    const restResponse = mock<RestResponse>()
    const executeSpy = jest
      .spyOn(RestartStoryAttemptUseCase.prototype, 'execute')
      .mockResolvedValue(undefined)
    http.send.mockReturnValue(restResponse)

    const result = await controller.handle(http)

    expect(executeSpy).toHaveBeenCalledWith({ userId, starId })
    expect(http.statusNoContent).toHaveBeenCalledTimes(1)
    expect(http.send).toHaveBeenCalledWith()
    expect(result).toBe(restResponse)
  })
})
