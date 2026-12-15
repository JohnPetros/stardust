'use client'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { SelectionQuestion as SelectionQuestionEntity } from '@stardust/core/lesson/entities'

import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { SelectionQuestionView } from './SelectionQuestionView'
import { useSelectionQuestion } from './useSelectionQuestion'

type Props = {
  question: SelectionQuestionEntity
  isReadOnly?: boolean
  answer?: UserAnswer
}

export const SelectionQuestion = ({ question, isReadOnly = false, answer }: Props) => {
  const { getUserAnswerSlice } = useLessonStore()
  const { userAnswer, setUserAnswer } = getUserAnswerSlice()
  const { options, checkedOption, handleOptionSelect } = useSelectionQuestion({
    question,
    isReadOnly,
    answer,
    userAnswer,
    setUserAnswer,
  })

  return (
    <SelectionQuestionView
      options={options}
      checkedOption={checkedOption}
      isReadOnly={isReadOnly}
      onOptionSelect={handleOptionSelect}
    />
  )
}
