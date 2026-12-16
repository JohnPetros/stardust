import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core'
import type { CSSProperties } from 'react'

import type { IconColor } from './IconColor'
import type { LabelBackground } from './LabelBackground'
import { StyledLabel } from './StyledLabel'

export type Props = {
  label: string
  marginLeft: number
  labelBackground: LabelBackground
  iconColor: IconColor
  isDisabled: boolean
  style?: CSSProperties
  attributes?: DraggableAttributes
  listeners?: DraggableSyntheticListeners
  itemRef?: (element: HTMLElement | null) => void
}

export const ItemView = ({
  label,
  marginLeft,
  labelBackground,
  iconColor,
  isDisabled,
  style,
  attributes,
  listeners,
  itemRef,
}: Props) => {
  // Sem arraste, o item é só texto: não entra na ordem do Tab nem é anunciado como botão.
  const dragProps = isDisabled ? {} : { ...attributes, ...listeners }

  return (
    <div
      ref={itemRef}
      style={style}
      className={isDisabled ? '[&>div]:cursor-default' : undefined}
      {...dragProps}
    >
      <StyledLabel background={labelBackground} iconColor={iconColor}>
        <span style={{ marginLeft }} className='block'>
          {label}
        </span>
      </StyledLabel>
    </div>
  )
}
