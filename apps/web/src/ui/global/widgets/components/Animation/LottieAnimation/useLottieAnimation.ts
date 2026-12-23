'use client'

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import type { LottieRef } from 'lottie-react'

import { AppError } from '@stardust/core/global/errors'

import type { AnimationName, AnimationProps, AnimationRef } from '../types'
import type { AnimationSpeed } from '../types/AnimationSpeed'
import { LOTTIE_PATHS } from './lotties'

const lottieDataCache = new Map<string, unknown>()

type StaticFrame = NonNullable<AnimationProps['staticFrame']>

export type Params = {
  ref?: Ref<AnimationRef>
  lottieRef: LottieRef
  name?: AnimationName
  src?: string
  hasLoop: boolean
  isStatic: boolean
  staticFrame?: StaticFrame
  onLoad?: () => void
  onLoadError?: () => void
}

function hasLayers(animationData: unknown) {
  return Array.isArray((animationData as { layers?: unknown } | null)?.layers)
}

async function loadLottieData(
  lottieUrl: string,
  signal: AbortSignal,
  setLottieData: (lottieData: unknown) => void,
  onLoadError?: () => void,
) {
  try {
    const response = await fetch(lottieUrl, { signal })

    if (!response.ok) {
      throw new AppError(`Failed to load animation data: ${lottieUrl}`)
    }

    const animationData = await response.json()

    if (!hasLayers(animationData)) {
      throw new AppError(`Invalid animation data: ${lottieUrl}`)
    }

    lottieDataCache.set(lottieUrl, animationData)
    setLottieData(animationData)
  } catch {
    if (!signal.aborted) {
      setLottieData(null)
      onLoadError?.()
    }
  }
}

function useLottieData(lottieUrl: string, onLoadError?: () => void) {
  const [lottieData, setLottieData] = useState<unknown>(
    () => lottieDataCache.get(lottieUrl) ?? null,
  )

  useEffect(() => {
    const cachedLottieData = lottieDataCache.get(lottieUrl)

    if (cachedLottieData) {
      setLottieData(cachedLottieData)
      return
    }

    const abortController = new AbortController()

    setLottieData(null)
    void loadLottieData(lottieUrl, abortController.signal, setLottieData, onLoadError)

    return () => {
      abortController.abort()
    }
  }, [lottieUrl])

  return lottieData
}

function useLottieControls(lottieRef: LottieRef) {
  const restart = useCallback(() => {
    lottieRef.current?.goToAndPlay(0)
  }, [lottieRef.current?.goToAndPlay])

  const stopAt = useCallback(
    (second: number) => {
      lottieRef.current?.goToAndStop(second * 100, true)
    },
    [lottieRef.current?.goToAndStop],
  )

  const setSpeed = useCallback(
    (speed: AnimationSpeed) => {
      const speeds: Record<AnimationSpeed, number> = {
        '0.5x': 0.5,
        '1x': 1,
        '1.5x': 1.5,
        '2x': 2,
      }

      lottieRef.current?.setSpeed(speeds[speed])
    },
    [lottieRef.current?.setSpeed],
  )

  return { restart, stopAt, setSpeed }
}

function useLottieFrames(lottieRef: LottieRef) {
  const pendingRef = useRef(new Set<() => void>())

  const settlePending = useCallback(() => {
    for (const settle of [...pendingRef.current]) settle()
  }, [])

  useEffect(() => settlePending, [settlePending])

  const playSegment = useCallback(
    (from: number, to: number) => {
      const lottie = lottieRef.current
      const animation = lottie?.animationItem
      // A new segment ends the one still playing.
      settlePending()
      if (!lottie || !animation) return Promise.resolve()

      return new Promise<void>((resolve) => {
        function settle() {
          pendingRef.current.delete(settle)
          animation?.removeEventListener('complete', settle)
          resolve()
        }

        pendingRef.current.add(settle)
        animation.loop = false
        animation.addEventListener('complete', settle)
        lottie.playSegments([from, to], true)
      })
    },
    [lottieRef, settlePending],
  )

  const goToFrame = useCallback(
    (frame: number) => {
      settlePending()
      // After a segment, frame numbers would be relative to it.
      lottieRef.current?.animationItem?.resetSegments(true)
      lottieRef.current?.goToAndStop(frame, true)
    },
    [lottieRef, settlePending],
  )

  return { playSegment, goToFrame }
}

function useLoadNotification(lottieData: unknown, onLoad?: () => void) {
  const hasNotified = useRef(false)

  useEffect(() => {
    if (!lottieData || hasNotified.current) return

    hasNotified.current = true
    onLoad?.()
  }, [lottieData, onLoad])
}

function useStaticFrame(
  lottieRef: LottieRef,
  lottieData: unknown,
  isStatic: boolean,
  staticFrame: StaticFrame,
) {
  const applyStaticFrame = useCallback(() => {
    if (!isStatic) return

    if (staticFrame === 'first') {
      lottieRef.current?.goToAndStop(0, true)
      return
    }

    const framesCount = lottieRef.current?.getDuration(true)

    if (framesCount) {
      lottieRef.current?.goToAndStop(framesCount - 1, true)
    }
  }, [isStatic, staticFrame, lottieRef])

  useEffect(() => {
    if (lottieData) applyStaticFrame()
  }, [lottieData, applyStaticFrame])

  return applyStaticFrame
}

export function useLottieAnimation({
  ref,
  lottieRef,
  name,
  src,
  hasLoop,
  isStatic,
  staticFrame = 'first',
  onLoad,
  onLoadError,
}: Params) {
  const [windowWidth, setWindowWidth] = useState(0)
  // AnimationProps guarantees that `name` is given whenever `src` is not
  const lottieData = useLottieData(
    src ?? LOTTIE_PATHS[name as AnimationName],
    onLoadError,
  )
  const { restart, stopAt, setSpeed } = useLottieControls(lottieRef)
  const { playSegment, goToFrame } = useLottieFrames(lottieRef)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setWindowWidth(window.innerWidth)
    }
  }, [])

  useLoadNotification(lottieData, onLoad)
  const handleDomLoaded = useStaticFrame(lottieRef, lottieData, isStatic, staticFrame)

  useImperativeHandle(ref, () => {
    return {
      stopAt,
      setSpeed,
      restart,
      playSegment,
      goToFrame,
    }
  }, [stopAt, setSpeed, restart, playSegment, goToFrame])

  return {
    lottieData,
    windowWidth,
    shouldAutoplay: !isStatic,
    shouldLoop: isStatic ? false : hasLoop,
    stopAt,
    setSpeed,
    restart,
    playSegment,
    goToFrame,
    handleDomLoaded,
  }
}
