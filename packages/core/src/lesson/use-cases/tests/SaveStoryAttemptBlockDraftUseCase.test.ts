import { mock, type Mock } from 'ts-jest-mocker'

import { ValidationError } from '#global/domain/errors/ValidationError'
import { IdFaker } from '#global/domain/structures/fakers/IdFaker'
import { Id } from '#global/domain/structures/Id'
import { StoryAttemptNotFoundError } from '../../domain/errors/StoryAttemptNotFoundError'
import { StoryAttemptPositionConflictError } from '../../domain/errors/StoryAttemptPositionConflictError'
import { BlockAssembliesFaker } from '../../domain/entities/fakers/BlockAssembliesFaker'
import { BlockAssemblyQuestionsFaker } from '../../domain/entities/fakers/BlockAssemblyQuestionsFaker'
import { SelectionQuestionsFaker } from '../../domain/entities/fakers/SelectionQuestionsFaker'
import { StoryAttemptsFaker } from '../../domain/entities/fakers/StoryAttemptsFaker'
import { TextBlocksFaker } from '../../domain/entities/fakers/TextBlocksFaker'
import type {
  QuestionsRepository,
  StoryAttemptsRepository,
  TextBlocksRepository,
} from '../../interfaces'
import { SaveStoryAttemptBlockDraftUseCase } from '../SaveStoryAttemptBlockDraftUseCase'

describe('SaveStoryAttemptBlockDraftUseCase', () => {
  let attemptsRepository: Mock<StoryAttemptsRepository>
  let textBlocksRepository: Mock<TextBlocksRepository>
  let questionsRepository: Mock<QuestionsRepository>
  let useCase: SaveStoryAttemptBlockDraftUseCase
  const userId = IdFaker.fake().value
  const starId = IdFaker.fake().value
  const assembly = BlockAssembliesFaker.fakeDto()
  const request = { userId, starId, questionPosition: 3, assembly }
  const fakeAttempt = (dto = {}) =>
    StoryAttemptsFaker.fake({ userId, starId, continuationPosition: 3, ...dto })

  beforeEach(() => {
    attemptsRepository = mock<StoryAttemptsRepository>()
    textBlocksRepository = mock<TextBlocksRepository>()
    questionsRepository = mock<QuestionsRepository>()
    attemptsRepository.saveBlockDraft.mockResolvedValue(undefined)
    attemptsRepository.replace.mockResolvedValue(undefined)
    // Texts at 0-2, a block question at 3 and a selection question at 4.
    textBlocksRepository.findAllByStar.mockResolvedValue(TextBlocksFaker.fakeMany(3))
    questionsRepository.findAllByStar.mockResolvedValue([
      BlockAssemblyQuestionsFaker.fake(),
      SelectionQuestionsFaker.fake(),
    ])
    useCase = new SaveStoryAttemptBlockDraftUseCase(
      attemptsRepository,
      textBlocksRepository,
      questionsRepository,
    )
  })

  const expectNothingSaved = () => {
    expect(attemptsRepository.saveBlockDraft).not.toHaveBeenCalled()
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  }

  it('should save only the draft of the current block question', async () => {
    const attempt = fakeAttempt()
    attemptsRepository.findByUserAndStar.mockResolvedValue(attempt)

    await useCase.execute(request)

    expect(attemptsRepository.findByUserAndStar).toHaveBeenCalledWith(
      Id.create(userId),
      Id.create(starId),
    )
    expect(textBlocksRepository.findAllByStar).toHaveBeenCalledWith(Id.create(starId))
    expect(questionsRepository.findAllByStar).toHaveBeenCalledWith(Id.create(starId))
    expect(attemptsRepository.saveBlockDraft).toHaveBeenCalledTimes(1)
    const [savedAttempt, savedPosition, savedAssembly] =
      attemptsRepository.saveBlockDraft.mock.calls[0] ?? []
    expect(savedAttempt).toBe(attempt)
    expect(savedPosition?.value).toBe(3)
    expect(savedAssembly?.dto).toEqual(assembly)
    expect(attemptsRepository.replace).not.toHaveBeenCalled()
  })

  it('should throw when the account has no attempt in the star', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(null)

    await expect(useCase.execute(request)).rejects.toThrow(StoryAttemptNotFoundError)
    expectNothingSaved()
  })

  it.each([
    ['is not the current one', { continuationPosition: 3 }, 4],
    ['is not a block question', { continuationPosition: 4 }, 4],
    [
      'is already approved',
      { approvedAnswers: [{ questionPosition: 3, answer: { assembly } }] },
      3,
    ],
  ])('should refuse a question that %s', async (_, data, questionPosition) => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(fakeAttempt(data))

    await expect(useCase.execute({ ...request, questionPosition })).rejects.toThrow(
      StoryAttemptPositionConflictError,
    )
    expectNothingSaved()
  })

  it('should refuse an invalid assembly', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(fakeAttempt())

    await expect(
      useCase.execute({ ...request, assembly: { stacks: [[]] } }),
    ).rejects.toThrow(ValidationError)
    expectNothingSaved()
  })

  it('should name the invalid position', async () => {
    attemptsRepository.findByUserAndStar.mockResolvedValue(fakeAttempt())

    await expect(useCase.execute({ ...request, questionPosition: -1 })).rejects.toThrow(
      'Posição da questão',
    )
    expectNothingSaved()
  })
})
