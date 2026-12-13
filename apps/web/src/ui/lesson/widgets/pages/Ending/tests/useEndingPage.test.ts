import { createElement, createRef, forwardRef, useImperativeHandle, useRef } from 'react'
import { act, render, renderHook } from '@testing-library/react'

import type { AnimatedProgressBarRef } from '@/ui/global/widgets/components/AnimatedProgressBar/types'
import { useEndingPage } from '../useEndingPage'

describe('useEndingPage', () => {
  let fill: jest.Mock

  const Hook = (hasClosingVideo: boolean) => {
    const progressBarRef = createRef<AnimatedProgressBarRef | null>()
    progressBarRef.current = { fill }

    return renderHook(() => useEndingPage(progressBarRef, hasClosingVideo))
  }

  beforeEach(() => {
    jest.useFakeTimers()
    fill = jest.fn()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should show the closing video without starting the progress bar', () => {
    const { result } = Hook(true)

    act(() => {
      jest.advanceTimersByTime(60000)
    })

    expect(result.current.isClosingVideoVisible).toBe(true)
    expect(result.current.activeThankIndex).toBe(0)
    expect(fill).not.toHaveBeenCalled()
  })

  it('should start the progress bar only after leaving the closing video', () => {
    const { result } = Hook(true)

    act(() => {
      result.current.handleClosingVideoExit()
    })

    expect(result.current.isClosingVideoVisible).toBe(false)
    expect(fill).toHaveBeenCalledTimes(1)
    expect(fill).toHaveBeenCalledWith(100, 30)
  })

  it('should start the progress bar right away when there is no closing video', () => {
    const { result } = Hook(false)

    expect(result.current.isClosingVideoVisible).toBe(false)
    expect(fill).toHaveBeenCalledWith(100, 30)
  })

  it('should fill a progress bar that only mounts after the video leaves', () => {
    const Bar = forwardRef<AnimatedProgressBarRef>((_, ref) => {
      useImperativeHandle(ref, () => ({ fill }), [])
      return null
    })
    let exitClosingVideo = () => {}

    function Page() {
      const progressBarRef = useRef<AnimatedProgressBarRef | null>(null)
      const { isClosingVideoVisible, handleClosingVideoExit } = useEndingPage(
        progressBarRef,
        true,
      )
      exitClosingVideo = handleClosingVideoExit

      return isClosingVideoVisible ? null : createElement(Bar, { ref: progressBarRef })
    }

    render(createElement(Page))
    expect(fill).not.toHaveBeenCalled()

    act(() => {
      exitClosingVideo()
    })

    expect(fill).toHaveBeenCalledWith(100, 30)
  })

  it.each(['handleSkipTextButtonClick', 'handleProgressBarAnimationEnd'] as const)(
    'should advance to the next thank on %s',
    async (handler) => {
      const { result } = Hook(false)

      await act(async () => {
        result.current[handler]()
        await jest.advanceTimersByTimeAsync(100)
      })

      expect(result.current.activeThankIndex).toBe(1)
      expect(result.current.lastThankIndex).toBe(3)
    },
  )
})
