'use client'

import { useRef } from 'react'

import type { NavigationProvider } from '@stardust/core/global/interfaces'
import { FileStorageFolderPath } from '@stardust/core/storage/structures'

import type { AnimatedProgressBarRef } from '@/ui/global/widgets/components/AnimatedProgressBar/types'
import { useFileStorage } from '@/ui/global/hooks/useFileStorage'
import { EndingPageView } from './EndingPageView'
import { useEndingPage } from './useEndingPage'

type Props = {
  closingVideo: string | null
}

export const EndingPage = ({ closingVideo }: Props) => {
  const progressBarRef = useRef<AnimatedProgressBarRef | null>(null)
  const closingVideoPath = useFileStorage(
    FileStorageFolderPath.createAsVideosGalaxies(),
    closingVideo ?? '',
  )
  const videoUrl = closingVideo ? closingVideoPath : null
  const {
    activeThankIndex,
    lastThankIndex,
    isClosingVideoVisible,
    handleClosingVideoExit,
    handleProgressBarAnimationEnd,
    handleSkipTextButtonClick,
  } = useEndingPage(progressBarRef, videoUrl !== null)

  return (
    <EndingPageView
      progressBarRef={progressBarRef}
      activeThankIndex={activeThankIndex}
      lastThankIndex={lastThankIndex}
      videoUrl={videoUrl}
      isClosingVideoVisible={isClosingVideoVisible}
      navigationProvider={{} as NavigationProvider}
      onClosingVideoExit={handleClosingVideoExit}
      onProgressBarAnimationEnd={handleProgressBarAnimationEnd}
      onSkipTextButtonClick={handleSkipTextButtonClick}
    />
  )
}
