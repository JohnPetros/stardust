import { act, renderHook } from '@testing-library/react'

import { useStoryLottie } from '../useStoryLottie'

type Params = Parameters<typeof useStoryLottie>[0]

function makeDescription(scrollHeight: number, clientHeight: number) {
  const description = document.createElement('p')
  Object.defineProperties(description, {
    scrollHeight: { configurable: true, value: scrollHeight },
    clientHeight: { configurable: true, value: clientHeight },
  })

  return description
}

describe('useStoryLottie', () => {
  const observe = jest.fn()
  const disconnect = jest.fn()
  let resize: () => void

  function Hook(
    params: Partial<Params> = {},
    description = makeDescription(100, 100),
    box = document.createElement('div'),
  ) {
    return renderHook(() => {
      const lottie = useStoryLottie({
        isHighlighted: true,
        isReducedMotion: false,
        ...params,
      })
      lottie.boxRef.current = box
      lottie.descriptionRef.current = description
      return lottie
    })
  }

  beforeEach(() => {
    jest.clearAllMocks()
    global.ResizeObserver = jest.fn((callback) => {
      resize = () => callback([], {} as ResizeObserver)
      return { observe, disconnect, unobserve: jest.fn() }
    }) as unknown as typeof ResizeObserver
  })

  it('should start loading and play while highlighted', () => {
    const { result } = Hook()

    expect(result.current.status).toBe('loading')
    expect(result.current.loadKey).toBe(0)
    expect(result.current.isStatic).toBe(false)
    expect(result.current.announcement).toBe('')
  })

  it('should be static in the history', () => {
    const { result } = Hook({ isHighlighted: false })

    expect(result.current.isStatic).toBe(true)
  })

  it('should be static with reduced motion', () => {
    const { result } = Hook({ isReducedMotion: true })

    expect(result.current.isStatic).toBe(true)
  })

  it('should become ready when the animation loads', () => {
    const { result } = Hook()

    act(() => result.current.handleLoad())

    expect(result.current.status).toBe('ready')
    expect(result.current.announcement).toBe('')
    expect(observe).not.toHaveBeenCalled()
  })

  it('should announce a load failure', () => {
    const { result } = Hook()

    act(() => result.current.handleLoadError())

    expect(result.current.status).toBe('error')
    expect(result.current.announcement).toBe('Não foi possível carregar a animação')
  })

  it('should retry with a new load and move the focus to the box', () => {
    const box = document.createElement('div')
    box.tabIndex = -1
    document.body.append(box)
    const { result } = Hook({}, makeDescription(100, 100), box)
    act(() => result.current.handleLoadError())

    act(() => result.current.handleRetry())

    expect(result.current.status).toBe('loading')
    expect(result.current.loadKey).toBe(1)
    expect(result.current.announcement).toBe('')
    expect(box).toHaveFocus()

    act(() => result.current.handleLoadError())

    expect(result.current.status).toBe('error')
    box.remove()
  })

  it('should leave a description that fits without scroll or fade', () => {
    const { result } = Hook()

    act(() => result.current.handleLoadError())

    expect(result.current.isDescriptionScrollable).toBe(false)
    expect(result.current.hasTextBelow).toBe(false)
  })

  it('should fade a cut description until its end is scrolled into view', () => {
    const description = makeDescription(160, 100)
    const { result } = Hook({}, description)

    act(() => result.current.handleLoadError())

    expect(observe).toHaveBeenCalledWith(description)
    expect(result.current.isDescriptionScrollable).toBe(true)
    expect(result.current.hasTextBelow).toBe(true)

    description.scrollTop = 60
    act(() => result.current.handleDescriptionScroll())

    expect(result.current.isDescriptionScrollable).toBe(true)
    expect(result.current.hasTextBelow).toBe(false)
  })

  it('should measure the description again when it changes size', () => {
    const description = makeDescription(160, 100)
    const { result } = Hook({}, description)
    act(() => result.current.handleLoadError())

    Object.defineProperty(description, 'clientHeight', { value: 160 })
    act(() => resize())

    expect(result.current.isDescriptionScrollable).toBe(false)
    expect(result.current.hasTextBelow).toBe(false)
  })

  it('should stop measuring when it leaves the failure', () => {
    const { result } = Hook({}, makeDescription(160, 100))
    act(() => result.current.handleLoadError())

    act(() => result.current.handleRetry())

    expect(disconnect).toHaveBeenCalledTimes(1)
    expect(result.current.isDescriptionScrollable).toBe(false)
    expect(result.current.hasTextBelow).toBe(false)
  })

  it('should stop measuring when unmounted', () => {
    const { result, unmount } = Hook()
    act(() => result.current.handleLoadError())

    unmount()

    expect(disconnect).toHaveBeenCalledTimes(1)
  })
})
