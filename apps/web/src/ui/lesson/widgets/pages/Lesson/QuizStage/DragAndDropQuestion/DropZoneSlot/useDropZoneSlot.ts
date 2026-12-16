import { useDroppable } from '@dnd-kit/core'

type Params = {
  index: number
  hasItem: boolean
  isVerified: boolean
  isCorrect: boolean
}

export function useDropZoneSlot({ index, hasItem, isVerified, isCorrect }: Params) {
  const { setNodeRef } = useDroppable({ id: index, data: { type: 'slot', hasItem } })

  function getBorderColor() {
    if (!isVerified) return 'border-gray-100'
    return isCorrect ? 'border-green-400' : 'border-red-700'
  }

  return {
    borderColor: getBorderColor(),
    setNodeRef,
  }
}
