'use client'

import { useAudioContext } from '@/ui/global/hooks/useAudioContext'
import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { getCurrentStoryItem } from '@/ui/lesson/stores/LessonStore/getCurrentStoryItem'
import { StoryFooterView } from './StoryFooterView'
import { useStoryFooter } from './useStoryFooter'

type Props = {
  onContinue: () => void
  onVerify: () => void
  onRetry: () => void
  isBusy: boolean
  feedbackDetail?: string | null
}

export const StoryFooter = ({
  onContinue,
  onVerify,
  onRetry,
  isBusy,
  feedbackDetail = null,
}: Props) => {
  const { getSequenceSlice, getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { sequence } = getSequenceSlice()
  const { attempt } = getAttemptSlice()
  const { userAnswer } = getUserAnswerSlice()
  const { playAudio } = useAudioContext()
  const { state, isBlockQuestion, handleAction } = useStoryFooter({
    currentItem:
      sequence && attempt ? getCurrentStoryItem(sequence, attempt, userAnswer) : null,
    userAnswer,
    isBusy,
    onContinue,
    onVerify,
    onRetry,
    playAudio,
  })

  return (
    <StoryFooterView
      state={state}
      isBusy={isBusy}
      isBlockQuestion={isBlockQuestion}
      feedbackDetail={feedbackDetail}
      onAction={handleAction}
    />
  )
}
