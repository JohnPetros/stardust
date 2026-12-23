import { useEffect, useMemo, useRef, useState } from 'react'

import type { LspProvider } from '@stardust/core/global/interfaces'
import {
  BLOCK_PROGRAM_MAX_STEPS,
  BlockProgram,
  type TextBlockBlocks,
} from '@stardust/core/lesson/structures'

export type Params = {
  blocks: TextBlockBlocks
  lspProvider: LspProvider
}

const NO_OUTPUT = { lines: [] as string[], errorMessage: null as string | null }

function generateProgram(blocks: TextBlockBlocks) {
  try {
    return BlockProgram.create(blocks.assembly)
  } catch {
    return null
  }
}

/** Runs the example in the page: nothing is saved and nothing costs energy. */
export function useBlockExample({ blocks, lspProvider }: Params) {
  const program = useMemo(() => generateProgram(blocks), [blocks])
  const [status, setStatus] = useState<'idle' | 'running' | 'technical'>('idle')
  const [output, setOutput] = useState(NO_OUTPUT)
  const [errorBlockId, setErrorBlockId] = useState<string | null>(null)
  const isRunningRef = useRef(false)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  async function run() {
    if (!program) return setStatus('technical')

    // The interpreter never leaves the queue of promises: a turn of its own lets the
    // screen show the locked example before a long program holds it.
    await new Promise((resolve) => setTimeout(resolve))
    const response = await lspProvider.run(program.code, {
      inputs: blocks.inputs,
      maxSteps: BLOCK_PROGRAM_MAX_STEPS,
    })
    if (!isMountedRef.current) return

    const { outputs: lines } = response
    setStatus('idle')

    if (!response.isFailure) return setOutput({ lines, errorMessage: null })

    const blockId = program.getBlockIdAtLine(response.errorLine)
    const label = blockId ? `${program.getBlockLabel(blockId)}: ` : ''
    setOutput({ lines, errorMessage: `${label}${response.errorMessage}` })
    setErrorBlockId(blockId)
  }

  async function handleRun() {
    if (isRunningRef.current) return

    isRunningRef.current = true
    setStatus('running')
    setOutput(NO_OUTPUT)
    setErrorBlockId(null)

    try {
      await run()
    } catch {
      if (isMountedRef.current) setStatus('technical')
    }

    isRunningRef.current = false
  }

  return {
    assembly: blocks.assembly,
    code: program?.code ?? '',
    status,
    output,
    errorBlockId,
    isLocked: status === 'running',
    isRunning: status === 'running',
    handleRun,
    handleCanvasFailure: () => setStatus('technical'),
  }
}
