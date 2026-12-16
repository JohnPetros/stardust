import * as RadioGroup from '@radix-ui/react-radio-group'

import { Icon } from '@/ui/global/widgets/components/Icon'
import type { OptionAppearance } from './useOption'

const CONTAINER_STYLES: Record<OptionAppearance, string> = {
  idle: 'bg-theme-surface ring-1 ring-theme-border hover:ring-theme-selection',
  locked: 'bg-theme-surface ring-1 ring-theme-border-quiet',
  selected: 'bg-theme-selection-surface ring-2 ring-theme-selection',
  correct: 'bg-theme-success-surface ring-2 ring-theme-success',
  incorrect: 'bg-theme-danger-surface ring-1 ring-theme-danger',
  approved: 'bg-theme-success-surface ring-1 ring-theme-success',
}

const MARKER_STYLES: Record<OptionAppearance, string> = {
  idle: 'border-theme-border',
  locked: 'border-theme-border',
  selected:
    'border-theme-selection bg-theme-selection shadow-[inset_0_0_0_4px_var(--theme-selection-surface)]',
  correct: 'border-theme-success bg-theme-success',
  incorrect: 'border-theme-danger bg-theme-danger',
  approved: 'border-theme-success bg-theme-success',
}

const STATUSES: Partial<Record<OptionAppearance, { text: string; color: string }>> = {
  incorrect: {
    text: 'Incorreta · a nave perdeu 1 de energia',
    color: 'text-theme-danger basis-full pl-[40px] md:basis-auto md:pl-0',
  },
  approved: { text: 'Resposta aprovada', color: 'text-theme-success ml-auto' },
}

export type Props = {
  label: string
  appearance: OptionAppearance
  isProse: boolean
  isDisabled: boolean
  isReadOnly: boolean
  onClick: () => void
}

export const OptionView = ({
  label,
  appearance,
  isProse,
  isDisabled,
  isReadOnly,
  onClick,
}: Props) => {
  const status = STATUSES[appearance]
  const isMuted =
    appearance === 'locked' ||
    appearance === 'incorrect' ||
    (isReadOnly && appearance !== 'approved')
  const hasCheckIcon = appearance === 'correct' || appearance === 'approved'
  const iconSize = isReadOnly ? 12 : 14

  return (
    <RadioGroup.Item value={label} disabled={isReadOnly} asChild>
      <button
        type='button'
        aria-disabled={isDisabled}
        onClick={onClick}
        className={`flex w-full flex-wrap items-center gap-y-[4px] rounded-theme text-left ring-inset hover:brightness-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-action ${isReadOnly ? 'min-h-[40px] gap-x-[12px] px-[12px] py-[4px]' : 'min-h-[56px] gap-x-[16px] p-[16px]'} ${isDisabled ? 'cursor-default' : 'cursor-pointer'} ${CONTAINER_STYLES[appearance]}`}
      >
        <span
          aria-hidden
          className={`flex shrink-0 items-center justify-center rounded-theme-full border-2 text-theme-canvas ${isReadOnly ? 'size-[20px]' : 'size-[24px]'} ${MARKER_STYLES[appearance]}`}
        >
          {hasCheckIcon && <Icon name='check' size={iconSize} weight='bold' />}
          {appearance === 'incorrect' && (
            <Icon name='close' size={iconSize} weight='bold' />
          )}
        </span>
        <span
          className={`min-w-0 flex-1 text-[14px] leading-[22px] ${isProse ? 'font-default' : 'font-code'} ${isMuted ? 'text-theme-text-secondary' : 'text-theme-text-primary'} ${appearance === 'approved' ? 'font-medium' : ''}`}
        >
          {label}
        </span>
        {status && (
          <span className={`text-[12px] font-medium leading-[16px] ${status.color}`}>
            {status.text}
          </span>
        )}
      </button>
    </RadioGroup.Item>
  )
}
