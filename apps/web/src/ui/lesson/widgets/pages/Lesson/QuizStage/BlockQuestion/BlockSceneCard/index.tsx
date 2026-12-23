'use client'

import { useReducedMotion } from 'motion/react'

import type { BlockScene } from '@stardust/core/lesson/structures'
import { FileStorageFolderPath } from '@stardust/core/storage/structures'

import { useFileStorage } from '@/ui/global/hooks/useFileStorage'
import { BlockSceneCardView } from './BlockSceneCardView'
import { useBlockSceneCard } from './useBlockSceneCard'

type Props = {
  scene: BlockScene
  runId: number
  outputs: string[]
  onStateChange: (state: 'ready' | 'reacting' | 'failed') => void
}

export const BlockSceneCard = ({ scene, runId, outputs, onStateChange }: Props) => {
  const { kind, file, description, caption } = scene.dto
  const folderUrl = useFileStorage(
    kind === 'lottie'
      ? FileStorageFolderPath.createAsLottiesStory()
      : FileStorageFolderPath.createAsStory(),
    '',
  )
  const isReducedMotion = Boolean(useReducedMotion())
  const card = useBlockSceneCard({
    scene,
    runId,
    outputs,
    isReducedMotion,
    onStateChange,
  })

  return (
    <BlockSceneCardView
      kind={kind}
      src={`${folderUrl}${card.image ?? file}`}
      description={description}
      caption={caption}
      status={card.status}
      value={card.value}
      loadKey={card.loadKey}
      animationRef={card.animationRef}
      onLoad={card.handleLoad}
      onLoadError={card.handleLoadError}
      onRetry={card.handleRetry}
    />
  )
}
