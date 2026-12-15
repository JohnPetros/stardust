import type { LessonState } from './types'
import { useZustandLessonStore } from '../zustand/useZustandLessonStore'
import { INITIAL_LESSON_STATE } from './constants'

export function useLessonStore() {
  return {
    getSequenceSlice() {
      const sequence = useZustandLessonStore((store) => store.state.sequence)
      const setSequence = useZustandLessonStore((store) => store.actions.setSequence)

      return {
        sequence,
        setSequence,
      }
    },

    getAttemptSlice() {
      const attempt = useZustandLessonStore((store) => store.state.attempt)
      const setAttempt = useZustandLessonStore((store) => store.actions.setAttempt)

      return {
        attempt,
        setAttempt,
      }
    },

    getUserAnswerSlice() {
      const userAnswer = useZustandLessonStore((store) => store.state.userAnswer)
      const setUserAnswer = useZustandLessonStore((store) => store.actions.setUserAnswer)

      return {
        userAnswer,
        setUserAnswer,
      }
    },

    resetStore() {
      return useZustandLessonStore.setState({ state: INITIAL_LESSON_STATE })
    },
  }
}

export const lessonStore = {
  getState() {
    return useZustandLessonStore.getState().state
  },
  setState(state: LessonState) {
    return useZustandLessonStore.setState({ state })
  },
}
