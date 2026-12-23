import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'
import { ValidationError } from '#global/domain/errors/ValidationError'
import { Image } from '#global/domain/structures/Image'
import { Logical } from '#global/domain/structures/Logical'
import { Text } from '#global/domain/structures/Text'
import type { UserAnswer } from '#global/domain/structures/UserAnswer'

import { Question } from '../abstracts/Question'
import { BlockActivity } from '../structures/BlockActivity'
import { BlockAssembly } from '../structures/BlockAssembly'
import { BlockScene } from '../structures/BlockScene'
import type {
  BlockAssemblyQuestionDto,
  BlockQuestionFeedbackDto,
} from './dtos/BlockAssemblyQuestionDto'

type BlockAssemblyQuestionProps = {
  activity: BlockActivity
  acceptedAssemblies: BlockAssembly[]
  scene: BlockScene | null
  feedback: BlockQuestionFeedbackDto
}

export class BlockAssemblyQuestion extends Question<BlockAssemblyQuestionProps> {
  static create(dto: BlockAssemblyQuestionDto): BlockAssemblyQuestion {
    const activity = BlockActivity.create(dto.activity)

    if (!Array.isArray(dto.acceptedAssemblies) || !dto.acceptedAssemblies.length) {
      BlockAssemblyQuestion.reject('deve ter ao menos uma solução aceita')
    }

    const acceptedAssemblies = dto.acceptedAssemblies.map((assembly) =>
      BlockAssembly.create(assembly),
    )

    if (
      acceptedAssemblies.some((assembly) => activity.isWithinLimits(assembly).isFalse)
    ) {
      BlockAssemblyQuestion.reject('tem solução com blocos fora do banco ou do limite')
    }

    const scene = dto.scene ? BlockScene.create(dto.scene) : null

    if (scene && scene.dto.reactions.length > 0) {
      BlockAssemblyQuestion.reject('não aceita reações na cena')
    }

    const { approved, incorrect } = dto.feedback ?? {}

    if (![approved, incorrect].every(BlockAssemblyQuestion.isFilled)) {
      BlockAssemblyQuestion.reject('as explicações de feedback não podem ser vazias')
    }

    return new BlockAssemblyQuestion(
      {
        type: 'block-assembly',
        stem: Text.create(dto.stem),
        picture: Image.create(dto.picture),
        activity,
        acceptedAssemblies,
        scene,
        feedback: { approved, incorrect },
      },
      dto.id,
    )
  }

  verifyUserAnswer(userAnswer: UserAnswer): Logical {
    const value = userAnswer.value as { assembly?: BlockAssemblyDto } | null

    if (!value?.assembly) return Logical.createAsFalse()

    const assembly = BlockAssembly.create(value.assembly)
    const isVerifiable = this.activity
      .isWithinLimits(assembly)
      .andNot(assembly.hasLooseBlocks)
    const isAccepted = this.props.acceptedAssemblies.some(
      (accepted) => accepted.isEquivalentTo(assembly).isTrue,
    )

    return isVerifiable.and(Logical.create(isAccepted))
  }

  getFeedbackFor(userAnswer: UserAnswer): string {
    return this.verifyUserAnswer(userAnswer).isTrue
      ? this.feedback.approved
      : this.feedback.incorrect
  }

  get activity(): BlockActivity {
    return this.props.activity
  }

  get scene(): BlockScene | null {
    return this.props.scene
  }

  get feedback(): BlockQuestionFeedbackDto {
    return { ...this.props.feedback }
  }

  get dto(): BlockAssemblyQuestionDto {
    return {
      id: this.id.value,
      type: 'block-assembly',
      stem: this.stem.value,
      picture: this.picture.value,
      activity: this.activity.dto,
      acceptedAssemblies: this.props.acceptedAssemblies.map((assembly) => assembly.dto),
      ...(this.scene ? { scene: this.scene.dto } : {}),
      feedback: this.feedback,
    }
  }

  private static isFilled(value: unknown): boolean {
    return typeof value === 'string' && value.trim().length > 0
  }

  private static reject(message: string): never {
    throw new ValidationError([{ name: 'Questão de montagem', messages: [message] }])
  }
}
