import { useState } from 'react'

import { Integer, SortableList, UserAnswer } from '@stardust/core/global/structures'
import type { DragAndDropListQuestion } from '@stardust/core/lesson/entities'

type Params = {
  question: DragAndDropListQuestion
  isReadOnly: boolean
  answer?: UserAnswer
  userAnswer: UserAnswer
  setUserAnswer: (userAnswer: UserAnswer) => void
}

export type DragAndDropListItem = {
  id: number
  label: string
}

export function useDragAndDropListQuestion({
  question,
  isReadOnly,
  answer,
  userAnswer,
  setUserAnswer,
}: Params) {
  const [activeItemId, setActiveItemId] = useState<number | null>(null)
  const isVerified = isReadOnly || userAnswer.isVerified.isTrue
  const isCorrect = isReadOnly || userAnswer.isCorrect.isTrue
  const sortableList = getSortableList()

  const items: DragAndDropListItem[] = sortableList.items.map((item) => ({
    id: item.originalPosition.value,
    label: item.label.value,
  }))
  const activeItem = items.find((item) => item.id === activeItemId) ?? null

  // A resposta aprovada chega como as posições originais dos itens, na ordem salva.
  function getSortableList() {
    const value: unknown = isReadOnly ? answer?.value : userAnswer.value
    if (SortableList.isSoratableList(value)) return value
    if (!isReadOnly || !Array.isArray(value)) return question.sortableList

    const savedItems = value.flatMap((position) =>
      question.sortableList.items.filter(
        (item) => item.originalPosition.value === position,
      ),
    )

    return SortableList.create(savedItems, false)
  }

  function handleDragStart(itemId: number) {
    setActiveItemId(itemId)
  }

  function handleDragCancel() {
    setActiveItemId(null)
  }

  function handleDragEnd(fromPosition: number, toPosition: number) {
    setActiveItemId(null)
    if (isVerified) return

    const movedList = sortableList.moveItem(
      Integer.create(fromPosition),
      Integer.create(toPosition),
    )
    setUserAnswer(UserAnswer.create(movedList))
  }

  return {
    items,
    activeItem,
    isVerified,
    isCorrect,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  }
}
