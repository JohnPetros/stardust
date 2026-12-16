'use client'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { CheckboxQuestion as CheckboxQuestionEntity } from '@stardust/core/lesson/entities'

import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { CheckboxQuestionView } from './CheckboxQuestionView'
import { useCheckboxQuestion } from './useCheckboxQuestion'

type Props = {
  question: CheckboxQuestionEntity
  isReadOnly?: boolean
  answer?: UserAnswer
}

export const CheckboxQuestion = ({ question, isReadOnly = false, answer }: Props) => {
  const { getUserAnswerSlice } = useLessonStore()
  const { userAnswer, setUserAnswer } = getUserAnswerSlice()
  const { checkedOptions, isVerified, isCorrect, handleCheckboxChange } =
    useCheckboxQuestion({ isReadOnly, answer, userAnswer, setUserAnswer })

  return (
    <CheckboxQuestionView
      options={question.options}
      checkedOptions={checkedOptions}
      isReadOnly={isReadOnly}
      isVerified={isVerified}
      isCorrect={isCorrect}
      onCheckboxChange={handleCheckboxChange}
    />
  )
}
