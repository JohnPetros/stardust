import { act, renderHook } from '@testing-library/react'

import { BlockScene } from '@stardust/core/lesson/structures'

import { type Params, useBlockSceneCard } from '../useBlockSceneCard'

const scene = BlockScene.create({
  kind: 'lottie',
  file: 'panel.json',
  description: 'Painel da nave',
  reactions: [
    { when: { output: '45' }, segment: [30, 60], showValue: true },
    { when: 'any-output', segment: [0, 30], showValue: true },
  ],
})

const NO_OUTPUTS: string[] = []

describe('useBlockSceneCard', () => {
  let finishSegment: () => void
  const player = {
    playSegment: jest.fn(),
    goToFrame: jest.fn(),
  }
  const onStateChange = jest.fn()

  function Hook(params?: Partial<Params>) {
    const props: Params = {
      scene,
      runId: 0,
      outputs: NO_OUTPUTS,
      isReducedMotion: false,
      onStateChange,
      ...params,
    }
    const view = renderHook((current: Params) => useBlockSceneCard(current), {
      initialProps: props,
    })
    view.result.current.animationRef.current = player as never

    return {
      ...view,
      update: (next: Partial<Params>) => view.rerender({ ...props, ...next }),
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
    player.playSegment.mockImplementation(
      () => new Promise<void>((resolve) => (finishSegment = resolve)),
    )
  })

  it('should play the reactions one after the other and keep the last value', async () => {
    const { result, update } = Hook()

    update({ runId: 1, outputs: ['10', '45'] })

    expect(result.current.status).toBe('reacting')
    expect(result.current.value).toBe('10')
    expect(player.playSegment.mock.calls).toEqual([[0, 30]])
    await act(async () => finishSegment())
    expect(player.playSegment.mock.calls).toEqual([
      [0, 30],
      [30, 60],
    ])
    expect(result.current.value).toBe('45')
    await act(async () => finishSegment())
    expect(result.current.status).toBe('idle')
  })

  it('should start over on a new run', () => {
    const { result, update } = Hook()
    update({ runId: 1, outputs: ['10'] })

    update({ runId: 2, outputs: NO_OUTPUTS })

    expect(player.goToFrame).toHaveBeenLastCalledWith(0)
    expect(result.current.value).toBeNull()
    expect(result.current.status).toBe('idle')
  })

  it('should show only the final frame with reduced motion', () => {
    const { result, update } = Hook({ isReducedMotion: true })

    update({ isReducedMotion: true, runId: 1, outputs: ['10', '45'] })

    expect(player.playSegment).not.toHaveBeenCalled()
    expect(player.goToFrame).toHaveBeenLastCalledWith(60)
    expect(result.current.value).toBe('45')
  })

  it('should tell the failure and ask for the file again', () => {
    const { result } = Hook()

    act(() => result.current.handleLoadError())

    expect(result.current.status).toBe('failed')
    expect(onStateChange).toHaveBeenLastCalledWith('failed')
    act(() => result.current.handleRetry())
    expect(result.current.status).toBe('idle')
    expect(result.current.loadKey).toBe(1)
    act(() => result.current.handleLoad())
    expect(onStateChange).toHaveBeenLastCalledWith('ready')
  })

  it('should stay failed through a run of a scene that did not load', () => {
    const { result, update } = Hook()
    act(() => result.current.handleLoadError())

    update({ runId: 1, outputs: ['45'] })

    expect(result.current.status).toBe('failed')
    expect(onStateChange.mock.calls).toEqual([['failed']])
    expect(player.playSegment).not.toHaveBeenCalled()
  })
})
