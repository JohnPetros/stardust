import { UserAnswer } from '@stardust/core/global/structures'

import type { LessonState } from '../types/LessonState'

export const INITIAL_LESSON_STATE: LessonState = {
  sequence: null,
  attempt: null,
  userAnswer: UserAnswer.create(),
}
