import { mock, type Mock } from 'ts-jest-mocker'

import type { Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import { StoryAttemptsFaker } from '@stardust/core/lesson/entities/fakers'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { RegisterStoryAttemptApprovedAnswerUseCase } from '@stardust/core/lesson/use-cases'

import { RegisterStoryAttemptApprovedAnswerController } from '../RegisterStoryAttemptApprovedAnswerController'

type Schema = {
  routeParams: { starId: string }
  body: { questionPosition: number; answer: string[] }
}

describe('Register Story Attempt Approved Answer Controller', () => {
  const starId = 'star-123'
  const userId = 'account-123'
  let http: Mock<Http<Schema>>
  let controller: RegisterStoryAttemptApprovedAnswerController

  beforeEach(() => {
    jest.restoreAllMocks()
    http = mock()
    controller = new RegisterStoryAttemptApprovedAnswerController(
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
    const body = { questionPosition: 3, answer: ['escreva'] }
    http.getBody.mockResolvedValue(body)
    const executeSpy = jest
      .spyOn(RegisterStoryAttemptApprovedAnswerUseCase.prototype, 'execute')
      .mockResolvedValue(attempt)
    http.send.mockReturnValue(restResponse)

    const result = await controller.handle(http)

    expect(executeSpy).toHaveBeenCalledWith({ userId, starId, ...body })
    expect(http.statusOk).toHaveBeenCalledTimes(1)
    expect(http.send).toHaveBeenCalledWith(attempt)
    expect(result).toBe(restResponse)
  })
})
