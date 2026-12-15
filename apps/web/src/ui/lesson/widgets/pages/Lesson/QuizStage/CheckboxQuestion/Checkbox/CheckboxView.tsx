import type { KeyboardEvent, RefObject } from 'react'
import { twMerge } from 'tailwind-merge'
import { Check } from '@phosphor-icons/react/dist/ssr'
import * as C from '@radix-ui/react-checkbox'

import { AnimatedLabel } from './AnimatedLabel'
import { AnimatedIndicator } from './AnimatedIndicator'
import { CHECKBOX_STYLES } from './checkbox-styles'
import type { CheckboxStyle } from './CheckboxStyle'

export type Props = {
  children: string
  id: string
  checkboxRef: RefObject<HTMLButtonElement | null>
  style: CheckboxStyle
  isChecked: boolean
  isLocked: boolean
  onCheckedChange: () => void
  onKeyDown: (event: KeyboardEvent) => void
}

export const CheckboxView = ({
  children,
  id,
  checkboxRef,
  style,
  isChecked,
  isLocked,
  onCheckedChange,
  onKeyDown,
}: Props) => {
  // Sem os gestos, o rótulo travado não reage ao ponteiro nem entra na ordem do Tab.
  const lockedProps = isLocked ? { whileHover: undefined, whileTap: undefined } : {}

  return (
    <AnimatedLabel
      role='checkbox'
      aria-checked={isChecked}
      aria-disabled={isLocked}
      aria-keyshortcuts='Space'
      htmlFor={id}
      onKeyDown={onKeyDown}
      checkboxStyle={style}
      {...lockedProps}
    >
      <C.Root
        ref={checkboxRef}
        id={id}
        checked={isChecked}
        disabled={isLocked}
        className={twMerge(
          'h-6 w-6 rounded-md border border-gray-100 bg-transparent',
          CHECKBOX_STYLES[style],
        )}
        onCheckedChange={onCheckedChange}
        tabIndex={-1}
        aria-hidden
      >
        <C.Indicator className='grid place-content-center'>
          <AnimatedIndicator>
            <Check
              className={twMerge('text-lg text-blue-300', CHECKBOX_STYLES[style])}
              weight='bold'
            />
          </AnimatedIndicator>
        </C.Indicator>
      </C.Root>
      {children}
    </AnimatedLabel>
  )
}
