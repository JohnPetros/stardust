import type { BlockScene } from '@stardust/core/lesson/structures'

import {
  BlockWorkspace,
  type BlockWorkspaceProps,
} from '@/ui/lesson/widgets/components/BlockWorkspace'
import { BlockSceneCard } from './BlockSceneCard'

type Props = {
  workspace: BlockWorkspaceProps
  scene: BlockScene | null
  sceneRunId: number
  sceneOutputs: string[]
  onSceneStateChange: (state: 'ready' | 'reacting' | 'failed') => void
}

export const BlockQuestionView = ({
  workspace,
  scene,
  sceneRunId,
  sceneOutputs,
  onSceneStateChange,
}: Props) => {
  // The history shows only the approved assembly.
  if (workspace.kind === 'history' || !scene) {
    return <BlockWorkspace {...workspace} />
  }

  return (
    // The editor wraps below the scene when the column is too narrow for both.
    <div className='flex w-full flex-wrap items-start gap-4 lg:gap-6'>
      <div className='min-w-0 grow basis-[360px]'>
        <BlockSceneCard
          scene={scene}
          runId={sceneRunId}
          outputs={sceneOutputs}
          onStateChange={onSceneStateChange}
        />
      </div>
      <div className='min-w-0 grow-[999] basis-[560px]'>
        <BlockWorkspace {...workspace} />
      </div>
    </div>
  )
}
