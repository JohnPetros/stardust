import type { InputBackground } from './InputBackground'

type Params = {
  answer: string
  isVerified: boolean
  isCorrect: boolean
}

export function useInput({ answer, isVerified, isCorrect }: Params) {
  const width = `${2.8 + answer.length}ch`

  function getBackground(): InputBackground {
    if (!isVerified) return 'gray'
    return isCorrect ? 'green' : 'red'
  }

  return {
    width,
    background: getBackground(),
  }
}
