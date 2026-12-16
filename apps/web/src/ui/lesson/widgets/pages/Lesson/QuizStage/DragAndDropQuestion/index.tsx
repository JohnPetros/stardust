'use client'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { DragAndDropQuestion as DragAndDropQuestionEntity } from '@stardust/core/lesson/entities'

import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { DragAndDropQuestionView } from './DragAndDropQuestionView'
import { useDragAndDropQuestion } from './useDragAndDropQuestion'

type Props = {
  question: DragAndDropQuestionEntity
  isReadOnly?: boolean
  answer?: UserAnswer
}

export const DragAndDropQuestion = ({ question, isReadOnly = false, answer }: Props) => {
  const { getUserAnswerSlice } = useLessonStore()
  const { userAnswer, setUserAnswer } = getUserAnswerSlice()
  const {
    lines,
    bankItems,
    activeItem,
    isVerified,
    isCorrect,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  } = useDragAndDropQuestion({
    question,
    isReadOnly,
    answer,
    userAnswer,
    setUserAnswer,
  })

  return (
    <DragAndDropQuestionView
      lines={lines}
      bankItems={bankItems}
      activeItem={activeItem}
      isReadOnly={isReadOnly}
      isVerified={isVerified}
      isCorrect={isCorrect}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    />
  )
}
