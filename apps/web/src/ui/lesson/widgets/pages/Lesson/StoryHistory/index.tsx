'use client'

import { useAuthContext } from '@/ui/auth/contexts/AuthContext'
import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { StoryHistoryView } from './StoryHistoryView'
import { useStoryHistory } from './useStoryHistory'

type Props = {
  hasHeading?: boolean
  starName: string
  starNumber: number
  audioFiles: Record<string, boolean>
}

export const StoryHistory = ({
  hasHeading = true,
  starName,
  starNumber,
  audioFiles,
}: Props) => {
  const { user } = useAuthContext()
  const { getSequenceSlice, getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { sequence } = getSequenceSlice()
  const { attempt } = getAttemptSlice()
  const { userAnswer } = getUserAnswerSlice()
  const { entries, endRef, topRef, isScrolled } = useStoryHistory({
    sequence,
    attempt,
    userAnswer,
  })

  return (
    <StoryHistoryView
      hasHeading={hasHeading}
      starName={starName}
      starNumber={starNumber}
      entries={entries}
      audioFiles={audioFiles}
      student={
        user ? { name: user.avatar.name.value, image: user.avatar.image.value } : null
      }
      endRef={endRef}
      topRef={topRef}
      isScrolled={isScrolled}
    />
  )
}
