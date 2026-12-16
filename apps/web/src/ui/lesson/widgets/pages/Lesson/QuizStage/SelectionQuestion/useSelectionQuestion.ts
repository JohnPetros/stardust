import { useEffect, useState } from 'react'

import { UserAnswer } from '@stardust/core/global/structures'
import type { SelectionQuestion } from '@stardust/core/lesson/entities'

import type { OptionState } from './Option'

type Params = {
  question: SelectionQuestion
  isReadOnly: boolean
  answer?: UserAnswer
  userAnswer: UserAnswer
  setUserAnswer: (userAnswer: UserAnswer) => void
}

type SelectionOption = {
  label: string
  state: OptionState
  isDisabled: boolean
}

type AnswerableParams = {
  labels: string[]
  userAnswer: UserAnswer
  isApproved: boolean
  lockedLabels: string[]
}

function getVerification(userAnswer: UserAnswer, isReadOnly: boolean) {
  const isVerified = !isReadOnly && userAnswer.isVerified.isTrue
  const isCorrect = userAnswer.isCorrect.isTrue

  return {
    isApproved: isVerified && isCorrect,
    rejectedOption: isVerified && !isCorrect ? String(userAnswer.value) : null,
  }
}

function getReadOnlyOptions(labels: string[], answer?: UserAnswer): SelectionOption[] {
  return labels.map((label) => ({
    label,
    state: answer?.value === label ? 'approved' : 'idle',
    isDisabled: true,
  }))
}

function getAnswerableOptions({
  labels,
  userAnswer,
  isApproved,
  lockedLabels,
}: AnswerableParams): SelectionOption[] {
  const chosenState = isApproved ? 'correct' : 'selected'

  return labels.map((label) => {
    if (lockedLabels.includes(label)) {
      return { label, state: 'incorrect', isDisabled: true }
    }

    const state = userAnswer.value === label ? chosenState : 'idle'
    return { label, state, isDisabled: isApproved }
  })
}

export function useSelectionQuestion({
  question,
  isReadOnly,
  answer,
  userAnswer,
  setUserAnswer,
}: Params) {
  const [lockedOptions, setLockedOptions] = useState<string[]>([])
  const { isApproved, rejectedOption } = getVerification(userAnswer, isReadOnly)
  const lockedLabels =
    rejectedOption === null ? lockedOptions : [...lockedOptions, rejectedOption]

  useEffect(() => {
    if (rejectedOption === null) return

    setLockedOptions((options) =>
      options.includes(rejectedOption) ? options : [...options, rejectedOption],
    )
  }, [rejectedOption])

  const options = isReadOnly
    ? getReadOnlyOptions(question.options, answer)
    : getAnswerableOptions({
        labels: question.options,
        userAnswer,
        isApproved,
        lockedLabels,
      })
  const checkedOption = options.find(
    ({ state }) => state !== 'idle' && state !== 'incorrect',
  )

  function handleOptionSelect(label: string) {
    if (isReadOnly || isApproved || lockedLabels.includes(label)) return
    setUserAnswer(UserAnswer.create(label))
  }

  return {
    options,
    checkedOption: checkedOption?.label ?? null,
    handleOptionSelect,
  }
}
