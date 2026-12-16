'use client'

import { CheckboxView } from './CheckboxView'
import { useCheckbox } from './useCheckbox'

type Props = {
  children: string
  isChecked: boolean
  isReadOnly?: boolean
  isVerified?: boolean
  isCorrect?: boolean
  onCheck: () => void
}

export const Checkbox = ({
  children,
  isChecked,
  isReadOnly = false,
  isVerified = false,
  isCorrect = false,
  onCheck,
}: Props) => {
  const { id, checkboxRef, isLocked, style, handleCheckedChange, handleKeydown } =
    useCheckbox({ isChecked, isReadOnly, isVerified, isCorrect, onCheck })

  return (
    <CheckboxView
      id={id}
      checkboxRef={checkboxRef}
      style={style}
      isChecked={isChecked}
      isLocked={isLocked}
      onCheckedChange={handleCheckedChange}
      onKeyDown={handleKeydown}
    >
      {children}
    </CheckboxView>
  )
}
