import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { StoryAttempt } from '@stardust/core/lesson/entities'
import type { StorySequence } from '@stardust/core/lesson/structures'
import type { LessonStore } from '../LessonStore/types'
import { INITIAL_LESSON_STATE } from '../LessonStore/constants'

export const useZustandLessonStore = create<LessonStore>()(
  immer((set) => {
    return {
      state: INITIAL_LESSON_STATE,
      actions: {
        setSequence(sequence: StorySequence | null) {
          return set(({ state }) => {
            state.sequence = sequence
          })
        },

        setAttempt(attempt: StoryAttempt | null) {
          return set(({ state }) => {
            state.attempt = attempt
          })
        },

        setUserAnswer(userAnswer: UserAnswer) {
          return set(({ state }) => {
            state.userAnswer = userAnswer
          })
        },

        resetStore() {
          return set(({ actions }) => ({
            state: INITIAL_LESSON_STATE,
            actions,
          }))
        },
      },
    }
  }),
)
