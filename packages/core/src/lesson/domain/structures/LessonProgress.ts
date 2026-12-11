import type { Quiz } from './Quiz'
import type { Story } from './Story'

type LessonProgressProps = {
  story: Story
  quiz: Quiz
}

export class LessonProgress {
  readonly story: Story
  readonly quiz: Quiz

  constructor(props: LessonProgressProps) {
    this.story = props.story
    this.quiz = props.quiz
  }

  static create(story: Story, quiz: Quiz) {
    return new LessonProgress({ quiz, story })
  }

  get value(): number {
    // A lesson may have no questions or no story: an empty part has no progress
    // to measure (0 / 0), so the other one takes the whole bar.
    const parts: number[] = []
    if (this.story.chunksCount > 0) parts.push(this.story.progress)
    if (this.quiz.questionsCount > 0) parts.push(this.quiz.progress)
    if (parts.length === 0) return 0

    const sum = parts.reduce((total, progress) => total + progress, 0)

    return (sum / parts.length) * 100
  }
}
