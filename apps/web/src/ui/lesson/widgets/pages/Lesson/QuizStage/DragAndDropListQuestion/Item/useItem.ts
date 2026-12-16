import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import { Integer, Text } from '@stardust/core/global/structures'

import type { IconColor } from './IconColor'
import type { LabelBackground } from './LabelBackground'

type Params = {
  id: number
  label: string
  isActive: boolean
  isReadOnly: boolean
  isVerified: boolean
  isCorrect: boolean
}

export function useItem({
  id,
  label,
  isActive,
  isReadOnly,
  isVerified,
  isCorrect,
}: Params) {
  const isDisabled = isReadOnly || isVerified
  const { isDragging, attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id, disabled: isDisabled })
  const marginLeft = Text.create(label ?? '')
    .countCharacters('\t')
    .multiply(Integer.create(12)).value

  function getIconColor(): IconColor {
    if (isActive) return 'blue'
    if (!isVerified) return 'gray'
    return isCorrect ? 'green' : 'red'
  }

  function getLabelBackground(): LabelBackground {
    if (isDragging) return 'transparent'
    return getIconColor()
  }

  return {
    isDisabled,
    marginLeft,
    iconColor: getIconColor(),
    labelBackground: getLabelBackground(),
    attributes,
    listeners,
    setNodeRef,
    style: { transform: CSS.Transform.toString(transform), transition },
  }
}
