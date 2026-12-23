import { Id } from '#global/domain/structures/Id'
import { Integer } from '#global/domain/structures/Integer'
import { SortableList } from '#global/domain/structures/SortableList'
import { Text } from '#global/domain/structures/Text'
import { UserAnswer } from '#global/domain/structures/UserAnswer'
import { StoryAttemptEnergyDepletedError } from '../../errors/StoryAttemptEnergyDepletedError'
import { StoryAttemptNotFinishedError } from '../../errors/StoryAttemptNotFinishedError'
import { StoryAttemptPositionConflictError } from '../../errors/StoryAttemptPositionConflictError'
import { StorySequence } from '../../structures/StorySequence'
import { BlockAssembliesFaker } from '../fakers/BlockAssembliesFaker'
import { BlockAssemblyQuestionsFaker } from '../fakers/BlockAssemblyQuestionsFaker'
import { BlockExecutionQuestionsFaker } from '../fakers/BlockExecutionQuestionsFaker'
import { SelectionQuestionsFaker } from '../fakers/SelectionQuestionsFaker'
import { StoryAttemptsFaker } from '../fakers/StoryAttemptsFaker'
import { TextBlocksFaker } from '../fakers/TextBlocksFaker'
import { StoryAttempt } from '../StoryAttempt'

const position = (value: number) => Integer.create(value)
const answer = UserAnswer.create('resposta')

describe('Story Attempt Entity', () => {
  // Texts at 0-2, questions at 3 and 4.
  const sequence = StorySequence.createFromContent(TextBlocksFaker.fakeMany(3), [
    SelectionQuestionsFaker.fake(),
    SelectionQuestionsFaker.fake(),
  ])

  it('should start with full energy and nothing passed or answered', () => {
    const userId = Id.create()
    const starId = Id.create()

    const attempt = StoryAttempt.createNew(userId, starId)

    expect(attempt.dto).toEqual({
      id: attempt.id.value,
      userId: userId.value,
      starId: starId.value,
      continuationPosition: 0,
      livesCount: 10,
      approvedAnswers: [],
      incorrectQuestionPositions: [],
      blockDrafts: [],
      version: 0,
    })
    expect(attempt.hasEnergy.isTrue).toBe(true)
  })

  it('should advance over texts up to the next question', () => {
    const attempt = StoryAttemptsFaker.fake()

    attempt.advance(position(3), sequence)

    expect(attempt.continuationPosition.value).toBe(3)
  })

  it('should not advance past a question that was not approved', () => {
    const attempt = StoryAttemptsFaker.fake()

    expect(() => attempt.advance(position(4), sequence)).toThrow(
      StoryAttemptPositionConflictError,
    )
    expect(attempt.continuationPosition.value).toBe(0)
  })

  it('should ignore an advance to a position already passed', () => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition: 3 })

    attempt.advance(position(2), sequence)
    attempt.advance(position(3), sequence)

    expect(attempt.continuationPosition.value).toBe(3)
  })

  it('should not advance beyond the end of the story', () => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition: 5 })

    expect(() => attempt.advance(position(6), sequence)).toThrow(
      StoryAttemptPositionConflictError,
    )
  })

  it('should take one energy for each wrong answer and mark the question once', () => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition: 3 })

    attempt.registerIncorrectAnswer(position(3), sequence)
    expect(attempt.livesCount.value).toBe(9)

    attempt.registerIncorrectAnswer(position(3), sequence)

    expect(attempt.livesCount.value).toBe(8)
    expect(attempt.dto.incorrectQuestionPositions).toEqual([3])
    expect(attempt.incorrectQuestionsCount.value).toBe(1)
    expect(attempt.continuationPosition.value).toBe(3)
  })

  it.each([
    ['a question ahead of the continuation', 3, 4],
    ['a text block', 2, 2],
  ])('should refuse answers for %s', (_, continuationPosition, questionPosition) => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition })

    expect(() =>
      attempt.registerIncorrectAnswer(position(questionPosition), sequence),
    ).toThrow(StoryAttemptPositionConflictError)
    expect(() =>
      attempt.registerApprovedAnswer(position(questionPosition), answer, sequence),
    ).toThrow(StoryAttemptPositionConflictError)
    expect(attempt.livesCount.value).toBe(10)
  })

  it('should refuse answers without energy and never go below zero', () => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition: 3, livesCount: 1 })
    attempt.registerIncorrectAnswer(position(3), sequence)

    expect(attempt.hasEnergy.isFalse).toBe(true)
    expect(() => attempt.registerIncorrectAnswer(position(3), sequence)).toThrow(
      StoryAttemptEnergyDepletedError,
    )
    expect(() => attempt.registerApprovedAnswer(position(3), answer, sequence)).toThrow(
      StoryAttemptEnergyDepletedError,
    )
    expect(attempt.livesCount.value).toBe(0)
  })

  it('should save the approved answer and move past the question', () => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition: 3 })

    attempt.registerApprovedAnswer(position(3), answer, sequence)

    expect(attempt.continuationPosition.value).toBe(4)
    expect(attempt.dto.approvedAnswers).toEqual([
      { questionPosition: 3, answer: 'resposta' },
    ])
    const approved = attempt.getApprovedAnswer(position(3))
    expect(approved?.value).toBe('resposta')
    expect(approved?.isCorrect.isTrue).toBe(true)
    expect(approved?.isVerified.isTrue).toBe(true)
    expect(attempt.getApprovedAnswer(position(4))).toBeNull()
  })

  it('should not change anything when an approval is repeated', () => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition: 3 })
    attempt.registerApprovedAnswer(position(3), answer, sequence)

    attempt.registerApprovedAnswer(position(3), UserAnswer.create('outra'), sequence)

    expect(attempt.continuationPosition.value).toBe(4)
    expect(attempt.dto.approvedAnswers).toEqual([
      { questionPosition: 3, answer: 'resposta' },
    ])
  })

  it('should serialize a sortable list as the original positions in the chosen order', () => {
    const list = SortableList.create(
      [2, 1].map((originalPosition) => ({
        originalPosition: position(originalPosition),
        label: Text.create(`item ${originalPosition}`),
      })),
      false,
    )

    expect(StoryAttempt.serializeAnswer(UserAnswer.create(list))).toEqual([2, 1])
    expect(StoryAttempt.serializeAnswer(UserAnswer.create(['a', 'b']))).toEqual([
      'a',
      'b',
    ])
  })

  it('should complete only at the end and count the questions answered wrong', () => {
    const attempt = StoryAttemptsFaker.fake({
      continuationPosition: 4,
      incorrectQuestionPositions: [3],
    })

    expect(() => attempt.complete(sequence)).toThrow(StoryAttemptNotFinishedError)

    attempt.registerApprovedAnswer(position(4), answer, sequence)
    const summary = attempt.complete(sequence)

    expect(summary.questionsCount.value).toBe(2)
    expect(summary.incorrectAnswersCount.value).toBe(1)
  })

  it.each([
    ['the continuation passes the end', { continuationPosition: 7 }],
    [
      'an approved answer is no longer on a question',
      { approvedAnswers: [{ questionPosition: 2, answer: 'a' }] },
    ],
    ['a wrong answer is no longer on a question', { incorrectQuestionPositions: [5] }],
  ])('should be beyond the story when %s', (_, dto) => {
    expect(StoryAttemptsFaker.fake(dto).isBeyond(sequence).isTrue).toBe(true)
  })

  it('should not be beyond a story that still holds its progress', () => {
    const attempt = StoryAttemptsFaker.fake({
      continuationPosition: 5,
      approvedAnswers: [{ questionPosition: 3, answer: 'a' }],
      incorrectQuestionPositions: [4],
    })

    expect(attempt.isBeyond(sequence).isFalse).toBe(true)
  })

  it('should count the passed blocks up to the size of the story', () => {
    expect(
      StoryAttemptsFaker.fake({ continuationPosition: 3 }).getPassedBlocksCount(sequence)
        .value,
    ).toBe(3)
    expect(
      StoryAttemptsFaker.fake({ continuationPosition: 7 }).getPassedBlocksCount(sequence)
        .value,
    ).toBe(5)
  })
})

describe('Story Attempt block drafts', () => {
  // Texts at 0-2, block questions at 3 and 4, a selection question at 5.
  const blocksSequence = StorySequence.createFromContent(TextBlocksFaker.fakeMany(3), [
    BlockAssemblyQuestionsFaker.fake(),
    BlockExecutionQuestionsFaker.fake(),
    SelectionQuestionsFaker.fake(),
  ])
  const assembly = BlockAssembliesFaker.fakeDto()

  it('should expose the draft of each question and serialize it', () => {
    const blockDrafts = [{ questionPosition: 3, assembly }]

    const attempt = StoryAttemptsFaker.fake({ blockDrafts })

    expect(attempt.getBlockDraft(position(3))?.dto).toEqual(assembly)
    expect(attempt.getBlockDraft(position(4))).toBeNull()
    expect(attempt.dto.blockDrafts).toEqual(blockDrafts)
  })

  it('should start without drafts when the data has none', () => {
    const dto = StoryAttemptsFaker.fakeDto({ blockDrafts: undefined })

    expect(StoryAttempt.create(dto).dto.blockDrafts).toEqual([])
  })

  it.each([3, 4])('should accept a draft of the current block question %d', (current) => {
    const attempt = StoryAttemptsFaker.fake({ continuationPosition: current })

    expect(() =>
      attempt.ensureCanSaveBlockDraft(position(current), blocksSequence),
    ).not.toThrow()
  })

  it.each<[string, number, number, number[]]>([
    ['is not the current position', 3, 4, []],
    ['is a text', 1, 1, []],
    ['is another kind of question', 5, 5, []],
    ['is past the story', 6, 6, []],
    ['is already approved', 3, 3, [3]],
  ])('should refuse a draft when the question %s', (_, current, target, approved) => {
    const attempt = StoryAttemptsFaker.fake({
      continuationPosition: current,
      approvedAnswers: approved.map((questionPosition) => ({
        questionPosition,
        answer: { assembly },
      })),
    })

    expect(() =>
      attempt.ensureCanSaveBlockDraft(position(target), blocksSequence),
    ).toThrow(StoryAttemptPositionConflictError)
  })

  it.each([{ assembly, outputs: ['10'], hasProgramError: false }, { assembly }])(
    'should keep only the assembly of a block answer',
    (value) => {
      expect(StoryAttempt.serializeAnswer(UserAnswer.create(value))).toStrictEqual({
        assembly,
      })
    },
  )

  it('should keep other answers as they are', () => {
    expect(StoryAttempt.serializeAnswer(UserAnswer.create(['a']))).toEqual(['a'])
    expect(StoryAttempt.serializeAnswer(UserAnswer.create(null))).toBeNull()
  })
})
