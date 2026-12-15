import { UserAnswer } from '@stardust/core/global/structures'

type Params = {
  isReadOnly: boolean
  answer?: UserAnswer
  userAnswer: UserAnswer
  setUserAnswer: (userAnswer: UserAnswer) => void
}

export function useCheckboxQuestion({
  isReadOnly,
  answer,
  userAnswer,
  setUserAnswer,
}: Params) {
  const value = isReadOnly ? answer?.value : userAnswer.value
  const checkedOptions = Array.isArray(value) ? (value as string[]) : []
  const isVerified = isReadOnly || userAnswer.isVerified.isTrue
  const isCorrect = isReadOnly || userAnswer.isCorrect.isTrue

  function handleCheckboxChange(option: string) {
    if (isVerified) return

    const options = checkedOptions.includes(option)
      ? checkedOptions.filter((checkedOption) => checkedOption !== option)
      : [...checkedOptions, option]

    setUserAnswer(UserAnswer.create(options.length > 0 ? options : null))
  }

  return {
    checkedOptions,
    isVerified,
    isCorrect,
    handleCheckboxChange,
  }
}
