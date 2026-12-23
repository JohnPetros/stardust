import { type RefObject, useEffect, useRef, useState } from 'react'

import type { BlockScene } from '@stardust/core/lesson/structures'

import type { AnimationRef } from '@/ui/global/widgets/components/Animation/types'

export type Params = {
  scene: BlockScene
  runId: number
  outputs: string[]
  isReducedMotion: boolean
  onStateChange: (state: 'ready' | 'reacting' | 'failed') => void
}

type Reactions = ReturnType<BlockScene['getReactions']>

/** Plays the reactions of a run one after the other. */
function useSceneReactions(params: Params, hasFailedRef: RefObject<boolean>) {
  const { scene, runId, outputs, isReducedMotion, onStateChange } = params
  const [status, setStatus] = useState<'idle' | 'reacting'>('idle')
  const [value, setValue] = useState<string | null>(null)
  const [image, setImage] = useState<string | null>(null)
  const animationRef = useRef<AnimationRef>(null)
  const generationRef = useRef(0)

  function apply({ reaction, value }: Reactions[number]) {
    if (reaction.showValue) setValue(value)
    if (reaction.image) setImage(reaction.image)
  }

  function showLastFrame(reactions: Reactions) {
    const last = reactions[reactions.length - 1]
    const shown = [...reactions].reverse().find(({ reaction }) => reaction.showValue)

    if (shown) setValue(shown.value)
    if (last.reaction.image) setImage(last.reaction.image)
    if (last.reaction.segment) animationRef.current?.goToFrame(last.reaction.segment[1])
  }

  async function play(reactions: Reactions, generation: number) {
    setStatus('reacting')
    onStateChange('reacting')

    for (const item of reactions) {
      apply(item)
      const segment = item.reaction.segment
      if (segment) await animationRef.current?.playSegment(...segment)
      if (generation !== generationRef.current) return
    }

    setStatus('idle')
    onStateChange('ready')
  }

  // A new run starts the scene over.
  useEffect(() => {
    if (runId === 0) return

    generationRef.current += 1
    setStatus('idle')
    if (status === 'reacting') onStateChange('ready')
    setValue(null)
    setImage(null)
    animationRef.current?.goToFrame(0)
  }, [runId])

  useEffect(() => {
    const reactions = scene.getReactions(outputs)
    // A scene that did not load plays nothing, so it keeps the verification waiting.
    if (reactions.length === 0 || hasFailedRef.current) return

    generationRef.current += 1
    if (isReducedMotion) showLastFrame(reactions)
    else void play(reactions, generationRef.current)
  }, [outputs])

  useEffect(
    () => () => {
      generationRef.current += 1
    },
    [],
  )

  return { status, value, image, animationRef }
}

export function useBlockSceneCard(params: Params) {
  const { onStateChange } = params
  const [hasFailed, setHasFailed] = useState(false)
  const [loadKey, setLoadKey] = useState(0)
  const hasFailedRef = useRef(false)
  const reactions = useSceneReactions(params, hasFailedRef)

  function handleLoad() {
    hasFailedRef.current = false
    setHasFailed(false)
    onStateChange('ready')
  }

  function handleLoadError() {
    hasFailedRef.current = true
    setHasFailed(true)
    onStateChange('failed')
  }

  function handleRetry() {
    setHasFailed(false)
    setLoadKey((current) => current + 1)
  }

  return {
    status: hasFailed ? ('failed' as const) : reactions.status,
    value: reactions.value,
    image: reactions.image,
    animationRef: reactions.animationRef,
    loadKey,
    handleLoad,
    handleLoadError,
    handleRetry,
  }
}
