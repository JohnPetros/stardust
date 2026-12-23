'use client'

import type { TextBlockBlocks } from '@stardust/core/lesson/structures'

import { useLsp } from '@/ui/global/hooks/useLsp'
import { BlockExampleView } from './BlockExampleView'
import { useBlockExample } from './useBlockExample'

export const BlockExample = ({ blocks }: { blocks: TextBlockBlocks }) => {
  const { lspProvider } = useLsp()
  const { handleRun, handleCanvasFailure, ...example } = useBlockExample({
    blocks,
    lspProvider,
  })

  return (
    <BlockExampleView
      {...example}
      isRunnable={blocks.isRunnable.isTrue}
      onRun={handleRun}
      onCanvasFailure={handleCanvasFailure}
    />
  )
}
