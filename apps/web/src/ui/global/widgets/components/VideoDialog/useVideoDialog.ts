import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'

export type VideoDialogState =
  | 'loading'
  | 'playing'
  | 'muted'
  | 'reduced'
  | 'ended'
  | 'error'

type Phase = Exclude<VideoDialogState, 'muted'>

export type Params = {
  isOpen: boolean
  isAudioDisabled: boolean
  isReducedMotion: boolean
  onEnded?: () => void
}

function toSeconds(time: number) {
  return Number.isFinite(time) ? time : 0
}

async function tryPlay(video: HTMLVideoElement) {
  try {
    await video.play()
    return true
  } catch {
    return false
  }
}

// Local to the video on screen: the application audio preference is never written.
function useVideoSound(
  videoRef: RefObject<HTMLVideoElement | null>,
  isAudioDisabled: boolean,
) {
  const [mutedChoice, setMutedChoice] = useState<boolean | null>(null)
  const isMuted = mutedChoice ?? isAudioDisabled

  function handleToggleSound() {
    if (videoRef.current) videoRef.current.muted = !isMuted
    setMutedChoice(!isMuted)
  }

  return { isMuted, setMutedChoice, handleToggleSound }
}

function useVideoProgress() {
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const syncProgress = useCallback((time: number, total: number) => {
    setCurrentTime(toSeconds(time))
    setDuration(toSeconds(total))
  }, [])

  return { currentTime, duration, syncProgress }
}

function useVideoPlayback(isMuted: boolean, onSoundBlocked: () => void) {
  // A playback attempt only applies its result while its session is the current one.
  const sessionRef = useRef(0)
  const [phase, setPhase] = useState<Phase>('loading')
  const [isPaused, setIsPaused] = useState(true)

  const stop = useCallback((nextPhase: Phase) => {
    sessionRef.current += 1
    setPhase(nextPhase)
    setIsPaused(true)
  }, [])

  async function play(video: HTMLVideoElement) {
    const session = sessionRef.current
    video.muted = isMuted
    let hasStarted = await tryPlay(video)

    if (!hasStarted && session === sessionRef.current) {
      video.muted = true
      onSoundBlocked()
      hasStarted = await tryPlay(video)
    }

    if (session !== sessionRef.current) return

    setPhase('playing')
    setIsPaused(!hasStarted)
  }

  function pause(video: HTMLVideoElement) {
    sessionRef.current += 1
    video.pause()
    setIsPaused(true)
  }

  return { phase, isPaused, setIsPaused, stop, play, pause }
}

type VideoDependencies = {
  videoRef: RefObject<HTMLVideoElement | null>
  playback: ReturnType<typeof useVideoPlayback>
  syncProgress: (time: number, total: number) => void
}

function useVideoControls({ videoRef, playback, syncProgress }: VideoDependencies) {
  function handleReplay() {
    const video = videoRef.current
    if (!video) return

    video.currentTime = 0
    syncProgress(0, video.duration)
    playback.play(video)
  }

  function handleTogglePlay() {
    const video = videoRef.current
    const { phase } = playback
    if (!video || phase === 'loading' || phase === 'error') return

    if (phase === 'ended') handleReplay()
    else if (phase === 'reduced' || video.paused) playback.play(video)
    else playback.pause(video)
  }

  return { handleTogglePlay, handleReplay }
}

type VideoEventsParams = VideoDependencies & {
  isMuted: boolean
  isReducedMotion: boolean
  onEnded?: () => void
}

function useVideoEvents({
  videoRef,
  playback,
  syncProgress,
  isMuted,
  isReducedMotion,
  onEnded,
}: VideoEventsParams) {
  // `canplay` fires again after seeks and rebuffering; only the first one starts the video.
  const isReadyRef = useRef(false)

  const resetReadiness = useCallback(() => {
    isReadyRef.current = false
  }, [])

  function handleCanPlay() {
    const video = videoRef.current
    if (!video || isReadyRef.current) return

    isReadyRef.current = true
    syncProgress(0, video.duration)

    if (isReducedMotion) {
      video.muted = isMuted
      playback.stop('reduced')
      return
    }

    playback.play(video)
  }

  function handleError() {
    playback.stop('error')
  }

  function handleEnded() {
    const total = videoRef.current?.duration ?? 0
    playback.stop('ended')
    syncProgress(total, total)
    onEnded?.()
  }

  function handleTimeUpdate() {
    const video = videoRef.current
    if (!video) return

    syncProgress(video.currentTime, video.duration)
    // Pauses made outside the dialog controls (media keys, OS) also emit `timeupdate`.
    playback.setIsPaused(video.paused)
  }

  return {
    resetReadiness,
    handleCanPlay,
    handleError,
    handleEnded,
    handleTimeUpdate,
  }
}

export function useVideoDialog({
  isOpen,
  isAudioDisabled,
  isReducedMotion,
  onEnded,
}: Params) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const { isMuted, setMutedChoice, handleToggleSound } = useVideoSound(
    videoRef,
    isAudioDisabled,
  )
  const { currentTime, duration, syncProgress } = useVideoProgress()
  const playback = useVideoPlayback(isMuted, () => setMutedChoice(true))
  const { handleTogglePlay, handleReplay } = useVideoControls({
    videoRef,
    playback,
    syncProgress,
  })
  const { resetReadiness, ...events } = useVideoEvents({
    videoRef,
    playback,
    syncProgress,
    isMuted,
    isReducedMotion,
    onEnded,
  })
  const { phase, isPaused, stop } = playback
  const state: VideoDialogState = phase === 'playing' && isMuted ? 'muted' : phase

  const restartLoading = useCallback(() => {
    resetReadiness()
    stop('loading')
    syncProgress(0, 0)
  }, [resetReadiness, stop, syncProgress])

  function handleRetry() {
    restartLoading()
    videoRef.current?.load()
  }

  useEffect(() => {
    if (!isOpen) return

    return () => {
      videoRef.current?.pause()
      setMutedChoice(null)
      restartLoading()
    }
  }, [isOpen, setMutedChoice, restartLoading])

  return {
    videoRef,
    state,
    isMuted,
    isPaused,
    currentTime,
    duration,
    ...events,
    handleTogglePlay,
    handleToggleSound,
    handleRetry,
    handleReplay,
  }
}
