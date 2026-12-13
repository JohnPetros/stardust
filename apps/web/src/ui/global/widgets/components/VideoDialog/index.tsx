'use client'

import { useReducedMotion } from 'motion/react'

import { useAudioContext } from '@/ui/global/hooks/useAudioContext'
import { useVideoDialog } from './useVideoDialog'
import { type Props as VideoDialogViewProps, VideoDialogView } from './VideoDialogView'

export type VideoDialogProps = Pick<
  VideoDialogViewProps,
  | 'isOpen'
  | 'videoUrl'
  | 'header'
  | 'note'
  | 'skipLabel'
  | 'onSkip'
  | 'onClose'
  | 'errorPrimaryAction'
> & {
  onEnded?: () => void
}

export const VideoDialog = ({ onEnded, ...props }: VideoDialogProps) => {
  const { isAudioDisabled } = useAudioContext()
  const isReducedMotion = Boolean(useReducedMotion())
  const {
    videoRef,
    state,
    isMuted,
    isPaused,
    currentTime,
    duration,
    handleCanPlay,
    handleError,
    handleEnded,
    handleTimeUpdate,
    handleTogglePlay,
    handleToggleSound,
    handleRetry,
    handleReplay,
  } = useVideoDialog({
    isOpen: props.isOpen,
    isAudioDisabled,
    isReducedMotion,
    onEnded,
  })

  return (
    <VideoDialogView
      {...props}
      videoRef={videoRef}
      state={state}
      isMuted={isMuted}
      isPaused={isPaused}
      currentTime={currentTime}
      duration={duration}
      onCanPlay={handleCanPlay}
      onVideoError={handleError}
      onVideoEnded={handleEnded}
      onTimeUpdate={handleTimeUpdate}
      onTogglePlay={handleTogglePlay}
      onToggleSound={handleToggleSound}
      onRetry={handleRetry}
      onReplay={handleReplay}
    />
  )
}
