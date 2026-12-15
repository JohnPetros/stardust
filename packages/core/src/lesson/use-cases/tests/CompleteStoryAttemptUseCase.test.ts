import { mock, type Mock } from 'ts-jest-mocker'

import { IdFaker } from '#global/domain/structures/fakers/IdFaker'
import { StoryAttemptNotFinishedError } from '../../domain/errors/StoryAttemptNotFinishedError'
import { StoryAttemptNotFoundError } from '../../domain/errors/StoryAttemptNotFoundError'
import { SelectionQuestionsFaker } from '../../domain/entities/fakers/SelectionQuestionsFaker'
import { StoryAttemptsFaker } from '../../domain/entities/fakers/StoryAttemptsFaker'
import { TextBlocksFaker } from '../../domain/entities/fakers/TextBlocksFaker'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../../interfaces'
import { CompleteStoryAttemptUseCase } from '../CompleteStoryAttemptUseCase'

describe('CompleteStoryAttemptUseCase', () => {
  let attemptsRepository: Mock<StoryAttemptsRepository>
  let textBlocksRepository: Mock<TextBlocksRepository>
  let questionsRepository: Mock<QuestionsRepository>
  let useCase: CompleteStoryAttemptUseCase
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
    useCase = new CompleteStoryAttemptUseCase(
      attemptsRepository,
      textBlocksRepository,
      questionsRepository,
    )
  })

  it('should return the counts and remove the finished attempt', async () => {
    const attempt = fakeAttempt({
      continuationPosition: 5,
      incorrectQuestionPositions: [4],
    })
    attemptsRepository.findByUserAndStar.mockResolvedValue(attempt)

    const response = await useCase.execute({ userId, starId })

    expect(response).toEqual({ questionsCount: 2, incorrectAnswersCount: 1 })
    expect(attemptsRepository.remove).toHaveBeenCalledWith(attempt)
  })

  it('should keep an attempt that did not reach the end', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(
      fakeAttempt({ continuationPosition: 4 }),
    )

    await expect(useCase.execute({ userId, starId })).rejects.toThrow(
      StoryAttemptNotFinishedError,
    )
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })

  it('should throw when the account has no attempt in the star', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(null)

    await expect(useCase.execute({ userId, starId })).rejects.toThrow(
      StoryAttemptNotFoundError,
    )
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })
})
