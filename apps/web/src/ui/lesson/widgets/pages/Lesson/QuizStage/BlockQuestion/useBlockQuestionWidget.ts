import type { UserAnswer } from '@stardust/core/global/structures'
import { Integer } from '@stardust/core/global/structures'
import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import type { LspProvider } from '@stardust/core/global/interfaces'
import type { Question } from '@stardust/core/lesson/abstracts'
import type {
  BlockAssemblyQuestion,
  BlockExecutionQuestion,
} from '@stardust/core/lesson/entities'
import type { StoryAttempt } from '@stardust/core/lesson/entities'
import { BlockAssembly, type StorySequence } from '@stardust/core/lesson/structures'

import { getCurrentStoryItem } from '@/ui/lesson/stores/LessonStore/getCurrentStoryItem'
import type { BlockWorkspaceProps } from '@/ui/lesson/widgets/components/BlockWorkspace'
import { useBlockQuestion } from './useBlockQuestion'

export type Params = {
  question: Question
  isReadOnly: boolean
  /** The approved answer of a question of the history. */
  answer?: UserAnswer
  sequence: StorySequence | null
  attempt: StoryAttempt | null
  userAnswer: UserAnswer
  lspProvider: LspProvider
  saveBlockDraft: (
    starId: string,
    position: number,
    assembly: BlockAssemblyDto,
  ) => Promise<'saved' | 'conflict'>
  setUserAnswer: (answer: UserAnswer) => void
  onVerify?: () => void
  onAttemptConflict?: () => Promise<void>
}

/** Where the question is and where its assembly starts, for the page and the history. */
function getSource({ sequence, attempt, userAnswer, isReadOnly, answer }: Params) {
  const currentItem =
    sequence && attempt ? getCurrentStoryItem(sequence, attempt, userAnswer) : null
  const position = currentItem?.position.value ?? 0
  const approved = answer?.value as { assembly: BlockAssembly['dto'] } | undefined
  const draft =
    isReadOnly && approved
      ? BlockAssembly.create(approved.assembly)
      : (attempt?.getBlockDraft(Integer.create(position)) ?? null)

  return {
    position,
    draft,
    starId: attempt?.dto.starId ?? '',
    userAnswer: (isReadOnly && answer) || userAnswer,
  }
}

function getWorkspaceProps(
  block: ReturnType<typeof useBlockQuestion>,
  question: BlockAssemblyQuestion | BlockExecutionQuestion,
  isReadOnly: boolean,
): BlockWorkspaceProps {
  return {
    ...block,
    kind: isReadOnly ? 'history' : 'question',
    mode: question.type === 'block-execution' ? 'run' : 'assemble',
    activity: question.activity,
    onAssemblyChange: block.handleAssemblyChange,
    onCanvasFailure: block.handleCanvasFailure,
    onRun: block.handleRun,
    onVerify: block.handleVerify,
    onRestore: block.handleRestore,
    onRestoreConfirm: block.handleRestoreConfirm,
    onSaveRetry: block.handleSaveRetry,
  }
}

/** A block question of the story: what its view shows and does. */
export function useBlockQuestionWidget(params: Params) {
  const { isReadOnly, lspProvider, setUserAnswer, onVerify, onAttemptConflict } = params
  const question = params.question as BlockAssemblyQuestion | BlockExecutionQuestion
  const source = getSource(params)
  const block = useBlockQuestion({
    ...source,
    question,
    lspProvider,
    setUserAnswer,
    saveBlockDraft: (assembly) =>
      params.saveBlockDraft(source.starId, source.position, assembly),
    onVerify: onVerify ?? (() => {}),
    onAttemptConflict: onAttemptConflict ?? (async () => {}),
  })

  return {
    scene: question.scene,
    sceneRunId: block.sceneRunId,
    sceneOutputs: block.sceneOutputs,
    onSceneStateChange: block.handleSceneStateChange,
    workspace: getWorkspaceProps(block, question, isReadOnly),
  }
}
