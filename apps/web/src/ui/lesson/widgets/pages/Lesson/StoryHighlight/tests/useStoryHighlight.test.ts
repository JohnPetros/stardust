import { renderHook } from '@testing-library/react'

import { STORY_TRANSITION_ATTRIBUTE } from '../../useStoryViewTransition'
import { useStoryHighlight } from '../useStoryHighlight'

describe('useStoryHighlight', () => {
  afterEach(() => {
    document.documentElement.removeAttribute(STORY_TRANSITION_ATTRIBUTE)
  })

  it('should fade in when no view transition is running', () => {
    const { result } = renderHook(() => useStoryHighlight())

    expect(result.current.hasEntrance).toBe(true)
  })

  it('should leave the entrance to a running view transition, also after it ends', () => {
    document.documentElement.setAttribute(STORY_TRANSITION_ATTRIBUTE, '')
    const { result, rerender } = renderHook(() => useStoryHighlight())

    document.documentElement.removeAttribute(STORY_TRANSITION_ATTRIBUTE)
    rerender()

    expect(result.current.hasEntrance).toBe(false)
  })
})
