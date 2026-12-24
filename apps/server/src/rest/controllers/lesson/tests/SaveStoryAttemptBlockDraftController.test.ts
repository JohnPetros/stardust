import { mock, type Mock } from 'ts-jest-mocker'

import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import type { Http } from '@stardust/core/global/interfaces'
import type { RestResponse } from '@stardust/core/global/responses'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '@stardust/core/lesson/interfaces'
import { SaveStoryAttemptBlockDraftUseCase } from '@stardust/core/lesson/use-cases'

import { SaveStoryAttemptBlockDraftController } from '../SaveStoryAttemptBlockDraftController'

type Schema = {
  routeParams: { starId: string; questionPosition: number }
  body: { assembly: BlockAssemblyDto }
}

describe('Save Story Attempt Block Draft Controller', () => {
  const starId = 'star-123'
  const userId = 'account-123'
  const assembly: BlockAssemblyDto = {
    stacks: [[{ id: 'show', type: 'show-text', fields: { text: 'Oi' } }]],
  }
  let http: Mock<Http<Schema>>
  let controller: SaveStoryAttemptBlockDraftController

  beforeEach(() => {
    jest.restoreAllMocks()
    http = mock()
    controller = new SaveStoryAttemptBlockDraftController(
      mock<StoryAttemptsRepository>(),
      mock<TextBlocksRepository>(),
      mock<QuestionsRepository>(),
    )
    http.getRouteParams.mockReturnValue({ starId, questionPosition: 3 })
    http.getAccountId.mockResolvedValue(userId)
    http.statusNoContent.mockReturnValue(http)
  })

  it('should save the draft for the session account and respond with no content', async () => {
    const restResponse = mock<RestResponse>()
    http.getBody.mockResolvedValue({
      assembly,
      userId: 'another-account',
    } as Schema['body'])
    const executeSpy = jest
      .spyOn(SaveStoryAttemptBlockDraftUseCase.prototype, 'execute')
      .mockResolvedValue()
    http.send.mockReturnValue(restResponse)

    const result = await controller.handle(http)

    expect(executeSpy).toHaveBeenCalledWith({
      userId,
      starId,
      questionPosition: 3,
      assembly,
    })
    expect(http.statusNoContent).toHaveBeenCalledTimes(1)
    expect(result).toBe(restResponse)
  })
})
