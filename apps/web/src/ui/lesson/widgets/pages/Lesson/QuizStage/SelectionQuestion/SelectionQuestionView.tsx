import * as RadioGroup from '@radix-ui/react-radio-group'

import { Option, type OptionState } from './Option'

export type Props = {
  options: { label: string; state: OptionState; isDisabled: boolean }[]
  checkedOption: string | null
  isReadOnly: boolean
  onOptionSelect: (label: string) => void
}

export const SelectionQuestionView = ({
  options,
  checkedOption,
  isReadOnly,
  onOptionSelect,
}: Props) => {
  return (
    <RadioGroup.Root
      aria-label='Alternativas'
      value={checkedOption ?? ''}
      className={`flex w-full flex-col ${isReadOnly ? 'gap-[8px]' : 'gap-[12px]'}`}
    >
      {options.map(({ label, state, isDisabled }) => (
        <Option
          key={label}
          label={label}
          state={state}
          isDisabled={isDisabled}
          isReadOnly={isReadOnly}
          onSelect={() => onOptionSelect(label)}
        />
      ))}
    </RadioGroup.Root>
  )
}
