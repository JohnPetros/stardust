import type { ReactNode } from 'react'
import { twMerge } from 'tailwind-merge'

export type Props = {
  children?: ReactNode
  hasItem: boolean
  borderColor: string
  slotRef?: (element: HTMLElement | null) => void
}

export const DropZoneSlotView = ({ children, hasItem, borderColor, slotRef }: Props) => {
  return (
    <div
      ref={slotRef}
      className={twMerge(
        'min-w-4 grid h-10 place-content-center rounded-md border border-gray-100 bg-green-900 text-blue-300',
        hasItem ? 'px-0' : 'px-6',
        borderColor,
      )}
    >
      {children}
    </div>
  )
}
