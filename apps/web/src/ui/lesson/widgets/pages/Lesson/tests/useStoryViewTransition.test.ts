import { act, renderHook } from '@testing-library/react'

import {
  STORY_TRANSITION_ATTRIBUTE,
  getSceneTransitionName,
  useStoryViewTransition,
} from '../useStoryViewTransition'

function mockReducedMotion(matches: boolean) {
  window.matchMedia = jest.fn().mockReturnValue({ matches })
}

function mockViewTransition() {
  const start = jest.fn((update: () => void) => {
    update()
    return { finished: Promise.resolve() }
  })
  Object.assign(document, { startViewTransition: start })

  return start
}

describe('useStoryViewTransition', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
    Reflect.deleteProperty(window, 'matchMedia')
  })

  it('should apply the change at once without browser support', () => {
    const update = jest.fn()
    const { result } = renderHook(() => useStoryViewTransition())

    result.current.runViewTransition(update)

    expect(update).toHaveBeenCalledTimes(1)
  })

  it('should not animate when motion is reduced', () => {
    mockReducedMotion(true)
    const start = mockViewTransition()
    const update = jest.fn()
    const { result } = renderHook(() => useStoryViewTransition())

    result.current.runViewTransition(update)

    expect(start).not.toHaveBeenCalled()
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('should apply the change inside a view transition and mark the page', async () => {
    mockReducedMotion(false)
    const start = mockViewTransition()
    let isMarked = false
    const { result } = renderHook(() => useStoryViewTransition())

    await act(async () => {
      result.current.runViewTransition(() => {
        isMarked = document.documentElement.hasAttribute(STORY_TRANSITION_ATTRIBUTE)
      })
    })

    expect(start).toHaveBeenCalledTimes(1)
    expect(isMarked).toBe(true)
    expect(document.documentElement).not.toHaveAttribute(STORY_TRANSITION_ATTRIBUTE)
  })

  it('should leave the change to the browser until it captures the page', () => {
    mockReducedMotion(false)
    Object.assign(document, {
      startViewTransition: jest.fn(() => ({ finished: Promise.resolve() })),
    })
    const update = jest.fn()
    const { result } = renderHook(() => useStoryViewTransition())

    result.current.runViewTransition(update)

    expect(update).not.toHaveBeenCalled()
  })

  it('should unmark the page when the transition fails', async () => {
    mockReducedMotion(false)
    Object.assign(document, {
      startViewTransition: jest.fn((update: () => void) => {
        update()
        return { finished: Promise.reject(new Error('failed')) }
      }),
    })
    const { result } = renderHook(() => useStoryViewTransition())

    await act(async () => result.current.runViewTransition(jest.fn()))

    expect(document.documentElement).not.toHaveAttribute(STORY_TRANSITION_ATTRIBUTE)
  })

  it('should name each scene after its block', () => {
    expect(getSceneTransitionName(3)).toBe('story-scene-3')
  })
})
