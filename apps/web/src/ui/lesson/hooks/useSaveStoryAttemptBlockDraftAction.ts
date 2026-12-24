import { useCallback, useState } from 'react'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import { Id, Integer } from '@stardust/core/global/structures'
import { BlockAssembly } from '@stardust/core/lesson/structures'

import { useRestContext } from '@/ui/global/hooks/useRestContext'

export function useSaveStoryAttemptBlockDraftAction() {
  const { lessonService } = useRestContext()
  const [isSavingBlockDraft, setIsSavingBlockDraft] = useState(false)

  const saveBlockDraft = useCallback(
    async (
      starId: string,
      questionPosition: number,
      assembly: BlockAssemblyDto,
    ): Promise<'saved' | 'conflict'> => {
      setIsSavingBlockDraft(true)

      try {
        const response = await lessonService.saveStoryAttemptBlockDraft(
          Id.create(starId),
          Integer.create(questionPosition),
          BlockAssembly.create(assembly),
        )

        // The attempt moved on: the caller reads it again instead of showing an error.
        if (response.statusCode === HTTP_STATUS_CODE.conflict) return 'conflict'
        if (response.isFailure) response.throwError()

        return 'saved'
      } finally {
        setIsSavingBlockDraft(false)
      }
    },
    [lessonService],
  )

  return { saveBlockDraft, isSavingBlockDraft }
}
