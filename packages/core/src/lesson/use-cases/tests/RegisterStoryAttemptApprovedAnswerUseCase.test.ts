import { mock, type Mock } from 'ts-jest-mocker'

import { IdFaker } from '#global/domain/structures/fakers/IdFaker'
import { StoryAttemptEnergyDepletedError } from '../../domain/errors/StoryAttemptEnergyDepletedError'
import { StoryAttemptNotFoundError } from '../../domain/errors/StoryAttemptNotFoundError'
import { StoryAttemptPositionConflictError } from '../../domain/errors/StoryAttemptPositionConflictError'
import { BlockAssembliesFaker } from '../../domain/entities/fakers/BlockAssembliesFaker'
import { SelectionQuestionsFaker } from '../../domain/entities/fakers/SelectionQuestionsFaker'
import { StoryAttemptsFaker } from '../../domain/entities/fakers/StoryAttemptsFaker'
import { TextBlocksFaker } from '../../domain/entities/fakers/TextBlocksFaker'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../../interfaces'
import { RegisterStoryAttemptApprovedAnswerUseCase } from '../RegisterStoryAttemptApprovedAnswerUseCase'

describe('RegisterStoryAttemptApprovedAnswerUseCase', () => {
  let attemptsRepository: Mock<StoryAttemptsRepository>
  let textBlocksRepository: Mock<TextBlocksRepository>
  let questionsRepository: Mock<QuestionsRepository>
  let useCase: RegisterStoryAttemptApprovedAnswerUseCase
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
    useCase = new RegisterStoryAttemptApprovedAnswerUseCase(
      attemptsRepository,
      textBlocksRepository,
      questionsRepository,
    )
  })

  const request = { userId, starId, questionPosition: 3, answer: ['a', 'b'] }

  it('should save the answer, move past the question and return it', async () => {
    const attempt = fakeAttempt({ continuationPosition: 3 })
    const saved = fakeAttempt({ continuationPosition: 4, version: 1 })
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(attempt)
      .mockResolvedValueOnce(saved)

    const response = await useCase.execute(request)

    expect(response).toEqual(saved.dto)
    expect(attemptsRepository.replace).toHaveBeenCalledWith(attempt)
    expect(attempt.continuationPosition.value).toBe(4)
    expect(attempt.dto.approvedAnswers).toEqual([
      { questionPosition: 3, answer: ['a', 'b'] },
    ])
  })

  it('should keep only the assembly of a block answer', async () => {
    const assembly = BlockAssembliesFaker.fakeDto()
    const attempt = fakeAttempt({ continuationPosition: 3 })
    attemptsRepository.findByUserAndStar.mockResolvedValue(attempt)

    await useCase.execute({
      ...request,
      answer: { assembly, outputs: ['10'], hasProgramError: false } as never,
    })

    expect(attempt.dto.approvedAnswers).toStrictEqual([
      { questionPosition: 3, answer: { assembly } },
    ])
  })

  it('should not write when the approval is repeated', async () => {
    const attempt = fakeAttempt({
      continuationPosition: 4,
      approvedAnswers: [{ questionPosition: 3, answer: ['a', 'b'] }],
    })
    attemptsRepository.findByUserAndStar.mockResolvedValue(attempt)

    const response = await useCase.execute(request)

    expect(response).toEqual(attempt.dto)
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  })

  it('should refuse a question that is not the current one', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(
      fakeAttempt({ continuationPosition: 3 }),
    )

    await expect(useCase.execute({ ...request, questionPosition: 4 })).rejects.toThrow(
      StoryAttemptPositionConflictError,
    )
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  })

  it('should refuse the answer without energy', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(
      fakeAttempt({ continuationPosition: 3, livesCount: 0 }),
    )

    await expect(useCase.execute(request)).rejects.toThrow(
      StoryAttemptEnergyDepletedError,
    )
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  })

  it('should throw when the saved attempt cannot be read back', async () => {
    attemptsRepository.findByUserAndStar
      .mockResolvedValueOnce(fakeAttempt({ continuationPosition: 3 }))
      .mockResolvedValueOnce(null)

    await expect(useCase.execute(request)).rejects.toThrow(StoryAttemptNotFoundError)
  })

  it('should throw when the account has no attempt in the star', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(null)

    await expect(
      useCase.execute({ userId, starId, questionPosition: 3, answer: 'a' }),
    ).rejects.toThrow(StoryAttemptNotFoundError)
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
    expect(attemptsRepository.remove).not.toHaveBeenCalled()
  })
})
