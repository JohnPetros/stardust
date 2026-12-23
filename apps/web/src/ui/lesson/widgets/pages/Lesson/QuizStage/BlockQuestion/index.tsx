'use client'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { Question } from '@stardust/core/lesson/abstracts'

import { useLsp } from '@/ui/global/hooks/useLsp'
import { useSaveStoryAttemptBlockDraftAction } from '@/ui/lesson/hooks/useSaveStoryAttemptBlockDraftAction'
import { useLessonStore } from '@/ui/lesson/stores/LessonStore'
import { BlockQuestionView } from './BlockQuestionView'
import { useBlockQuestionWidget } from './useBlockQuestionWidget'

type Props = {
  question: Question
  isReadOnly?: boolean
  answer?: UserAnswer
  onVerify?: () => void
  onAttemptConflict?: () => Promise<void>
}

export const BlockQuestion = ({ isReadOnly = false, ...props }: Props) => {
  const { getSequenceSlice, getAttemptSlice, getUserAnswerSlice } = useLessonStore()
  const { lspProvider } = useLsp()
  const { saveBlockDraft } = useSaveStoryAttemptBlockDraftAction()
  const view = useBlockQuestionWidget({
    ...props,
    ...getSequenceSlice(),
    ...getAttemptSlice(),
    ...getUserAnswerSlice(),
    isReadOnly,
    lspProvider,
    saveBlockDraft,
  })

  return <BlockQuestionView {...view} />
}
