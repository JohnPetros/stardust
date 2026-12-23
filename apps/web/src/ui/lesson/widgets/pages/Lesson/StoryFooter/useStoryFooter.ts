import { useEffect, useRef } from 'react'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { StorySequenceItem } from '@stardust/core/lesson/structures'

import { useEventListener } from '@/ui/global/hooks/useEventListener'

export type StoryFooterState = 'continue' | 'check' | 'disabled' | 'success' | 'danger'

// Enter already activates these elements, or belongs to the dialog holding them.
// The field editors of the blocks are mounted outside their workspace.
const OWN_ENTER_SELECTOR =
  'a[href], button, textarea, select, summary, [contenteditable="true"], [role="button"], [role="dialog"], [role="alertdialog"], [data-block-workspace], .blocklyWidgetDiv, .blocklyDropDownDiv'

type Params = {
  currentItem: StorySequenceItem | null
  userAnswer: UserAnswer
  isBusy: boolean
  onContinue: () => void
  onVerify: () => void
  onRetry: () => void
  playAudio: (fileName: string) => void
}

function isBlockQuestion(currentItem: StorySequenceItem | null) {
  return currentItem?.question?.type.startsWith('block-') ?? false
}

function getFooterState(
  currentItem: StorySequenceItem | null,
  userAnswer: UserAnswer,
): StoryFooterState {
  const question = currentItem?.question
  if (!question) return 'continue'

  if (userAnswer.isVerified.isFalse) {
    // A block question is verified by the action of its activity.
    const canCheck = userAnswer.isAnswered.isTrue && !isBlockQuestion(currentItem)
    return canCheck ? 'check' : 'disabled'
  }

  if (userAnswer.isCorrect.isTrue) return 'success'

  // The selection question locks the wrong option and waits for another choice.
  return question.type === 'selection' ? 'disabled' : 'danger'
}

// A focused alternative is not activated by Enter (the radio cancels it), so the key
// stays with the main action.
function isEnterTaken(event: KeyboardEvent) {
  const target = event.target
  if (!(target instanceof Element)) return event.defaultPrevented
  if (target.closest('[role="radio"]')) return false

  return event.defaultPrevented || Boolean(target.closest(OWN_ENTER_SELECTOR))
}

export function useStoryFooter({
  currentItem,
  userAnswer,
  isBusy,
  onContinue,
  onVerify,
  onRetry,
  playAudio,
}: Params) {
  const state = getFooterState(currentItem, userAnswer)
  const soundedAnswer = useRef<UserAnswer | null>(null)

  useEffect(() => {
    // Each verification makes a new answer; the context may re-render in between.
    if (userAnswer.isVerified.isFalse || soundedAnswer.current === userAnswer) return

    soundedAnswer.current = userAnswer
    playAudio(userAnswer.isCorrect.isTrue ? 'success.wav' : 'fail.wav')
  }, [userAnswer, playAudio])

  function handleAction() {
    if (isBusy) return

    const actions = {
      continue: onContinue,
      success: onContinue,
      check: onVerify,
      danger: onRetry,
      disabled: null,
    }
    actions[state]?.()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.repeat || isEnterTaken(event)) return

    handleAction()
  }

  useEventListener('keydown', handleKeyDown)

  return {
    state,
    isBlockQuestion: isBlockQuestion(currentItem),
    handleAction,
  }
}
