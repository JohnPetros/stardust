import type { Integer } from '#global/domain/structures/Integer'
import { Logical } from '#global/domain/structures/Logical'
import { Question } from '../abstracts/Question'
import type { TextBlock } from './TextBlock'

type StorySequenceItemProps = {
  position: Integer
  content: TextBlock | Question
  isHighlighted: Logical
}

type StorySequenceItemData = {
  position: Integer
  content: TextBlock | Question
  isHighlighted?: boolean
}

export class StorySequenceItem {
  readonly position: Integer
  readonly isHighlighted: Logical
  private readonly content: TextBlock | Question

  private constructor(props: StorySequenceItemProps) {
    this.position = props.position
    this.content = props.content
    this.isHighlighted = props.isHighlighted
  }

  static create(data: StorySequenceItemData): StorySequenceItem {
    return new StorySequenceItem({
      position: data.position,
      content: data.content,
      isHighlighted: Logical.create(data.isHighlighted ?? false, 'Item em destaque'),
    })
  }

  get isQuestion(): Logical {
    return Logical.create(this.content instanceof Question)
  }

  get textBlock(): TextBlock | null {
    return this.content instanceof Question ? null : this.content
  }

  get question(): Question | null {
    return this.content instanceof Question ? this.content : null
  }
}
