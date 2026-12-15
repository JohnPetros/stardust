import { mock, type Mock } from 'ts-jest-mocker'

import { IdFaker } from '#global/domain/structures/fakers/IdFaker'
import { StoryAttemptEnergyDepletedError } from '../../domain/errors/StoryAttemptEnergyDepletedError'
import { StoryAttemptNotFoundError } from '../../domain/errors/StoryAttemptNotFoundError'
import { StoryAttemptVersionConflictError } from '../../domain/errors/StoryAttemptVersionConflictError'
import { SelectionQuestionsFaker } from '../../domain/entities/fakers/SelectionQuestionsFaker'
import { StoryAttemptsFaker } from '../../domain/entities/fakers/StoryAttemptsFaker'
import { TextBlocksFaker } from '../../domain/entities/fakers/TextBlocksFaker'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../../interfaces'
import { RegisterStoryAttemptIncorrectAnswerUseCase } from '../RegisterStoryAttemptIncorrectAnswerUseCase'

describe('RegisterStoryAttemptIncorrectAnswerUseCase', () => {
  let attemptsRepository: Mock<StoryAttemptsRepository>
  let textBlocksRepository: Mock<TextBlocksRepository>
  let questionsRepository: Mock<QuestionsRepository>
  let useCase: RegisterStoryAttemptIncorrectAnswerUseCase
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
    useCase = new RegisterStoryAttemptIncorrectAnswerUseCase(
      attemptsRepository,
      textBlocksRepository,
      questionsRepository,
    )
  })

  it('should take one energy, mark the question and save', async () => {
    const attempt = fakeAttempt({ continuationPosition: 3 })
    const saved = fakeAttempt({
      continuationPosition: 3,
      livesCount: 9,
      incorrectQuestionPositions: [3],
      version: 1,
    })
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(attempt)
      .mockResolvedValueOnce(saved)

    const response = await useCase.execute({ userId, starId, questionPosition: 3 })

    expect(response).toEqual(saved.dto)
    expect(attemptsRepository.replace).toHaveBeenCalledWith(attempt)
    expect(attempt.livesCount.value).toBe(9)
    expect(attempt.dto.incorrectQuestionPositions).toEqual([3])
  })

  it('should refuse the answer without energy', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(
      fakeAttempt({ continuationPosition: 3, livesCount: 0 }),
    )

    await expect(
      useCase.execute({ userId, starId, questionPosition: 3 }),
    ).rejects.toThrow(StoryAttemptEnergyDepletedError)
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  })

  it('should pass the version conflict of the repository on', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(
      fakeAttempt({ continuationPosition: 3 }),
    )
    attemptsRepository.replace.mockRejectedValue(new StoryAttemptVersionConflictError())

    await expect(
      useCase.execute({ userId, starId, questionPosition: 3 }),
    ).rejects.toThrow(StoryAttemptVersionConflictError)
  })

  it('should throw when the saved attempt cannot be read back', async () => {
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(fakeAttempt({ continuationPosition: 3 }))
      .mockResolvedValueOnce(null)

    await expect(
      useCase.execute({ userId, starId, questionPosition: 3 }),
    ).rejects.toThrow(StoryAttemptNotFoundError)
  })

  it('should throw when the account has no attempt in the star', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(null)

    await expect(
      useCase.execute({ userId, starId, questionPosition: 3 }),
    ).rejects.toThrow(StoryAttemptNotFoundError)
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })
})
