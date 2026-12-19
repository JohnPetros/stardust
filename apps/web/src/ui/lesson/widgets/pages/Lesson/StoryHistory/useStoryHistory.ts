import { useEffect, useRef, useState } from 'react'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { Question } from '@stardust/core/lesson/abstracts'
import type { StoryAttempt } from '@stardust/core/lesson/entities'
import type {
  StorySequence,
  StorySequenceItem,
  TextBlock,
} from '@stardust/core/lesson/structures'

import { getCurrentStoryItem } from '@/ui/lesson/stores/LessonStore/getCurrentStoryItem'

export type StoryHistoryEntry = {
  position: number
  textBlock: TextBlock | null
  question: Question | null
  /** Approved answer of a question block. */
  answer: UserAnswer | null
  isCurrent: boolean
}

type Params = {
  sequence: StorySequence | null
  attempt: StoryAttempt | null
  userAnswer: UserAnswer
}

/**
 * The current block closes the history only when it is a text block: the current question
 * is rendered apart, and so is the highlighted block, wherever it is.
 */
function getEntries(
  sequence: StorySequence,
  attempt: StoryAttempt,
  currentItem: StorySequenceItem | null,
): StoryHistoryEntry[] {
  const currentPosition = currentItem?.position.value ?? sequence.items.length
  const isCurrentListed = Boolean(currentItem?.textBlock)
  const highlightedItem = currentItem
    ? sequence.getHighlightedItem(currentItem.position)
    : null

  return sequence.items
    .slice(0, isCurrentListed ? currentPosition + 1 : currentPosition)
    .filter((item) => item !== highlightedItem)
    .map((item) => ({
      position: item.position.value,
      textBlock: item.textBlock,
      question: item.question,
      answer: item.question ? attempt.getApprovedAnswer(item.position) : null,
      isCurrent: item.position.value === currentPosition,
    }))
}

export function useStoryHistory({ sequence, attempt, userAnswer }: Params) {
  const endRef = useRef<HTMLDivElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const currentItem =
    sequence && attempt ? getCurrentStoryItem(sequence, attempt, userAnswer) : null
  const entries = sequence && attempt ? getEntries(sequence, attempt, currentItem) : []
  const currentPosition = currentItem?.position.value ?? entries.length
  const isQuestionCurrent = Boolean(currentItem?.question)

  useEffect(() => {
    // The history ends where the current position begins: a question goes to the top of
    // the view, a new block to the bottom of it.
    if (currentPosition === 0) return

    endRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: isQuestionCurrent ? 'start' : 'end',
    })
  }, [currentPosition, isQuestionCurrent])

  useEffect(() => {
    // The marker sits at the very top of the scroll area: once it leaves the view, blocks
    // are going out under the title.
    const marker = topRef.current
    if (!marker || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => {
      setIsScrolled(!entry.isIntersecting)
    })
    observer.observe(marker)

    return () => observer.disconnect()
  }, [])

  return {
    entries,
    endRef,
    topRef,
    isScrolled,
  }
}
