import { act, renderHook } from '@testing-library/react'

import { Integer, UserAnswer } from '@stardust/core/global/structures'
import {
  BlockAssembliesFaker,
  BlockAssemblyQuestionsFaker,
  BlockExecutionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'

import { type Params, useBlockQuestionWidget } from '../useBlockQuestionWidget'

const approved = BlockAssembliesFaker.fakeDto()
const draft = BlockAssembliesFaker.fakeDto({
  stacks: [[{ id: 'text-1', type: 'show-text', fields: { text: 'oi' } }]],
})
const getBlockDraft = jest.fn()
const attempt = {
  dto: { starId: 'star-id' },
  getBlockDraft,
} as unknown as Params['attempt']

describe('useBlockQuestionWidget', () => {
  let saveBlockDraft: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useBlockQuestionWidget({
        question: BlockExecutionQuestionsFaker.fake(),
        isReadOnly: false,
        sequence: null,
        attempt,
        userAnswer: UserAnswer.create(),
        lspProvider: { run: jest.fn() } as unknown as Params['lspProvider'],
        saveBlockDraft,
        setUserAnswer: jest.fn(),
        ...params,
      }),
    )

  beforeEach(() => {
    jest.useFakeTimers()
    saveBlockDraft = jest.fn().mockResolvedValue('saved')
    getBlockDraft.mockReset().mockReturnValue(null)
  })

  afterEach(() => jest.useRealTimers())

  it('should offer to run an execution question', () => {
    const question = BlockExecutionQuestionsFaker.fake()

    const { result } = Hook({ question })

    expect(result.current.workspace).toMatchObject({ kind: 'question', mode: 'run' })
    expect(result.current.workspace.activity).toBe(question.activity)
    expect(getBlockDraft).toHaveBeenCalledWith(Integer.create(0))
  })

  it('should only assemble an assembly question', () => {
    const { result } = Hook({ question: BlockAssemblyQuestionsFaker.fake() })

    expect(result.current.workspace.mode).toBe('assemble')
  })

  it('should show the approved answer in the history', () => {
    const answer = UserAnswer.create({ assembly: approved })
      .becomeVerified()
      .becomeCorrect()

    const { result } = Hook({ isReadOnly: true, answer })

    expect(result.current.workspace.kind).toBe('history')
    expect(result.current.workspace.assembly.dto).toEqual(approved)
    expect(result.current.workspace.status).toBe('approved')
  })

  it('should save the draft of its position in the star', async () => {
    const { result } = Hook()

    act(() => result.current.workspace.onAssemblyChange?.(draft))
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1000)
    })

    expect(saveBlockDraft).toHaveBeenCalledWith('star-id', 0, draft)
  })

  it('should lock while the scene reacts', () => {
    const { result } = Hook()

    act(() => result.current.onSceneStateChange('reacting'))

    expect(result.current.workspace.isLocked).toBe(true)
  })
})
