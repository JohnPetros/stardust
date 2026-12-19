'use client'

import { useReducedMotion } from 'motion/react'

import type { TextBlock } from '@stardust/core/lesson/structures'
import { FileStorageFolderPath } from '@stardust/core/storage/structures'

import { useFileStorage } from '@/ui/global/hooks/useFileStorage'
import { StoryLottieView } from './StoryLottieView'
import { useStoryLottie } from './useStoryLottie'

type Props = {
  textBlock: TextBlock
  isHighlighted?: boolean
  transitionName?: string
}

export const StoryLottie = ({
  textBlock,
  isHighlighted = false,
  transitionName,
}: Props) => {
  const isReducedMotion = Boolean(useReducedMotion())
  const src = useFileStorage(
    FileStorageFolderPath.createAsLottiesStory(),
    textBlock.lottie?.fileName.value ?? '',
  )
  const { handleLoad, handleLoadError, handleRetry, handleDescriptionScroll, ...lottie } =
    useStoryLottie({ isHighlighted, isReducedMotion })

  return (
    <StoryLottieView
      {...lottie}
      src={src}
      description={textBlock.content}
      caption={textBlock.lottie?.caption?.value}
      isHighlighted={isHighlighted}
      transitionName={transitionName}
      onLoad={handleLoad}
      onLoadError={handleLoadError}
      onRetry={handleRetry}
      onDescriptionScroll={handleDescriptionScroll}
    />
  )
}
