import { act, renderHook, waitFor } from '@testing-library/react'

import { LspError } from '@stardust/core/global/errors'
import { LspResponse } from '@stardust/core/global/responses'
import { BlockAssembliesFaker } from '@stardust/core/lesson/entities/fakers'
import {
  BLOCK_PROGRAM_MAX_STEPS,
  TextBlockBlocks,
} from '@stardust/core/lesson/structures'

import { type Params, useBlockExample } from '../useBlockExample'

const blocks = TextBlockBlocks.create({
  assembly: BlockAssembliesFaker.fakeDto(),
  isRunnable: true,
  inputs: ['Ana'],
})

describe('useBlockExample', () => {
  let run: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useBlockExample({
        blocks,
        lspProvider: { run } as unknown as Params['lspProvider'],
        ...params,
      }),
    )

  function deferRun() {
    let finish = (_: LspResponse) => {}
    run.mockReturnValue(new Promise<LspResponse>((resolve) => (finish = resolve)))

    return (response: LspResponse) => finish(response)
  }

  beforeEach(() => {
    run = jest.fn().mockResolvedValue(new LspResponse({ outputs: ['10'] }))
  })

  it('should run the program with its inputs and show the outputs', async () => {
    const { result } = Hook()

    await act(() => result.current.handleRun())

    expect(result.current.code).toContain('var x = 10')
    expect(run).toHaveBeenCalledWith(result.current.code, {
      inputs: ['Ana'],
      maxSteps: BLOCK_PROGRAM_MAX_STEPS,
    })
    expect(result.current.output).toEqual({ lines: ['10'], errorMessage: null })
    expect(result.current.status).toBe('idle')
  })

  it('should lock the assembly and run once at a time', async () => {
    const finish = deferRun()
    const { result } = Hook()

    act(() => {
      void result.current.handleRun()
    })

    expect(result.current.status).toBe('running')
    expect(result.current.isLocked).toBe(true)
    expect(run).not.toHaveBeenCalled()
    await act(() => result.current.handleRun())
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1))
    await act(async () => finish(new LspResponse({ outputs: ['10'] })))
    expect(result.current.isLocked).toBe(false)
  })

  it('should name and mark the block of a program error', async () => {
    run.mockResolvedValue(new LspResponse({ error: new LspError('falhou', 2) }))
    const { result } = Hook()

    await act(() => result.current.handleRun())

    expect(result.current.output.errorMessage).toBe('Bloco mostrar: falhou')
    expect(result.current.errorBlockId).toBe('show-value-1')
  })

  it('should tell a technical failure and allow another try', async () => {
    run.mockRejectedValueOnce(new Error('worker'))
    const { result } = Hook()

    await act(() => result.current.handleRun())
    expect(result.current.status).toBe('technical')
    await act(() => result.current.handleRun())

    expect(result.current.status).toBe('idle')
  })

  it('should tell a failure of the canvas as a technical one', () => {
    const { result } = Hook()

    act(() => result.current.handleCanvasFailure())

    expect(result.current.status).toBe('technical')
  })

  it('should discard the result that arrives after unmounting', async () => {
    const finish = deferRun()
    const { result, unmount } = Hook()
    act(() => {
      void result.current.handleRun()
    })

    await waitFor(() => expect(run).toHaveBeenCalled())
    unmount()
    await act(async () => finish(new LspResponse({ outputs: ['10'] })))

    expect(result.current.output.lines).toEqual([])
  })
})
