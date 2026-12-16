import { mock, type Mock } from 'ts-jest-mocker'

import { IdFaker } from '#global/domain/structures/fakers/IdFaker'
import { StoryAttemptsFaker } from '../../domain/entities/fakers/StoryAttemptsFaker'
import { StoryAttemptNotFoundError } from '../../domain/errors/StoryAttemptNotFoundError'
import type { StoryAttemptsRepository } from '../../interfaces'
import { RestartStoryAttemptUseCase } from '../RestartStoryAttemptUseCase'

describe('RestartStoryAttemptUseCase', () => {
  let attemptsRepository: Mock<StoryAttemptsRepository>
  let useCase: RestartStoryAttemptUseCase
  const userId = IdFaker.fake().value
  const starId = IdFaker.fake().value

  beforeEach(() => {
    attemptsRepository = mock<StoryAttemptsRepository>()
    attemptsRepository.remove.mockResolvedValue(undefined)
    useCase = new RestartStoryAttemptUseCase(attemptsRepository)
  })

  it('should remove the attempt of the account in the star', async () => {
    const attempt = StoryAttemptsFaker.fake({ userId, starId })
    attemptsRepository.findByUserAndStar.mockResolvedValue(attempt)

    await useCase.execute({ userId, starId })

    expect(attemptsRepository.findByUserAndStar).toHaveBeenCalledWith(
      expect.objectContaining({ value: userId }),
      expect.objectContaining({ value: starId }),
    )
    expect(attemptsRepository.remove).toHaveBeenCalledWith(attempt)
  })

  it('should throw when the account has no attempt in the star', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(null)

    await expect(useCase.execute({ userId, starId })).rejects.toThrow(
      StoryAttemptNotFoundError,
    )
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })
})
