'use client'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { OpenQuestion as OpenQuestionEntity } from '@stardust/core/lesson/entities'

import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { OpenQuestionView } from './OpenQuestionView'
import { useOpenQuestion } from './useOpenQuestion'

type Props = {
  question: OpenQuestionEntity
  isReadOnly?: boolean
  answer?: UserAnswer
}

export const OpenQuestion = ({ question, isReadOnly = false, answer }: Props) => {
  const { getUserAnswerSlice } = useLessonStore()
  const { userAnswer, setUserAnswer } = getUserAnswerSlice()
  const { lines, isVerified, isCorrect, handleInputChange } = useOpenQuestion({
    question,
    isReadOnly,
    answer,
    userAnswer,
    setUserAnswer,
  })

  return (
    <OpenQuestionView
      lines={lines}
      isReadOnly={isReadOnly}
      isVerified={isVerified}
      isCorrect={isCorrect}
      onInputChange={handleInputChange}
    />
  )
}
