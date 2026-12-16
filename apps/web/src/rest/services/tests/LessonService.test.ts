import { mock, type Mock } from 'ts-jest-mocker'

import type { RestClient } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'
import { Id, Integer, UserAnswer } from '@stardust/core/global/structures'
import type { LessonService as ILessonService } from '@stardust/core/lesson/interfaces'

import { LessonService } from '../LessonService'

describe('Lesson Service story attempt methods', () => {
  const starId = Id.create('5b9b4c4e-3f4a-4c0b-9a57-5f4f9a6c1d21')
  const route = `/lesson/attempts/star/${starId.value}`
  const response = new RestResponse({})
  let restClient: Mock<RestClient>
  let service: ILessonService

  beforeEach(() => {
    restClient = mock()
    restClient.get.mockImplementation(async () => response)
    restClient.post.mockImplementation(async () => response)
    restClient.patch.mockImplementation(async () => response)
    restClient.delete.mockImplementation(async () => response)
    service = LessonService(restClient)
  })

  it('should fetch the story attempt of the star', async () => {
    await expect(service.fetchStoryAttempt(starId)).resolves.toBe(response)

    expect(restClient.get).toHaveBeenCalledWith(route)
  })

  it('should advance the story attempt to the given position', async () => {
    await service.advanceStoryAttempt(starId, Integer.create(3))

    expect(restClient.patch).toHaveBeenCalledWith(`${route}/continuation`, {
      position: 3,
    })
  })

  it('should register an incorrect answer of a question', async () => {
    await service.registerStoryAttemptIncorrectAnswer(starId, Integer.create(2))

    expect(restClient.post).toHaveBeenCalledWith(`${route}/incorrect-answers`, {
      questionPosition: 2,
    })
  })

  it('should register an approved answer with its serialized value', async () => {
    await service.registerStoryAttemptApprovedAnswer(
      starId,
      Integer.create(2),
      UserAnswer.create('Saturn'),
    )

    expect(restClient.post).toHaveBeenCalledWith(`${route}/approved-answers`, {
      questionPosition: 2,
      answer: 'Saturn',
    })
  })

  it('should restart the story attempt', async () => {
    await service.restartStoryAttempt(starId)

    expect(restClient.delete).toHaveBeenCalledWith(route)
  })

  it('should complete the story attempt', async () => {
    await service.completeStoryAttempt(starId)

    expect(restClient.post).toHaveBeenCalledWith(`${route}/completion`)
  })
})
