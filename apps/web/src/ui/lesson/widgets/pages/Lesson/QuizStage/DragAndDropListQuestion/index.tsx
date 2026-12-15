'use client'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { DragAndDropListQuestion as DragAndDropListQuestionEntity } from '@stardust/core/lesson/entities'

import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { DragAndDropListQuestionView } from './DragAndDropListQuestionView'
import { useDragAndDropListQuestion } from './useDragAndDropListQuestion'

type Props = {
  question: DragAndDropListQuestionEntity
  isReadOnly?: boolean
  answer?: UserAnswer
}

export const DragAndDropListQuestion = ({
  question,
  isReadOnly = false,
  answer,
}: Props) => {
  const { getUserAnswerSlice } = useLessonStore()
  const { userAnswer, setUserAnswer } = getUserAnswerSlice()
  const {
    items,
    activeItem,
    isVerified,
    isCorrect,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  } = useDragAndDropListQuestion({
    question,
    isReadOnly,
    answer,
    userAnswer,
    setUserAnswer,
  })

  return (
    <DragAndDropListQuestionView
      items={items}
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
