import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core'
import type { CSSProperties } from 'react'
import { twMerge } from 'tailwind-merge'

export type Props = {
  label: string
  isDisabled: boolean
  isPlaceholder: boolean
  textColor: string
  border: string
  style?: CSSProperties
  attributes?: DraggableAttributes
  listeners?: DraggableSyntheticListeners
  itemRef?: (element: HTMLElement | null) => void
}

export const ItemView = ({
  label,
  isDisabled,
  isPlaceholder,
  textColor,
  border,
  style,
  attributes,
  listeners,
  itemRef,
}: Props) => {
  if (isPlaceholder) {
    return (
      <div
        style={{ width: style?.width }}
        className='h-10 rounded-md border-2 border-dashed border-gray-100 bg-transparent text-gray-100'
      />
    )
  }

  // Sem arraste, o item é só texto: não entra na ordem do Tab nem é anunciado como botão.
  const dragProps = isDisabled ? {} : { ...attributes, ...listeners }

  return (
    <div
      ref={itemRef}
      style={style}
      {...dragProps}
      className={twMerge(
        'flex h-10 w-full cursor-grab items-center justify-center border rounded-md bg-purple-700 font-code',
        border,
        textColor,
        isDisabled && 'cursor-default',
      )}
    >
      {label}
    </div>
  )
}
