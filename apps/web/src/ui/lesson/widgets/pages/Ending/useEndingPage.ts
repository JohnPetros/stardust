import { type RefObject, useEffect, useState } from 'react'

import type { AnimatedProgressBarRef } from '@/ui/global/widgets/components/AnimatedProgressBar/types'
import { useSleep } from '@/ui/global/hooks/useSleep'

const ANIMATION_DURATION_BETWEEN_TEXTS = 30 // seconds
const LAST_THANK_INDEX = 3

export function useEndingPage(
  progressBarRef: RefObject<AnimatedProgressBarRef | null>,
  hasClosingVideo: boolean,
) {
  const [activeThankIndex, setActiveThankIndex] = useState(0)
  const [isClosingVideoVisible, setIsClosingVideoVisible] = useState(hasClosingVideo)
  const { sleep } = useSleep()

  async function nextText() {
    setActiveThankIndex(activeThankIndex + 1)
    await sleep(100)
  }

  function handleClosingVideoExit() {
    setIsClosingVideoVisible(false)
  }

  function handleProgressBarAnimationEnd() {
    nextText()
  }

  function handleSkipTextButtonClick() {
    nextText()
  }

  // The thanks only start counting once the closing video is out of the way.
  useEffect(() => {
    if (isClosingVideoVisible) return

    progressBarRef.current?.fill(100, ANIMATION_DURATION_BETWEEN_TEXTS)
  }, [progressBarRef.current, isClosingVideoVisible])

  return {
    activeThankIndex,
    lastThankIndex: LAST_THANK_INDEX,
    isClosingVideoVisible,
    handleClosingVideoExit,
    handleProgressBarAnimationEnd,
    handleSkipTextButtonClick,
  }
}
