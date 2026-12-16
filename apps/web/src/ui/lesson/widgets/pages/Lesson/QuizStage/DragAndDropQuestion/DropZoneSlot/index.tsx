'use client'

import type { DraggableItem } from '@stardust/core/lesson/structures'

import { getItemWidth } from '../getItemWidth'
import { Item } from '../Item'
import { DropZoneSlotView } from './DropZoneSlotView'
import { useDropZoneSlot } from './useDropZoneSlot'

type Props = {
  index: number
  item: DraggableItem | null
  isReadOnly?: boolean
  isVerified?: boolean
  isCorrect?: boolean
}

export const DropZoneSlot = ({
  index,
  item,
  isReadOnly = false,
  isVerified = false,
  isCorrect = false,
}: Props) => {
  const { borderColor, setNodeRef } = useDropZoneSlot({
    index,
    hasItem: Boolean(item),
    isVerified,
    isCorrect,
  })

  return (
    <DropZoneSlotView
      hasItem={Boolean(item)}
      borderColor={borderColor}
      slotRef={setNodeRef}
    >
      {item && (
        <Item
          index={item.index.value}
          label={item.label.value}
          originalDropZoneIndex={item.originalDropZoneIndex.value}
          isInSlot={true}
          isActive={false}
          width={getItemWidth(item.label.value)}
          isReadOnly={isReadOnly}
          isVerified={isVerified}
          isCorrect={isCorrect}
        />
      )}
    </DropZoneSlotView>
  )
}
