'use client'

import { OptionView } from './OptionView'
import { type OptionState, useOption } from './useOption'

export type { OptionState }

type Props = {
  label: string
  state: OptionState
  isDisabled: boolean
  isReadOnly?: boolean
  onSelect: () => void
}

export const Option = ({
  label,
  state,
  isDisabled,
  isReadOnly = false,
  onSelect,
}: Props) => {
  const { appearance, isProse, handleSelect } = useOption({
    label,
    state,
    isDisabled,
    onSelect,
  })

  return (
    <OptionView
      label={label}
      appearance={appearance}
      isProse={isProse}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      onClick={handleSelect}
    />
  )
}
