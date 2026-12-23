'use client'

import { useRef } from 'react'

import type { AlertDialogRef } from '@/ui/global/widgets/components/AlertDialog/types'
import type { ConsoleRef } from '@/ui/global/widgets/components/Console/types'
import { BlockWorkspaceView } from './BlockWorkspaceView'
import type { BlockWorkspaceProps } from './types'
import { useBlockWorkspace } from './useBlockWorkspace'

export type { BlockWorkspaceProps, BlockWorkspaceStatus } from './types'

export const BlockWorkspace = (props: BlockWorkspaceProps) => {
  const restoreDialogRef = useRef<AlertDialogRef>(null)
  const consoleRef = useRef<ConsoleRef>(null)
  const status = props.status ?? 'idle'
  const workspace = useBlockWorkspace({ ...props, status, restoreDialogRef, consoleRef })

  return (
    <BlockWorkspaceView
      {...props}
      status={status}
      activeTab={workspace.activeTab}
      statusMessage={workspace.statusMessage}
      looseBlockIds={workspace.looseBlockIds}
      restoreDialogRef={restoreDialogRef}
      consoleRef={consoleRef}
      onTabChange={workspace.handleTabChange}
      onTabKeyDown={workspace.handleTabKeyDown}
      onRestoreClick={workspace.handleRestoreClick}
      onRestoreDialogConfirm={workspace.handleRestoreConfirm}
      onRestoreDialogCancel={workspace.handleRestoreCancel}
      onRestoreDialogOpenChange={workspace.handleDialogOpenChange}
    />
  )
}
