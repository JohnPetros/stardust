import { useCallback, useEffect, useRef, useState } from 'react'

const LOAD_ERROR_MESSAGE = 'Não foi possível carregar a animação'

export type StoryLottieStatus = 'loading' | 'ready' | 'error'

type Params = {
  isHighlighted: boolean
  isReducedMotion: boolean
}

/** Tells whether the description of the failure panel is cut by its box. */
function useDescriptionOverflow(isMeasurable: boolean) {
  const descriptionRef = useRef<HTMLParagraphElement>(null)
  const [isDescriptionScrollable, setIsDescriptionScrollable] = useState(false)
  const [hasTextBelow, setHasTextBelow] = useState(false)

  const measureDescription = useCallback(() => {
    const description = descriptionRef.current
    if (!description) return

    // Sizes are rounded to whole pixels, so one pixel of difference cuts no text.
    const hiddenHeight = description.scrollHeight - description.clientHeight
    setIsDescriptionScrollable(hiddenHeight > 1)
    setHasTextBelow(hiddenHeight - description.scrollTop > 1)
  }, [])

  useEffect(() => {
    const description = descriptionRef.current

    if (!isMeasurable || !description) {
      setIsDescriptionScrollable(false)
      setHasTextBelow(false)
      return
    }

    measureDescription()
    const observer = new ResizeObserver(measureDescription)
    observer.observe(description)

    return () => observer.disconnect()
  }, [isMeasurable, measureDescription])

  return {
    descriptionRef,
    isDescriptionScrollable,
    hasTextBelow,
    handleDescriptionScroll: measureDescription,
  }
}

export function useStoryLottie({ isHighlighted, isReducedMotion }: Params) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<StoryLottieStatus>('loading')
  const [loadKey, setLoadKey] = useState(0)
  const description = useDescriptionOverflow(status === 'error')

  function handleLoad() {
    setStatus('ready')
  }

  function handleLoadError() {
    setStatus('error')
  }

  function handleRetry() {
    setStatus('loading')
    setLoadKey((key) => key + 1)
    // The retry button leaves the screen, so the focus stays on the box it was in.
    boxRef.current?.focus()
  }

  return {
    ...description,
    status,
    loadKey,
    isStatic: !isHighlighted || isReducedMotion,
    boxRef,
    announcement: status === 'error' ? LOAD_ERROR_MESSAGE : '',
    handleLoad,
    handleLoadError,
    handleRetry,
  }
}
