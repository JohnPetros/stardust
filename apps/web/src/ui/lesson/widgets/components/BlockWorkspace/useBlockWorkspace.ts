import { type KeyboardEvent, type RefObject, useEffect, useMemo, useState } from 'react'

import type { BlockAssembly } from '@stardust/core/lesson/structures'

import type { AlertDialogRef } from '@/ui/global/widgets/components/AlertDialog/types'
import type { ConsoleRef } from '@/ui/global/widgets/components/Console/types'
import type { BlockWorkspaceProps, BlockWorkspaceStatus } from './types'

export type BlockWorkspaceTab = 'blocks' | 'code'

const STATUS_MESSAGES: Partial<Record<BlockWorkspaceStatus, string>> = {
  approved: 'Resposta aprovada',
  rejected: 'Resposta incorreta',
  loose: 'Encaixe os blocos soltos na sequência principal antes de verificar',
  verifying: 'Montagem bloqueada durante a verificação',
  running: 'Executando… os blocos voltam a ser editáveis ao terminar.',
  save: 'Não foi possível salvar seu progresso',
  waiting: 'A verificação aguarda a cena. A nave não perdeu energia.',
}

const TECHNICAL_MESSAGES = {
  run: 'Não foi possível executar.',
  verify: 'Não foi possível verificar. A nave não perdeu energia.',
}

const NO_BLOCKS: string[] = []

export type Params = Pick<
  BlockWorkspaceProps,
  | 'kind'
  | 'output'
  | 'isRunning'
  | 'hasChanges'
  | 'onRestore'
  | 'onRestoreConfirm'
  | 'technicalAction'
> & {
  status: BlockWorkspaceStatus
  assembly: BlockAssembly
  restoreDialogRef: RefObject<AlertDialogRef | null>
  consoleRef: RefObject<ConsoleRef | null>
}

/** Every stack but the main one, which is the one with most blocks. */
function getLooseBlockIds(assembly: BlockAssembly) {
  const { stacks } = assembly.dto
  const main = stacks.reduce(
    (longest, stack) => (stack.length > longest.length ? stack : longest),
    stacks[0] ?? [],
  )

  return stacks
    .filter((stack) => stack !== main)
    .flatMap((stack) => stack.map((block) => block.id))
}

/** A run, or anything it wrote, brings the Console up. */
function useConsoleOpening({ output, isRunning, consoleRef }: Params) {
  useEffect(() => {
    if (isRunning || output?.lines.length || output?.errorMessage)
      consoleRef.current?.open()
  }, [output, isRunning, consoleRef])
}

function useRestoreDialog({
  hasChanges,
  restoreDialogRef,
  onRestore,
  onRestoreConfirm,
}: Params) {
  const [isRestoreDialogOpen, setIsRestoreDialogOpen] = useState(false)

  function handleDialogOpenChange(isOpen: boolean) {
    setIsRestoreDialogOpen(isOpen)
    if (isOpen) restoreDialogRef.current?.open()
    else restoreDialogRef.current?.close()
  }

  function handleRestoreClick() {
    if (hasChanges) handleDialogOpenChange(true)
    else onRestore?.()
  }

  function handleRestoreConfirm() {
    handleDialogOpenChange(false)
    onRestoreConfirm?.()
  }

  function handleRestoreCancel() {
    handleDialogOpenChange(false)
  }

  return {
    isRestoreDialogOpen,
    handleRestoreClick,
    handleRestoreConfirm,
    handleRestoreCancel,
    handleDialogOpenChange,
  }
}

export function useBlockWorkspace(params: Params) {
  useConsoleOpening(params)
  const { kind, status, assembly, technicalAction = 'verify' } = params
  const [activeTab, setActiveTab] = useState<BlockWorkspaceTab>('blocks')
  const restoreDialog = useRestoreDialog(params)
  const looseBlockIds = useMemo(
    () => (status === 'loose' ? getLooseBlockIds(assembly) : NO_BLOCKS),
    [status, assembly],
  )

  function handleTabChange(tab: BlockWorkspaceTab) {
    setActiveTab(tab)
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

    event.preventDefault()
    const tab = activeTab === 'blocks' ? 'code' : 'blocks'
    setActiveTab(tab)
    event.currentTarget.querySelector<HTMLElement>(`[data-tab="${tab}"]`)?.focus()
  }

  function getStatusMessage() {
    // The history only tells that the answer was approved.
    if (kind === 'history') return STATUS_MESSAGES.approved as string
    if (status === 'technical') return TECHNICAL_MESSAGES[technicalAction]
    // Only a question has editing to give back.
    if (status === 'running' && kind !== 'question') return null

    return STATUS_MESSAGES[status] ?? null
  }

  return {
    ...restoreDialog,
    activeTab,
    statusMessage: getStatusMessage(),
    looseBlockIds,
    handleTabChange,
    handleTabKeyDown,
  }
}
