'use client'

import type { ComponentProps } from 'react'

import { InputView } from './InputView'
import { useInput } from './useInput'

export type InputProps = {
  answer: string
  isReadOnly?: boolean
  isVerified?: boolean
  isCorrect?: boolean
} & ComponentProps<'input'>

export const Input = ({
  answer,
  isReadOnly = false,
  isVerified = false,
  isCorrect = false,
  ...inputProps
}: InputProps) => {
  const { background, width } = useInput({ answer, isVerified, isCorrect })

  return (
    <InputView
      {...inputProps}
      background={background}
      width={width}
      maxLength={answer.length}
      readOnly={isReadOnly || isVerified}
    />
  )
}
