import { type KeyboardEvent, useId, useRef } from 'react'

import type { CheckboxStyle } from './CheckboxStyle'

type Params = {
  isChecked: boolean
  isReadOnly: boolean
  isVerified: boolean
  isCorrect: boolean
  onCheck: () => void
}

export function useCheckbox({
  isChecked,
  isReadOnly,
  isVerified,
  isCorrect,
  onCheck,
}: Params) {
  const id = useId()
  const checkboxRef = useRef<HTMLButtonElement>(null)
  const isLocked = isReadOnly || isVerified

  function getStyle(): CheckboxStyle {
    if (!isChecked) return 'gray'
    if (!isVerified) return 'blue'
    return isCorrect ? 'green' : 'red'
  }

  function handleCheckedChange() {
    if (isLocked) return
    onCheck()
  }

  function handleKeydown({ key }: KeyboardEvent) {
    if (key === ' ') {
      checkboxRef.current?.click()
    }
  }

  return {
    id,
    checkboxRef,
    isLocked,
    style: getStyle(),
    handleCheckedChange,
    handleKeydown,
  }
}
