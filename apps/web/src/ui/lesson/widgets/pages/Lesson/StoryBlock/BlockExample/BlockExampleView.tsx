import {
  BlockWorkspace,
  type BlockWorkspaceProps,
} from '@/ui/lesson/widgets/components/BlockWorkspace'

type Props = Pick<
  BlockWorkspaceProps,
  | 'assembly'
  | 'code'
  | 'output'
  | 'errorBlockId'
  | 'isLocked'
  | 'isRunning'
  | 'onCanvasFailure'
> & {
  status: 'idle' | 'running' | 'technical'
  isRunnable: boolean
  onRun: () => void
}

export const BlockExampleView = ({ isRunnable, onRun, ...workspace }: Props) => {
  return (
    <BlockWorkspace
      {...workspace}
      kind='example'
      technicalAction='run'
      canRun={!workspace.isLocked}
      onRun={isRunnable ? onRun : undefined}
    />
  )
}
