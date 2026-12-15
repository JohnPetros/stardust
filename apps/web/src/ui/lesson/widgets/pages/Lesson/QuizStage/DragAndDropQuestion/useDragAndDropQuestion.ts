import { useEffect, useRef, useState } from 'react'

import { UserAnswer } from '@stardust/core/global/structures'
import { DragAndDropQuestion } from '@stardust/core/lesson/entities'
import {
  type DragAndDrop,
  type DraggableItem,
  DropZone,
} from '@stardust/core/lesson/structures'

export type DragAndDropBlock =
  | { key: string; type: 'text'; text: string }
  | { key: string; type: 'slot'; index: number; item: DraggableItem | null }

export type DragAndDropLine = {
  key: number
  indentation: number
  blocks: DragAndDropBlock[]
}

type Params = {
  question: DragAndDropQuestion
  isReadOnly: boolean
  answer?: UserAnswer
  userAnswer: UserAnswer
  setUserAnswer: (userAnswer: UserAnswer) => void
}

// Os índices das lacunas seguem a ordem de leitura do código, a mesma da resposta salva.
function getSlotIndexes(question: DragAndDropQuestion) {
  return question.codeLines.flatMap((line) =>
    line.texts.flatMap((_, textIndex) => {
      const key = DragAndDropQuestion.getDropZoneSlotKey(line, textIndex)
      const index = key ? question.dropZoneSlotsIndexes[key] : undefined
      return index ? [index] : []
    }),
  )
}

function placeSavedItems(question: DragAndDropQuestion, labels: string[]) {
  const slotIndexes = getSlotIndexes(question)

  return labels.reduce((dragAndDrop, label, position) => {
    const item = dragAndDrop.items.find(
      (item) => item.label.value === label && item.isDropped.isFalse,
    )
    const index = slotIndexes[position]
    if (!item || !index) return dragAndDrop

    const slot = DropZone.create({ index, type: 'slot', hasItem: false })
    return dragAndDrop.dragItem(item, slot)
  }, question.dragAndDrop)
}

function getLines(question: DragAndDropQuestion, dragAndDrop: DragAndDrop) {
  return question.codeLines.map((line): DragAndDropLine => {
    const blocks = line.texts.flatMap((text, textIndex): DragAndDropBlock[] => {
      const key = DragAndDropQuestion.getDropZoneSlotKey(line, textIndex)
      if (!key) return [{ key: `${line.number.value}-${textIndex}`, type: 'text', text }]

      const index = question.dropZoneSlotsIndexes[key]
      if (!index) return []

      const item = dragAndDrop.getItemByDropZone(index)
      return [{ key, type: 'slot', index, item }]
    })

    return { key: line.number.value, indentation: line.indentation.value, blocks }
  })
}

export function useDragAndDropQuestion({
  question,
  isReadOnly,
  answer,
  userAnswer,
  setUserAnswer,
}: Params) {
  const [arrangement, setArrangement] = useState(question.dragAndDrop)
  const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null)
  const wasVerifiedRef = useRef(false)
  const isVerified = isReadOnly || userAnswer.isVerified.isTrue
  const isCorrect = isReadOnly || userAnswer.isCorrect.isTrue
  const dragAndDrop = isReadOnly
    ? placeSavedItems(question, Array.isArray(answer?.value) ? answer.value : [])
    : arrangement

  // Só esvazia as lacunas quando uma resposta verificada é limpa ("Tentar novamente"):
  // um preenchimento incompleto também deixa a resposta vazia.
  useEffect(() => {
    if (isReadOnly) return

    if (userAnswer.isVerified.isTrue) {
      wasVerifiedRef.current = true
      return
    }

    if (wasVerifiedRef.current && userAnswer.isAnswered.isFalse) {
      setArrangement(question.dragAndDrop)
    }
    wasVerifiedRef.current = false
  }, [userAnswer, isReadOnly, question])

  function handleDragStart(itemIndex: number) {
    setActiveItemIndex(itemIndex)
  }

  function handleDragCancel() {
    setActiveItemIndex(null)
  }

  function handleDragEnd(itemIndex: number, dropZone: DropZone) {
    setActiveItemIndex(null)
    const item = dragAndDrop.getItemByIndex(itemIndex)
    if (isVerified || !item) return

    const nextArrangement = dragAndDrop.dragItem(item, dropZone)
    const userItems = getSlotIndexes(question).flatMap(
      (index) => nextArrangement.getItemByDropZone(index)?.label.value ?? [],
    )
    const isComplete = userItems.length === question.dropZoneSlotsCount.value

    setArrangement(nextArrangement)
    setUserAnswer(UserAnswer.create(isComplete ? userItems : null))
  }

  return {
    lines: getLines(question, dragAndDrop),
    bankItems: dragAndDrop.items,
    activeItem:
      activeItemIndex === null ? null : dragAndDrop.getItemByIndex(activeItemIndex),
    isVerified,
    isCorrect,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  }
}
