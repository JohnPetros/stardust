import { mock, type Mock } from 'ts-jest-mocker'

import { IdFaker } from '#global/domain/structures/fakers/IdFaker'
import { StoryAttemptNotFoundError } from '../../domain/errors/StoryAttemptNotFoundError'
import { StoryAttemptPositionConflictError } from '../../domain/errors/StoryAttemptPositionConflictError'
import { SelectionQuestionsFaker } from '../../domain/entities/fakers/SelectionQuestionsFaker'
import { StoryAttemptsFaker } from '../../domain/entities/fakers/StoryAttemptsFaker'
import { TextBlocksFaker } from '../../domain/entities/fakers/TextBlocksFaker'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../../interfaces'
import { AdvanceStoryAttemptUseCase } from '../AdvanceStoryAttemptUseCase'

describe('AdvanceStoryAttemptUseCase', () => {
  let attemptsRepository: Mock<StoryAttemptsRepository>
  let textBlocksRepository: Mock<TextBlocksRepository>
  let questionsRepository: Mock<QuestionsRepository>
  let useCase: AdvanceStoryAttemptUseCase
  const userId = IdFaker.fake().value
  const starId = IdFaker.fake().value
  const fakeAttempt = (dto = {}) => StoryAttemptsFaker.fake({ userId, starId, ...dto })

  beforeEach(() => {
    attemptsRepository = mock<StoryAttemptsRepository>()
    textBlocksRepository = mock<TextBlocksRepository>()
    questionsRepository = mock<QuestionsRepository>()
    attemptsRepository.add.mockResolvedValue(undefined)
    attemptsRepository.replace.mockResolvedValue(undefined)
    attemptsRepository.remove.mockResolvedValue(undefined)
    // Texts at 0-2, questions at 3 and 4.
    textBlocksRepository.findAllByStar.mockResolvedValue(TextBlocksFaker.fakeMany(3))
    questionsRepository.findAllByStar.mockResolvedValue([
      SelectionQuestionsFaker.fake(),
      SelectionQuestionsFaker.fake(),
    ])
    useCase = new AdvanceStoryAttemptUseCase(
      attemptsRepository,
      textBlocksRepository,
      questionsRepository,
    )
  })

  it('should save the new position and return the stored attempt', async () => {
    const attempt = fakeAttempt()
    const saved = fakeAttempt({ continuationPosition: 3, version: 1 })
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(attempt)
      .mockResolvedValueOnce(saved)

    const response = await useCase.execute({ userId, starId, position: 3 })

    expect(response).toEqual(saved.dto)
    expect(attemptsRepository.replace).toHaveBeenCalledWith(attempt)
    expect(attempt.continuationPosition.value).toBe(3)
  })

  it('should not write when the position was already passed', async () => {
    const attempt = fakeAttempt({ continuationPosition: 3 })
    attemptsRepository.findByUserAndStar.mockResolvedValue(attempt)

    const response = await useCase.execute({ userId, starId, position: 2 })

    expect(response).toEqual(attempt.dto)
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  })

  it('should refuse a position behind an unanswered question', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(fakeAttempt())

    await expect(useCase.execute({ userId, starId, position: 4 })).rejects.toThrow(
      StoryAttemptPositionConflictError,
    )
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  })

  it('should throw when the saved attempt cannot be read back', async () => {
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(fakeAttempt())
      .mockResolvedValueOnce(null)

    await expect(useCase.execute({ userId, starId, position: 1 })).rejects.toThrow(
      StoryAttemptNotFoundError,
    )
  })

  it('should throw when the account has no attempt in the star', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(null)

    await expect(useCase.execute({ userId, starId, position: 1 })).rejects.toThrow(
      StoryAttemptNotFoundError,
    )
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })
})
