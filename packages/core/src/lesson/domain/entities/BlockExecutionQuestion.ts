import { ValidationError } from '#global/domain/errors/ValidationError'
import { Image } from '#global/domain/structures/Image'
import { List } from '#global/domain/structures/List'
import { Logical } from '#global/domain/structures/Logical'
import { Text } from '#global/domain/structures/Text'
import type { UserAnswer } from '#global/domain/structures/UserAnswer'

import { Question } from '../abstracts/Question'
import { BlockActivity } from '../structures/BlockActivity'
import { BlockAssembly } from '../structures/BlockAssembly'
import { BlockScene } from '../structures/BlockScene'
import type {
  BlockExecutionAnswerValue,
  BlockExecutionQuestionDto,
} from './dtos/BlockExecutionQuestionDto'

type BlockExecutionQuestionProps = {
  activity: BlockActivity
  inputs: string[]
  acceptedOutputs: List<string>[]
  scene: BlockScene | null
  feedback: BlockExecutionQuestionDto['feedback']
}

export class BlockExecutionQuestion extends Question<BlockExecutionQuestionProps> {
  static create(dto: BlockExecutionQuestionDto): BlockExecutionQuestion {
    const activity = BlockActivity.create(dto.activity)

    if (!BlockExecutionQuestion.isTextList(dto.inputs)) {
      BlockExecutionQuestion.reject('as entradas devem ser textos')
    }

    if (
      !Array.isArray(dto.acceptedOutputs) ||
      !dto.acceptedOutputs.length ||
      !dto.acceptedOutputs.every(BlockExecutionQuestion.isTextList)
    ) {
      BlockExecutionQuestion.reject('deve ter ao menos uma lista de saídas aceita')
    }

    const { approved, incorrect, programError } = dto.feedback ?? {}

    if (![approved, incorrect, programError].every(BlockExecutionQuestion.isFilled)) {
      BlockExecutionQuestion.reject('as explicações de feedback não podem ser vazias')
    }

    return new BlockExecutionQuestion(
      {
        type: 'block-execution',
        stem: Text.create(dto.stem),
        picture: Image.create(dto.picture),
        activity,
        inputs: [...dto.inputs],
        acceptedOutputs: dto.acceptedOutputs.map((outputs) => List.create([...outputs])),
        scene: dto.scene ? BlockScene.create(dto.scene) : null,
        feedback: { approved, incorrect, programError },
      },
      dto.id,
    )
  }

  verifyUserAnswer(userAnswer: UserAnswer): Logical {
    const value = userAnswer.value as Partial<BlockExecutionAnswerValue> | null

    if (!value?.assembly || !value.outputs || value.hasProgramError !== false) {
      return Logical.createAsFalse()
    }

    const assembly = BlockAssembly.create(value.assembly)
    const outputs = List.create(value.outputs)
    const isVerifiable = this.activity
      .isWithinLimits(assembly)
      .andNot(assembly.hasLooseBlocks)
    const isAccepted = this.props.acceptedOutputs.some(
      (accepted) => accepted.isStrictlyEqualTo(outputs).isTrue,
    )

    return isVerifiable.and(Logical.create(isAccepted))
  }

  getFeedbackFor(userAnswer: UserAnswer): string {
    if (this.verifyUserAnswer(userAnswer).isTrue) return this.feedback.approved

    const value = userAnswer.value as Partial<BlockExecutionAnswerValue> | null

    return value?.hasProgramError ? this.feedback.programError : this.feedback.incorrect
  }

  get activity(): BlockActivity {
    return this.props.activity
  }

  get inputs(): string[] {
    return [...this.props.inputs]
  }

  get scene(): BlockScene | null {
    return this.props.scene
  }

  get feedback(): BlockExecutionQuestionDto['feedback'] {
    return { ...this.props.feedback }
  }

  get dto(): BlockExecutionQuestionDto {
    return {
      id: this.id.value,
      type: 'block-execution',
      stem: this.stem.value,
      picture: this.picture.value,
      activity: this.activity.dto,
      inputs: this.inputs,
      acceptedOutputs: this.props.acceptedOutputs.map((outputs) => [...outputs.items]),
      ...(this.scene ? { scene: this.scene.dto } : {}),
      feedback: this.feedback,
    }
  }

  private static isTextList(value: unknown): boolean {
    return Array.isArray(value) && value.every((item) => typeof item === 'string')
  }

  private static isFilled(value: unknown): boolean {
    return typeof value === 'string' && value.trim().length > 0
  }

  private static reject(message: string): never {
    throw new ValidationError([{ name: 'Questão de execução', messages: [message] }])
  }
}
