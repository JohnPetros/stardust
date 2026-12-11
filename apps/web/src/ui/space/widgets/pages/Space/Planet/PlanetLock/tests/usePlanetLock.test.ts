import { act, renderHook } from '@testing-library/react'

import {
  FADE_DURATION_IN_MS,
  OPENING_DURATION_IN_MS,
  type Params,
  usePlanetLock,
} from '../usePlanetLock'

describe('usePlanetLock', () => {
  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      usePlanetLock({
        planetState: 'locked',
        isJustOpened: false,
        isReducedMotion: false,
        ...params,
      }),
    )

  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should keep a locked planet static', () => {
    const { result } = Hook({ planetState: 'locked' })

    expect(result.current.phase).toBe('static')
  })

  it('should loop the lock of a liberated planet', () => {
    const { result } = Hook({ planetState: 'liberated' })

    expect(result.current.phase).toBe('loop')
  })

  it('should keep the lock of a liberated planet static with reduced motion', () => {
    const { result } = Hook({ planetState: 'liberated', isReducedMotion: true })

    expect(result.current.phase).toBe('static')
  })

  it('should hide the lock of a planet that was already opened', () => {
    const { result } = Hook({ planetState: 'opened', isJustOpened: false })

    expect(result.current.phase).toBe('hidden')
  })

  it('should play the opening once and hide the lock afterwards', () => {
    const { result } = Hook({ planetState: 'opened', isJustOpened: true })

    expect(result.current.phase).toBe('opening')

    act(() => {
      jest.advanceTimersByTime(OPENING_DURATION_IN_MS)
    })

    expect(result.current.phase).toBe('hidden')
  })

  it('should fade the lock when the planet opens with reduced motion', () => {
    const { result } = Hook({
      planetState: 'opened',
      isJustOpened: true,
      isReducedMotion: true,
    })

    expect(result.current.phase).toBe('fade')

    act(() => {
      jest.advanceTimersByTime(FADE_DURATION_IN_MS)
    })

    expect(result.current.phase).toBe('hidden')
  })

  it('should fade the lock when the animation fails to load', () => {
    const { result, rerender } = renderHook(
      ({ planetState, isJustOpened }: Pick<Params, 'planetState' | 'isJustOpened'>) =>
        usePlanetLock({ planetState, isJustOpened, isReducedMotion: false }),
      {
        initialProps: {
          planetState: 'liberated',
          isJustOpened: false,
        } as Pick<Params, 'planetState' | 'isJustOpened'>,
      },
    )

    act(() => {
      result.current.handleLoadError()
    })
    rerender({ planetState: 'opened', isJustOpened: true })

    expect(result.current.hasLoadFailed).toBe(true)
    expect(result.current.phase).toBe('fade')
  })

  const Opening = (initialProps?: Partial<Params>) =>
    renderHook(usePlanetLock, {
      initialProps: {
        planetState: 'opened',
        isJustOpened: true,
        isReducedMotion: false,
        ...initialProps,
      } as Params,
    })

  const advance = (duration: number) => {
    act(() => {
      jest.advanceTimersByTime(duration)
    })
  }

  it('should report the end of the opening once, only after the animation', () => {
    const onOpeningEnd = jest.fn()
    const { rerender } = Opening({ onOpeningEnd })

    advance(OPENING_DURATION_IN_MS - 1)
    expect(onOpeningEnd).not.toHaveBeenCalled()

    advance(1)
    const replacement = jest.fn()
    rerender({
      planetState: 'opened',
      isJustOpened: true,
      isReducedMotion: false,
      onOpeningEnd: replacement,
    })
    advance(OPENING_DURATION_IN_MS)

    expect(onOpeningEnd).toHaveBeenCalledTimes(1)
    expect(replacement).not.toHaveBeenCalled()
  })

  it('should report the end of the fade with reduced motion', () => {
    const onOpeningEnd = jest.fn()
    Opening({ isReducedMotion: true, onOpeningEnd })

    advance(FADE_DURATION_IN_MS)

    expect(onOpeningEnd).toHaveBeenCalledTimes(1)
  })

  it('should report the end of the fade when the animation fails to load', () => {
    const onOpeningEnd = jest.fn()
    const { result } = Opening({ onOpeningEnd })

    act(() => {
      result.current.handleLoadError()
    })
    advance(FADE_DURATION_IN_MS)

    expect(result.current.phase).toBe('hidden')
    expect(onOpeningEnd).toHaveBeenCalledTimes(1)
  })

  it.each(['locked', 'liberated', 'opened'] as const)(
    'should not report any opening for a %s planet that was not just opened',
    (planetState) => {
      const onOpeningEnd = jest.fn()
      Opening({ planetState, isJustOpened: false, onOpeningEnd })

      advance(OPENING_DURATION_IN_MS)

      expect(onOpeningEnd).not.toHaveBeenCalled()
    },
  )
})
