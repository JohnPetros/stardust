import type { UserAnswer } from '@stardust/core/global/structures'
import type { StoryAttempt } from '@stardust/core/lesson/entities'
import type { StorySequence } from '@stardust/core/lesson/structures'

export type LessonState = {
  sequence: StorySequence | null
  attempt: StoryAttempt | null
  userAnswer: UserAnswer
}
