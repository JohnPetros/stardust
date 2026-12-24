'use client'

import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { getCurrentStoryItem } from '@/ui/lesson/stores/LessonStore/getCurrentStoryItem'
import { CurrentQuestion } from './CurrentQuestion'

type Props = {
  onVerify?: () => void
  onAttemptConflict?: () => Promise<void>
}

export const StoryQuestion = ({ onVerify, onAttemptConflict }: Props) => {
  const { getSequenceSlice, getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { sequence } = getSequenceSlice()
  const { attempt } = getAttemptSlice()
  const { userAnswer } = getUserAnswerSlice()
  if (!sequence || !attempt) return null

  const currentItem = getCurrentStoryItem(sequence, attempt, userAnswer)
  if (!currentItem?.question) return null

  // A new block, or a restart after the energy is over, discards the widget state.
  const key = `${currentItem.position.value}-${attempt.hasEnergy.isTrue}`

  return (
    <CurrentQuestion
      key={key}
      question={currentItem.question}
      onVerify={onVerify}
      onAttemptConflict={onAttemptConflict}
    />
  )
}
