import { UserAnswer } from '@stardust/core/global/structures'
import type { OpenQuestion } from '@stardust/core/lesson/entities'

export type OpenQuestionBlock =
  | { key: string; type: 'text'; text: string }
  | { key: string; type: 'input'; index: number; answer: string; value: string }

export type OpenQuestionLine = {
  key: number
  indentation: number
  blocks: OpenQuestionBlock[]
}

type Params = {
  question: OpenQuestion
  isReadOnly: boolean
  answer?: UserAnswer
  userAnswer: UserAnswer
  setUserAnswer: (userAnswer: UserAnswer) => void
}

export function useOpenQuestion({
  question,
  isReadOnly,
  answer,
  userAnswer,
  setUserAnswer,
}: Params) {
  const answers = question.answers.items
  const value = isReadOnly ? answer?.value : userAnswer.value
  const userAnswers = answers.map((_, index) =>
    Array.isArray(value) ? String(value[index] ?? '') : '',
  )
  const isVerified = isReadOnly || userAnswer.isVerified.isTrue
  const isCorrect = isReadOnly || userAnswer.isCorrect.isTrue

  function getBlock(text: string, key: string): OpenQuestionBlock[] {
    if (!text.includes('input')) return [{ key, type: 'text', text }]

    const index = Math.max(0, Number(text.match(/(\d+)$/)?.[1] ?? 1) - 1)
    const expectedAnswer = answers[index]
    if (!expectedAnswer) return []

    return [
      { key, type: 'input', index, answer: expectedAnswer, value: userAnswers[index] },
    ]
  }

  const lines: OpenQuestionLine[] = question.codeLines.map((codeLine) => ({
    key: codeLine.number.value,
    indentation: codeLine.indentation.value,
    blocks: codeLine.texts.flatMap((text, textIndex) =>
      getBlock(text, `${codeLine.number.value}-${textIndex}`),
    ),
  }))

  function handleInputChange(inputValue: string, index: number) {
    if (isVerified) return

    const nextAnswers = userAnswers.map((current, currentIndex) =>
      currentIndex === index ? inputValue : current,
    )
    const isEmpty = nextAnswers.every((current) => current === '')

    setUserAnswer(UserAnswer.create(isEmpty ? null : nextAnswers))
  }

  return {
    lines,
    isVerified,
    isCorrect,
    handleInputChange,
  }
}
