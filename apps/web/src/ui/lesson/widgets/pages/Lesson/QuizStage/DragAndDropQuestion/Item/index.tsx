'use client'

import { ItemView } from './ItemView'
import { useItem } from './useItem'

type Props = {
  index: number
  originalDropZoneIndex: number
  label: string
  isActive: boolean
  width: string
  isInSlot?: boolean
  isReadOnly?: boolean
  isVerified?: boolean
  isCorrect?: boolean
}

export const Item = ({
  index,
  originalDropZoneIndex,
  label,
  isActive,
  isInSlot = false,
  isReadOnly = false,
  isVerified = false,
  isCorrect = false,
}: Props) => {
  const {
    isDisabled,
    isPlaceholder,
    textColor,
    border,
    attributes,
    listeners,
    setNodeRef,
    style,
  } = useItem({
    index,
    originalDropZoneIndex,
    label,
    isActive,
    isInSlot,
    isReadOnly,
    isVerified,
    isCorrect,
  })

  return (
    <ItemView
      label={label}
      isDisabled={isDisabled}
      isPlaceholder={isPlaceholder}
      textColor={textColor}
      border={border}
      style={style}
      attributes={attributes}
      listeners={listeners}
      itemRef={setNodeRef}
    />
  )
}
