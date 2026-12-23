import { act, renderHook } from '@testing-library/react'

import { LspError } from '@stardust/core/global/errors'
import { LspResponse } from '@stardust/core/global/responses'
import { UserAnswer } from '@stardust/core/global/structures'
import {
  BlockAssembliesFaker,
  BlockAssemblyQuestionsFaker,
  BlockExecutionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'
import { BLOCK_PROGRAM_MAX_STEPS, BlockAssembly } from '@stardust/core/lesson/structures'

import { type Params, useBlockQuestion } from '../useBlockQuestion'

const solved = BlockAssembliesFaker.fakeDto()
const solvedAssembly = BlockAssembly.create(solved)
const changed = BlockAssembliesFaker.fakeDto({
  stacks: [[{ id: 'text-1', type: 'show-text', fields: { text: 'oi' } }]],
})
const loose = {
  stacks: [...changed.stacks, [{ id: 'n', type: 'number', fields: { value: 1 } }]],
}

const approvedAnswer = UserAnswer.create({ assembly: solved })
  .becomeVerified()
  .becomeCorrect()
const rejectedAnswer = UserAnswer.create({ assembly: changed }).becomeVerified()

describe('useBlockQuestion', () => {
  let run: jest.Mock
  let saveBlockDraft: jest.Mock
  let setUserAnswer: jest.Mock
  let onVerify: jest.Mock
  let onAttemptConflict: jest.Mock

  function Hook(params?: Partial<Params>) {
    const props: Params = {
      question: BlockExecutionQuestionsFaker.fake(),
      position: 3,
      starId: 'star-id',
      draft: solvedAssembly,
      userAnswer: UserAnswer.create(),
      lspProvider: { run } as unknown as Params['lspProvider'],
      saveBlockDraft,
      setUserAnswer,
      onVerify,
      onAttemptConflict,
      ...params,
    }
    const view = renderHook((current: Params) => useBlockQuestion(current), {
      initialProps: props,
    })

    return {
      ...view,
      update: (next: Partial<Params>) => view.rerender({ ...props, ...next }),
    }
  }

  async function wait(milliseconds = 1000) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(milliseconds)
    })
  }

  /** A run starts on the next task, so that the locked state is painted first. */
  async function press(action: () => Promise<unknown>) {
    await act(async () => {
      const pressed = action()
      await jest.advanceTimersByTimeAsync(0)
      await pressed
    })
  }

  beforeEach(() => {
    jest.useFakeTimers()
    run = jest.fn().mockResolvedValue(new LspResponse({ outputs: ['10'] }))
    saveBlockDraft = jest.fn().mockResolvedValue('saved')
    setUserAnswer = jest.fn()
    onVerify = jest.fn()
    onAttemptConflict = jest.fn().mockResolvedValue(undefined)
  })

  afterEach(() => jest.useRealTimers())

  it('should start from the draft or from the initial assembly', () => {
    expect(Hook().result.current.assembly.dto).toEqual(solved)

    const { result } = Hook({ draft: null })

    expect(result.current.assembly.dto).toEqual({ stacks: [] })
    expect(result.current.canRun).toBe(false)
    expect(result.current.canVerify).toBe(false)
  })

  it('should generate the code of the assembly', () => {
    expect(Hook().result.current.code).toContain('var x = 10')
  })

  it('should run with the inputs and the step limit without costing energy', async () => {
    const question = BlockExecutionQuestionsFaker.fake({ inputs: ['Ana'] })
    const { result } = Hook({ question })

    await press(() => result.current.handleRun())

    expect(run).toHaveBeenCalledWith(result.current.code, {
      inputs: ['Ana'],
      maxSteps: BLOCK_PROGRAM_MAX_STEPS,
    })
    expect(result.current.output).toEqual({ lines: ['10'], errorMessage: null })
    expect(result.current.sceneRunId).toBe(1)
    expect(result.current.sceneOutputs).toEqual(['10'])
    expect(result.current.status).toBe('idle')
    expect(setUserAnswer).not.toHaveBeenCalled()
    expect(onVerify).not.toHaveBeenCalled()
  })

  it('should lock the assembly while it runs and ignore other presses', async () => {
    let finish = (_: LspResponse) => {}
    run.mockReturnValue(new Promise<LspResponse>((resolve) => (finish = resolve)))
    const { result } = Hook()

    act(() => {
      void result.current.handleRun()
    })

    expect(result.current.status).toBe('running')
    expect(result.current.isLocked).toBe(true)
    expect(result.current.canRun).toBe(false)
    expect(result.current.canRestore).toBe(false)
    act(() => result.current.handleAssemblyChange(changed))
    await press(() => result.current.handleRun())
    expect(run).toHaveBeenCalledTimes(1)
    expect(result.current.assembly.dto).toEqual(solved)

    await act(async () => finish(new LspResponse({ outputs: ['10'] })))
    expect(result.current.isLocked).toBe(false)
  })

  it('should name the block of a program error', async () => {
    run.mockResolvedValue(
      new LspResponse({ error: new LspError('variável inexistente', 2) }),
    )
    const { result } = Hook()

    await press(() => result.current.handleRun())

    expect(result.current.output.errorMessage).toBe('Bloco mostrar: variável inexistente')
    expect(result.current.errorBlockId).toBe('show-value-1')
    act(() => result.current.handleAssemblyChange(changed))
    expect(result.current.errorBlockId).toBeNull()
  })

  it('should verify an execution with the outputs in the same step', async () => {
    const { result } = Hook()

    await press(() => result.current.handleVerify())

    expect(setUserAnswer.mock.calls[0][0].value).toEqual({
      assembly: solved,
      outputs: ['10'],
      hasProgramError: false,
    })
    expect(onVerify).toHaveBeenCalledTimes(1)
    expect(setUserAnswer.mock.invocationCallOrder[0]).toBeLessThan(
      onVerify.mock.invocationCallOrder[0],
    )
  })

  it('should answer with a program error', async () => {
    run.mockResolvedValue(new LspResponse({ error: new LspError('parou', 1) }))
    const { result } = Hook()

    await press(() => result.current.handleVerify())

    expect(setUserAnswer.mock.calls[0][0].value.hasProgramError).toBe(true)
    expect(onVerify).toHaveBeenCalledTimes(1)
  })

  it('should verify an assembly without running it', async () => {
    const { result } = Hook({ question: BlockAssemblyQuestionsFaker.fake() })

    await press(() => result.current.handleVerify())

    expect(run).not.toHaveBeenCalled()
    expect(setUserAnswer.mock.calls[0][0].value).toEqual({ assembly: solved })
    expect(onVerify).toHaveBeenCalledTimes(1)
  })

  it('should ask to fit the loose blocks without judging the answer', async () => {
    const { result } = Hook()
    act(() => result.current.handleAssemblyChange(loose))

    await press(() => result.current.handleVerify())

    expect(result.current.status).toBe('loose')
    expect(run).not.toHaveBeenCalled()
    expect(onVerify).not.toHaveBeenCalled()
    act(() => result.current.handleAssemblyChange(changed))
    expect(result.current.status).toBe('idle')
  })

  it.each([
    ['handleRun', 'run'],
    ['handleVerify', 'verify'],
  ] as const)(
    'should tell a technical failure of %s without costing energy',
    async (handler, action) => {
      run.mockRejectedValue(new Error('worker'))
      const { result } = Hook()

      await press(() => result.current[handler]())

      expect(result.current.status).toBe('technical')
      expect(result.current.technicalAction).toBe(action)
      expect(result.current.canVerify).toBe(true)
      expect(setUserAnswer).not.toHaveBeenCalled()
      expect(onVerify).not.toHaveBeenCalled()
    },
  )

  it('should discard the response that arrives after the question closes', async () => {
    let finish = (_: LspResponse) => {}
    run.mockReturnValue(new Promise<LspResponse>((resolve) => (finish = resolve)))
    const { result, unmount } = Hook()
    act(() => {
      void result.current.handleVerify()
    })

    unmount()
    await act(async () => finish(new LspResponse({ outputs: ['10'] })))

    expect(setUserAnswer).not.toHaveBeenCalled()
    expect(onVerify).not.toHaveBeenCalled()
  })

  it('should lock an approved answer and keep Executar free', async () => {
    const { result } = Hook({ userAnswer: approvedAnswer })

    expect(result.current.status).toBe('approved')
    expect(result.current.isLocked).toBe(true)
    expect(result.current.canRun).toBe(true)
    expect(result.current.canVerify).toBe(false)
    expect(result.current.canRestore).toBe(false)
    await press(() => result.current.handleRun())
    act(() => result.current.handleAssemblyChange(changed))
    await wait()

    expect(result.current.assembly.dto).toEqual(solved)
    expect(saveBlockDraft).not.toHaveBeenCalled()
    expect(onVerify).not.toHaveBeenCalled()
  })

  it('should return to editing when a rejected answer is retried', () => {
    const { result, update } = Hook({ userAnswer: rejectedAnswer })

    expect(result.current.status).toBe('rejected')
    expect(result.current.isLocked).toBe(false)
    expect(result.current.canVerify).toBe(false)
    act(() => result.current.handleAssemblyChange(changed))
    update({ userAnswer: UserAnswer.create() })

    expect(result.current.status).toBe('idle')
    expect(result.current.canVerify).toBe(true)
    expect(result.current.assembly.dto).toEqual(changed)
  })

  it('should save the draft once a second after the last change', async () => {
    const { result } = Hook()

    act(() => result.current.handleAssemblyChange(loose))
    await wait(900)
    act(() => result.current.handleAssemblyChange(changed))
    await wait(900)
    expect(saveBlockDraft).not.toHaveBeenCalled()
    await wait(100)

    expect(saveBlockDraft).toHaveBeenCalledTimes(1)
    expect(saveBlockDraft).toHaveBeenCalledWith(changed)
  })

  it('should send the unsaved assembly when the question closes', async () => {
    const { result, unmount } = Hook()
    act(() => result.current.handleAssemblyChange(changed))

    unmount()
    await wait()

    expect(saveBlockDraft).toHaveBeenCalledTimes(1)
    expect(saveBlockDraft).toHaveBeenCalledWith(changed)
  })

  it('should not save when nothing changed', async () => {
    const { unmount } = Hook()

    unmount()
    await wait()

    expect(saveBlockDraft).not.toHaveBeenCalled()
  })

  it('should not save the draft of an approved answer', async () => {
    const { result, unmount } = Hook({ question: BlockAssemblyQuestionsFaker.fake() })
    act(() => result.current.handleAssemblyChange({ ...solved }))

    await press(() => result.current.handleVerify())
    unmount()
    await wait()

    expect(saveBlockDraft).not.toHaveBeenCalled()
  })

  it('should offer to save again after a failure', async () => {
    saveBlockDraft.mockRejectedValueOnce(new Error('offline'))
    const { result } = Hook()
    act(() => result.current.handleAssemblyChange(changed))

    await wait()
    expect(result.current.status).toBe('save')
    act(() => result.current.handleSaveRetry())
    await wait(0)

    expect(saveBlockDraft).toHaveBeenCalledTimes(2)
    expect(saveBlockDraft).toHaveBeenLastCalledWith(changed)
    expect(result.current.status).toBe('idle')
  })

  it('should read the attempt again on a conflict, without a warning', async () => {
    saveBlockDraft.mockResolvedValue('conflict')
    const { result } = Hook()
    act(() => result.current.handleAssemblyChange(changed))

    await wait()

    expect(onAttemptConflict).toHaveBeenCalledTimes(1)
    expect(saveBlockDraft).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('idle')
  })

  it('should restore the initial assembly and save it', async () => {
    const { result } = Hook()
    expect(result.current.hasChanges).toBe(true)

    act(() => result.current.handleRestore())
    expect(result.current.assembly.dto).toEqual(solved)
    act(() => result.current.handleRestoreConfirm())
    await wait()

    expect(result.current.assembly.dto).toEqual({ stacks: [] })
    expect(result.current.hasChanges).toBe(false)
    expect(saveBlockDraft).toHaveBeenCalledWith({ stacks: [] })
  })

  it('should wait for the scene before verifying', async () => {
    const { result } = Hook()

    act(() => result.current.handleSceneStateChange('failed'))

    expect(result.current.status).toBe('waiting')
    expect(result.current.canVerify).toBe(false)
    expect(result.current.canRun).toBe(true)
    await press(() => result.current.handleVerify())
    expect(onVerify).not.toHaveBeenCalled()
    act(() => result.current.handleSceneStateChange('ready'))
    expect(result.current.canVerify).toBe(true)
  })

  it('should tell a technical failure of Executar after the approval', async () => {
    run.mockRejectedValue(new Error('worker'))
    const { result } = Hook({ userAnswer: approvedAnswer })

    await press(() => result.current.handleRun())

    expect(result.current.status).toBe('technical')
    expect(result.current.technicalAction).toBe('run')
    expect(result.current.isApproved).toBe(true)
    expect(result.current.isLocked).toBe(true)
    expect(result.current.canVerify).toBe(false)
  })

  it('should tell a technical failure of Executar under the error banner', async () => {
    run.mockRejectedValue(new Error('worker'))
    const { result } = Hook({ userAnswer: rejectedAnswer })

    await press(() => result.current.handleRun())

    expect(result.current.status).toBe('technical')
    expect(result.current.canVerify).toBe(false)
  })

  it('should keep the approval in the header while Executar runs again', async () => {
    let finish = (_: LspResponse) => {}
    run.mockReturnValue(new Promise<LspResponse>((resolve) => (finish = resolve)))
    const { result } = Hook({ userAnswer: approvedAnswer })

    act(() => {
      void result.current.handleRun()
    })

    expect(result.current.status).toBe('approved')
    expect(result.current.isRunning).toBe(true)
    expect(result.current.canRun).toBe(false)
    await wait(0)
    await act(async () => finish(new LspResponse({ outputs: ['10'] })))
    expect(result.current.isRunning).toBe(false)
  })

  it.each([
    ['after a wrong answer', rejectedAnswer, 'ready'],
    ['while the scene failed', UserAnswer.create(), 'failed'],
  ] as const)('should warn of a save that fails %s', async (_, userAnswer, scene) => {
    saveBlockDraft.mockRejectedValueOnce(new Error('offline'))
    const { result } = Hook({ userAnswer })
    act(() => result.current.handleSceneStateChange(scene))
    act(() => result.current.handleAssemblyChange(changed))

    await wait()
    expect(result.current.status).toBe('save')
    act(() => result.current.handleSaveRetry())
    await wait(0)

    expect(result.current.status).toBe(scene === 'failed' ? 'waiting' : 'rejected')
  })

  it('should stay locked while the scene reacts to a run', async () => {
    const { result } = Hook()

    act(() => result.current.handleSceneStateChange('reacting'))

    expect(result.current.status).toBe('running')
    expect(result.current.isRunning).toBe(false)
    expect(result.current.isLocked).toBe(true)
    expect(result.current.canRun).toBe(false)
    expect(result.current.canVerify).toBe(false)
    expect(result.current.canRestore).toBe(false)
    act(() => result.current.handleSceneStateChange('ready'))
    expect(result.current.status).toBe('idle')
    expect(result.current.isLocked).toBe(false)
  })

  it('should restore under the error banner and keep Verificar disabled', async () => {
    const { result } = Hook({ userAnswer: rejectedAnswer })

    act(() => result.current.handleRestoreConfirm())
    await wait()

    expect(result.current.assembly.dto).toEqual({ stacks: [] })
    expect(result.current.status).toBe('rejected')
    expect(result.current.canVerify).toBe(false)
    expect(saveBlockDraft).toHaveBeenCalledWith({ stacks: [] })
    expect(setUserAnswer).not.toHaveBeenCalled()
  })

  it('should judge nothing over a canvas that failed, until it reads again', async () => {
    const { result } = Hook()

    act(() => result.current.handleCanvasFailure())
    expect(result.current.status).toBe('technical')
    await press(() => result.current.handleVerify())

    expect(run).not.toHaveBeenCalled()
    expect(onVerify).not.toHaveBeenCalled()
    expect(result.current.status).toBe('technical')
    act(() => result.current.handleAssemblyChange(changed))
    await press(() => result.current.handleVerify())
    expect(onVerify).toHaveBeenCalledTimes(1)
  })
})
