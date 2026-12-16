'use client'

import type { Question } from '@stardust/core/lesson/abstracts'
import type { TextBlock } from '@stardust/core/lesson/structures'
import { FileStorageFolderPath } from '@stardust/core/storage/structures'

import { useAuthContext } from '@/ui/auth/contexts/AuthContext'
import { useFileStorage } from '@/ui/global/hooks/useFileStorage'
import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { StoryBlockView } from './StoryBlockView'
import { useStoryBlock } from './useStoryBlock'

type Props = {
  textBlock?: TextBlock
  question?: Question
  audioFile?: string
  isHighlighted?: boolean
  isActive?: boolean
}

export const StoryBlock = ({
  textBlock,
  question,
  audioFile,
  isHighlighted = false,
  isActive = false,
}: Props) => {
  const { user } = useAuthContext()
  const { getSequenceSlice } = useLessonStore()
  const { sequence } = getSequenceSlice()
  const { picture, hasAudio, ...block } = useStoryBlock(textBlock ?? null, {
    question,
    sequence,
    student: user
      ? { name: user.avatar.name.value, image: user.avatar.image.value }
      : null,
  })
  const pictureUrl = useFileStorage(FileStorageFolderPath.createAsStory(), picture ?? '')

  return (
    <StoryBlockView
      {...block}
      pictureUrl={picture ? pictureUrl : null}
      audioFile={hasAudio ? audioFile : undefined}
      isActive={isActive}
      isHighlighted={isHighlighted}
    />
  )
}
