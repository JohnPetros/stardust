import { Entity } from '#global/domain/abstracts/Entity'
import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'
import { Id } from '#global/domain/structures/Id'
import { Integer } from '#global/domain/structures/Integer'
import { Logical } from '#global/domain/structures/Logical'
import { SortableList } from '#global/domain/structures/SortableList'
import { UserAnswer } from '#global/domain/structures/UserAnswer'
import { StoryAttemptEnergyDepletedError } from '../errors/StoryAttemptEnergyDepletedError'
import { StoryAttemptNotFinishedError } from '../errors/StoryAttemptNotFinishedError'
import { StoryAttemptPositionConflictError } from '../errors/StoryAttemptPositionConflictError'
import { BlockAssembly } from '../structures/BlockAssembly'
import type { StorySequence } from '../structures/StorySequence'
import type { StoryAttemptAnswerValue, StoryAttemptDto } from './dtos'

type ApprovedAnswer = {
  questionPosition: Integer
  answer: StoryAttemptAnswerValue
}

type BlockDraft = {
  questionPosition: Integer
  assembly: BlockAssembly
}

type StoryAttemptProps = {
  userId: Id
  starId: Id
  continuationPosition: Integer
  livesCount: Integer
  approvedAnswers: ApprovedAnswer[]
  incorrectQuestionPositions: Integer[]
  blockDrafts: BlockDraft[]
  version: Integer
}

type CompletionSummary = {
  questionsCount: Integer
  incorrectAnswersCount: Integer
}

export class StoryAttempt extends Entity<StoryAttemptProps> {
  static readonly INITIAL_LIVES_COUNT = 10

  static create(dto: StoryAttemptDto): StoryAttempt {
    return new StoryAttempt(
      {
        userId: Id.create(dto.userId),
        starId: Id.create(dto.starId),
        continuationPosition: Integer.create(
          dto.continuationPosition,
          'Posição de continuação',
        ),
        livesCount: Integer.create(dto.livesCount, 'Contagem de energia'),
        approvedAnswers: dto.approvedAnswers.map(({ questionPosition, answer }) => ({
          questionPosition: Integer.create(questionPosition, 'Posição da questão'),
          answer,
        })),
        incorrectQuestionPositions: dto.incorrectQuestionPositions.map((position) =>
          Integer.create(position, 'Posição da questão'),
        ),
        blockDrafts: (dto.blockDrafts ?? []).map(({ questionPosition, assembly }) => ({
          questionPosition: Integer.create(questionPosition, 'Posição da questão'),
          assembly: BlockAssembly.create(assembly),
        })),
        version: Integer.create(dto.version, 'Versão da tentativa'),
      },
      dto.id,
    )
  }

  static createNew(userId: Id, starId: Id): StoryAttempt {
    return StoryAttempt.create({
      userId: userId.value,
      starId: starId.value,
      continuationPosition: 0,
      livesCount: StoryAttempt.INITIAL_LIVES_COUNT,
      approvedAnswers: [],
      incorrectQuestionPositions: [],
      blockDrafts: [],
      version: 0,
    })
  }

  static serializeAnswer(answer: UserAnswer): StoryAttemptAnswerValue {
    const value = answer.value

    if (SortableList.isSoratableList(value)) {
      return value.items.map((item) => item.originalPosition.value)
    }

    // A block answer keeps only the assembly; the outputs of the run are not stored.
    if (StoryAttempt.isBlockAnswer(value)) return { assembly: value.assembly }

    return value as StoryAttemptAnswerValue
  }

  advance(position: Integer, sequence: StorySequence): void {
    if (position.isLessOrEqualTo(this.continuationPosition).isTrue) return

    if (position.isGreaterThan(sequence.blocksCount).isTrue) {
      throw new StoryAttemptPositionConflictError()
    }

    for (let index = this.continuationPosition.value; index < position.value; index++) {
      if (sequence.isQuestionAt(Integer.create(index)).isTrue) {
        throw new StoryAttemptPositionConflictError()
      }
    }

    this.props.continuationPosition = position
  }

  registerIncorrectAnswer(questionPosition: Integer, sequence: StorySequence): void {
    this.ensureCanAnswer(questionPosition, sequence)

    this.props.livesCount = this.livesCount.decrement()

    if (!this.hasIncorrectAnswerAt(questionPosition)) {
      this.props.incorrectQuestionPositions = [
        ...this.props.incorrectQuestionPositions,
        questionPosition,
      ]
    }
  }

  registerApprovedAnswer(
    questionPosition: Integer,
    answer: UserAnswer,
    sequence: StorySequence,
  ): void {
    if (this.getApprovedAnswer(questionPosition)) return

    this.ensureCanAnswer(questionPosition, sequence)

    this.props.approvedAnswers = [
      ...this.props.approvedAnswers,
      { questionPosition, answer: StoryAttempt.serializeAnswer(answer) },
    ]
    this.props.continuationPosition = questionPosition.increment()
  }

  complete(sequence: StorySequence): CompletionSummary {
    if (this.continuationPosition.isDifferentFrom(sequence.blocksCount).isTrue) {
      throw new StoryAttemptNotFinishedError()
    }

    return {
      questionsCount: sequence.questionsCount,
      incorrectAnswersCount: this.incorrectQuestionsCount,
    }
  }

  isBeyond(sequence: StorySequence): Logical {
    const answeredPositions = [
      ...this.props.approvedAnswers.map((approved) => approved.questionPosition),
      ...this.props.incorrectQuestionPositions,
    ]
    const hasMissingQuestion = answeredPositions.some(
      (position) => sequence.isQuestionAt(position).isFalse,
    )

    return this.continuationPosition
      .isGreaterThan(sequence.blocksCount)
      .or(Logical.create(hasMissingQuestion))
  }

  getApprovedAnswer(questionPosition: Integer): UserAnswer | null {
    const approved = this.props.approvedAnswers.find(
      (item) => item.questionPosition.isEqualTo(questionPosition).isTrue,
    )

    if (!approved) return null

    return UserAnswer.create(approved.answer).becomeVerified().becomeCorrect()
  }

  getBlockDraft(questionPosition: Integer): BlockAssembly | null {
    const draft = this.props.blockDrafts.find(
      (item) => item.questionPosition.isEqualTo(questionPosition).isTrue,
    )

    return draft?.assembly ?? null
  }

  ensureCanSaveBlockDraft(questionPosition: Integer, sequence: StorySequence): void {
    const isCurrentBlockQuestion =
      questionPosition.isEqualTo(this.continuationPosition).isTrue &&
      sequence.isQuestionAt(questionPosition).isTrue &&
      sequence.getItem(questionPosition).question?.type.startsWith('block-')

    if (!isCurrentBlockQuestion || this.getApprovedAnswer(questionPosition)) {
      throw new StoryAttemptPositionConflictError()
    }
  }

  getPassedBlocksCount(sequence: StorySequence): Integer {
    return this.continuationPosition.isGreaterThan(sequence.blocksCount).isTrue
      ? sequence.blocksCount
      : this.continuationPosition
  }

  get hasEnergy(): Logical {
    return this.livesCount.isZero.invertValue()
  }

  get livesCount(): Integer {
    return this.props.livesCount
  }

  get continuationPosition(): Integer {
    return this.props.continuationPosition
  }

  get incorrectQuestionsCount(): Integer {
    return Integer.create(this.props.incorrectQuestionPositions.length)
  }

  get version(): Integer {
    return this.props.version
  }

  get dto(): StoryAttemptDto {
    return {
      id: this.id.value,
      userId: this.props.userId.value,
      starId: this.props.starId.value,
      continuationPosition: this.continuationPosition.value,
      livesCount: this.livesCount.value,
      approvedAnswers: this.props.approvedAnswers.map((approved) => ({
        questionPosition: approved.questionPosition.value,
        answer: approved.answer,
      })),
      incorrectQuestionPositions: this.props.incorrectQuestionPositions.map(
        (position) => position.value,
      ),
      blockDrafts: this.props.blockDrafts.map((draft) => ({
        questionPosition: draft.questionPosition.value,
        assembly: draft.assembly.dto,
      })),
      version: this.version.value,
    }
  }

  private ensureCanAnswer(questionPosition: Integer, sequence: StorySequence): void {
    const isCurrentQuestion = questionPosition
      .isEqualTo(this.continuationPosition)
      .and(sequence.isQuestionAt(questionPosition))

    if (isCurrentQuestion.isFalse) throw new StoryAttemptPositionConflictError()
    if (this.hasEnergy.isFalse) throw new StoryAttemptEnergyDepletedError()
  }

  private static isBlockAnswer(value: unknown): value is { assembly: BlockAssemblyDto } {
    return typeof value === 'object' && value !== null && 'assembly' in value
  }

  private hasIncorrectAnswerAt(questionPosition: Integer): boolean {
    return this.props.incorrectQuestionPositions.some(
      (position) => position.isEqualTo(questionPosition).isTrue,
    )
  }
}
