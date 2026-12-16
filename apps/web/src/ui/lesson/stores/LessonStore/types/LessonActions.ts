import type { UserAnswer } from '@stardust/core/global/structures'
import type { StoryAttempt } from '@stardust/core/lesson/entities'
import type { StorySequence } from '@stardust/core/lesson/structures'

export type LessonActions = {
  setSequence: (sequence: StorySequence | null) => void
  setAttempt: (attempt: StoryAttempt | null) => void
  setUserAnswer: (userAnswer: UserAnswer) => void
  resetStore: () => void
}
