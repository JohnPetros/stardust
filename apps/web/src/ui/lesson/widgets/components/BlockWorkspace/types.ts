import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import type { BlockActivity, BlockAssembly } from '@stardust/core/lesson/structures'

export type BlockWorkspaceStatus =
  | 'idle'
  | 'running'
  | 'verifying'
  | 'loose'
  | 'technical'
  | 'save'
  | 'waiting'
  | 'approved'
  | 'rejected'

export type BlockWorkspaceOutput = {
  lines: string[]
  errorMessage: string | null
}

export type BlockWorkspaceProps = {
  kind: 'question' | 'example' | 'history'
  mode?: 'assemble' | 'run'
  assembly: BlockAssembly
  activity?: BlockActivity
  code: string
  status?: BlockWorkspaceStatus
  /** What failed when the status is `technical`. */
  technicalAction?: 'run' | 'verify'
  output?: BlockWorkspaceOutput
  errorBlockId?: string | null
  isLocked?: boolean
  /** A program is running right now, whatever the header says. */
  isRunning?: boolean
  /** An approved assembly is read only for good: it has no bank. */
  isApproved?: boolean
  canRun?: boolean
  canVerify?: boolean
  canRestore?: boolean
  /** Restoring a changed assembly asks for confirmation first. */
  hasChanges?: boolean
  onAssemblyChange?: (dto: BlockAssemblyDto) => void
  /** The canvas failed to read or to draw the assembly. */
  onCanvasFailure?: () => void
  onRun?: () => void
  onVerify?: () => void
  onRestore?: () => void
  onRestoreConfirm?: () => void
  onSaveRetry?: () => void
}
