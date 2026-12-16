'use client'

import { ItemView } from './ItemView'
import { useItem } from './useItem'

export type ItemProps = {
  id: number
  label: string
  isActive: boolean
  isReadOnly?: boolean
  isVerified?: boolean
  isCorrect?: boolean
}

export const Item = ({
  id,
  label,
  isActive,
  isReadOnly = false,
  isVerified = false,
  isCorrect = false,
}: ItemProps) => {
  const {
    isDisabled,
    marginLeft,
    iconColor,
    labelBackground,
    attributes,
    listeners,
    setNodeRef,
    style,
  } = useItem({ id, label, isActive, isReadOnly, isVerified, isCorrect })

  return (
    <ItemView
      label={label}
      marginLeft={marginLeft}
      labelBackground={labelBackground}
      iconColor={iconColor}
      isDisabled={isDisabled}
      style={style}
      attributes={attributes}
      listeners={listeners}
      itemRef={setNodeRef}
    />
  )
}
