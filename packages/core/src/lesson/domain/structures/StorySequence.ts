import { ValidationError } from '#global/domain/errors/ValidationError'
import { Integer } from '#global/domain/structures/Integer'
import { Logical } from '#global/domain/structures/Logical'
import type { Question } from '../abstracts/Question'
import { StorySequenceItem } from './StorySequenceItem'
import type { TextBlock } from './TextBlock'

export class StorySequence {
  private constructor(readonly items: StorySequenceItem[]) {}

  static create(items: StorySequenceItem[]): StorySequence {
    const hasContinuousPositions = items.every(
      (item, index) => item.position.value === index,
    )

    if (!hasContinuousPositions) {
      throw new ValidationError([
        {
          name: 'Sequência da história',
          messages: ['As posições devem ser contínuas a partir de 0'],
        },
      ])
    }

    return new StorySequence([...items])
  }

  static createFromContent(
    textBlocks: TextBlock[],
    questions: Question[],
  ): StorySequence {
    const contents = [...textBlocks, ...questions]

    return StorySequence.create(
      contents.map((content, index) =>
        StorySequenceItem.create({ position: Integer.create(index), content }),
      ),
    )
  }

  getItem(position: Integer): StorySequenceItem {
    const item = this.items[position.value]

    if (!item) {
      throw new ValidationError([
        {
          name: 'Posição da história',
          messages: ['Posição fora da sequência da história'],
        },
      ])
    }

    return item
  }

  isQuestionAt(position: Integer): Logical {
    const item = this.items[position.value]

    return item ? item.isQuestion : Logical.createAsFalse()
  }

  get blocksCount(): Integer {
    return Integer.create(this.items.length, 'Contagem de blocos')
  }

  get questionsCount(): Integer {
    const questions = this.items.filter((item) => item.isQuestion.isTrue)

    return Integer.create(questions.length, 'Contagem de questões')
  }
}
