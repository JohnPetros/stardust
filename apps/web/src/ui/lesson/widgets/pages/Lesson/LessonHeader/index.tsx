'use client'

import { FileStorageFolderPath } from '@stardust/core/storage/structures'

import { useBreakpoint } from '@/ui/global/hooks/useBreakpoint'
import { useFileStorage } from '@/ui/global/hooks/useFileStorage'
import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { LessonHeaderView } from './LessonHeaderView'
import { useLessonHeader } from './useLessonHeader'

type Props = {
  planet: { name: string; image: string; concept: string | null } | null
  isBusy: boolean
  onLeave: () => void
  onRestart: () => void
}

export const LessonHeader = ({ planet, isBusy, onLeave, onRestart }: Props) => {
  const { getSequenceSlice, getAttemptSlice } = useLessonStore()
  const { sequence } = getSequenceSlice()
  const { attempt } = getAttemptSlice()
  const { progress, passedBlocksCount, blocksCount, livesCount } = useLessonHeader({
    sequence,
    attempt,
  })
  const { lg: isMobile } = useBreakpoint()
  const planetImageUrl = useFileStorage(
    FileStorageFolderPath.createAsImagesPlanets(),
    planet?.image ?? '',
  )

  return (
    <LessonHeaderView
      planet={planet ? { ...planet, image: planetImageUrl } : null}
      progress={progress}
      passedBlocksCount={passedBlocksCount}
      blocksCount={blocksCount}
      livesCount={livesCount}
      isMobile={isMobile}
      isBusy={isBusy}
      onLeave={onLeave}
      onRestart={onRestart}
    />
  )
}
