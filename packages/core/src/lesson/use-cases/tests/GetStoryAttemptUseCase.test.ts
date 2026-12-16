import { mock, type Mock } from 'ts-jest-mocker'

import { IdFaker } from '#global/domain/structures/fakers/IdFaker'
import { StoryAttemptNotFoundError } from '../../domain/errors/StoryAttemptNotFoundError'
import { SelectionQuestionsFaker } from '../../domain/entities/fakers/SelectionQuestionsFaker'
import { StoryAttemptsFaker } from '../../domain/entities/fakers/StoryAttemptsFaker'
import { TextBlocksFaker } from '../../domain/entities/fakers/TextBlocksFaker'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../../interfaces'
import { GetStoryAttemptUseCase } from '../GetStoryAttemptUseCase'

describe('GetStoryAttemptUseCase', () => {
  let attemptsRepository: Mock<StoryAttemptsRepository>
  let textBlocksRepository: Mock<TextBlocksRepository>
  let questionsRepository: Mock<QuestionsRepository>
  let useCase: GetStoryAttemptUseCase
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
    useCase = new GetStoryAttemptUseCase(
      attemptsRepository,
      textBlocksRepository,
      questionsRepository,
    )
  })

  it('should create the first attempt and return the stored one', async () => {
    const stored = fakeAttempt()
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(stored)

    const response = await useCase.execute({ userId, starId })

    expect(response).toEqual(stored.dto)
    expect(attemptsRepository.add).toHaveBeenCalledTimes(1)
    expect(attemptsRepository.add.mock.calls[0]?.[0].dto).toEqual(
      expect.objectContaining({
        userId,
        starId,
        continuationPosition: 0,
        livesCount: 10,
        approvedAnswers: [],
        incorrectQuestionPositions: [],
      }),
    )
    expect(attemptsRepository.findByUserAndStar).toHaveBeenCalledWith(
      expect.objectContaining({ value: userId }),
      expect.objectContaining({ value: starId }),
    )
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })

  it('should return the existing attempt without writing', async () => {
    const attempt = fakeAttempt({ continuationPosition: 2, livesCount: 7 })
    attemptsRepository.findByUserAndStar.mockResolvedValue(attempt)

    const response = await useCase.execute({ userId, starId })

    expect(response).toEqual(attempt.dto)
    expect(attemptsRepository.add).not.toHaveBeenCalled()
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })

  it('should replace an attempt that no longer fits the star content', async () => {
    const outdated = fakeAttempt({ continuationPosition: 7, livesCount: 3 })
    const created = fakeAttempt()
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(outdated)
      .mockResolvedValueOnce(created)

    const response = await useCase.execute({ userId, starId })

    expect(response).toEqual(created.dto)
    expect(attemptsRepository.remove).toHaveBeenCalledWith(outdated)
    expect(attemptsRepository.add.mock.calls[0]?.[0].dto).toEqual(
      expect.objectContaining({ continuationPosition: 0, livesCount: 10 }),
    )
  })

  it('should throw when the created attempt cannot be read back', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(null)

    await expect(useCase.execute({ userId, starId })).rejects.toThrow(
      StoryAttemptNotFoundError,
    )
  })
})
