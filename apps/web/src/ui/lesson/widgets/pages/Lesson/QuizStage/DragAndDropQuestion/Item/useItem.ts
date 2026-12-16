import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'

import { getItemWidth } from '../getItemWidth'

type Params = {
  index: number
  originalDropZoneIndex: number
  label: string
  isActive: boolean
  isInSlot: boolean
  isReadOnly: boolean
  isVerified: boolean
  isCorrect: boolean
}

export function useItem({
  index,
  originalDropZoneIndex,
  label,
  isActive,
  isInSlot,
  isReadOnly,
  isVerified,
  isCorrect,
}: Params) {
  const isDisabled = isReadOnly || isVerified
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: index,
    data: { originalDropZoneIndex, isInSlot },
    disabled: isDisabled,
  })

  function getTextColor() {
    if (!isVerified || !isInSlot) return 'text-gray-100'
    return isCorrect ? 'text-green-400' : 'text-red-700'
  }

  function getBorder() {
    if (isVerified && isInSlot) {
      return isCorrect ? 'border-green-400' : 'border-red-700'
    }
    if (isActive && isInSlot) return 'border-none bg-transparent p-0'
    if (isActive) return 'border-2 border-blue-300 text-blue-300 cursor-grab'
    return 'border-gray-10 p-1'
  }

  return {
    isDisabled,
    isPlaceholder: isDragging && !isInSlot,
    textColor: getTextColor(),
    border: getBorder(),
    attributes,
    listeners,
    setNodeRef,
    style: {
      transform: CSS.Transform.toString(transform),
      width: getItemWidth(label),
    },
  }
}
