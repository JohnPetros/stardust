import { act, renderHook, waitFor } from '@testing-library/react'

import { LOTTIE_PATHS } from '../lotties'
import { type Params, useLottieAnimation } from '../useLottieAnimation'

describe('useLottieAnimation', () => {
  const lottieRef = {
    current: {
      goToAndStop: jest.fn(),
      goToAndPlay: jest.fn(),
      setSpeed: jest.fn(),
      getDuration: jest.fn(),
    },
  } as unknown as Params['lottieRef']
  let fetchMock: jest.Mock
  let urlCount = 0

  function createUrl() {
    urlCount += 1
    return `/lotties/galaxies/test-${urlCount}.json`
  }

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useLottieAnimation({
        lottieRef,
        name: 'galaxy',
        hasLoop: true,
        isStatic: false,
        ...params,
      }),
    )

  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(lottieRef.current?.getDuration as jest.Mock).mockReturnValue(90)
    fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ layers: [] }),
    })
    global.fetch = fetchMock as unknown as typeof fetch
  })

  it('should load the animation from the src when it is provided', async () => {
    const src = createUrl()

    const { result } = Hook({ src })

    await waitFor(() => expect(result.current.lottieData).toEqual({ layers: [] }))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe(src)
  })

  it('should load the animation from the name path when src is not provided', async () => {
    const { result } = Hook({ name: 'coins' })

    await waitFor(() => expect(result.current.lottieData).toEqual({ layers: [] }))
    expect(fetchMock.mock.calls[0][0]).toBe(LOTTIE_PATHS.coins)
  })

  it('should use the cache on a second mount with the same url', async () => {
    const src = createUrl()
    const first = Hook({ src })
    await waitFor(() => expect(first.result.current.lottieData).not.toBeNull())

    const second = Hook({ src })

    expect(second.result.current.lottieData).toEqual({ layers: [] })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('should keep the animation data empty when the request fails', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) })

    const { result } = Hook({ src: createUrl() })

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(result.current.lottieData).toBeNull()
  })

  it('should autoplay and loop by default', async () => {
    const { result } = Hook({ src: createUrl() })

    await waitFor(() => expect(result.current.lottieData).not.toBeNull())
    expect(result.current.shouldAutoplay).toBe(true)
    expect(result.current.shouldLoop).toBe(true)
  })

  it('should respect hasLoop when the animation is not static', async () => {
    const { result } = Hook({ src: createUrl(), hasLoop: false })

    await waitFor(() => expect(result.current.lottieData).not.toBeNull())
    expect(result.current.shouldLoop).toBe(false)
  })

  it('should turn off autoplay and loop when the animation is static', async () => {
    const { result } = Hook({ src: createUrl(), isStatic: true })

    await waitFor(() => expect(result.current.lottieData).not.toBeNull())
    expect(result.current.shouldAutoplay).toBe(false)
    expect(result.current.shouldLoop).toBe(false)
  })

  it('should stop at the first frame when the animation is static and loaded', async () => {
    const { result } = Hook({ src: createUrl(), isStatic: true })

    await waitFor(() => expect(result.current.lottieData).not.toBeNull())

    expect(lottieRef.current?.goToAndStop).toHaveBeenCalledWith(0, true)
  })

  it('should stop at the last frame when the data arrives with the player ready', async () => {
    const { result } = Hook({ src: createUrl(), isStatic: true, staticFrame: 'last' })

    await waitFor(() => expect(result.current.lottieData).not.toBeNull())

    expect(lottieRef.current?.goToAndStop).toHaveBeenCalledWith(89, true)
    expect(lottieRef.current?.goToAndStop).not.toHaveBeenCalledWith(0, true)
  })

  it('should stop at the last frame when the player gets ready after the data', async () => {
    const lateRef: Params['lottieRef'] = { current: null }
    const { result } = Hook({
      lottieRef: lateRef,
      src: createUrl(),
      isStatic: true,
      staticFrame: 'last',
    })
    await waitFor(() => expect(result.current.lottieData).not.toBeNull())
    expect(lottieRef.current?.goToAndStop).not.toHaveBeenCalled()

    lateRef.current = lottieRef.current
    act(() => result.current.handleDomLoaded())

    expect(lottieRef.current?.goToAndStop).toHaveBeenCalledWith(89, true)
  })

  it('should stop at the last frame when the animation becomes static', async () => {
    const src = createUrl()
    const { result, rerender } = renderHook(
      ({ isStatic }) =>
        useLottieAnimation({
          lottieRef,
          src,
          hasLoop: false,
          isStatic,
          staticFrame: 'last',
        }),
      { initialProps: { isStatic: false } },
    )
    await waitFor(() => expect(result.current.lottieData).not.toBeNull())
    expect(lottieRef.current?.goToAndStop).not.toHaveBeenCalled()

    rerender({ isStatic: true })

    expect(lottieRef.current?.goToAndStop).toHaveBeenCalledWith(89, true)
  })

  it('should not move the frame of a playing animation when the player gets ready', async () => {
    const { result } = Hook({ src: createUrl(), staticFrame: 'last' })
    await waitFor(() => expect(result.current.lottieData).not.toBeNull())

    act(() => result.current.handleDomLoaded())

    expect(lottieRef.current?.goToAndStop).not.toHaveBeenCalled()
  })

  it.each([
    ['the request is rejected', () => Promise.reject(new TypeError('network'))],
    ['the response is not ok', async () => ({ ok: false, status: 404 })],
    [
      'the body is not a JSON',
      async () => ({
        ok: true,
        json: () => Promise.reject(new SyntaxError('invalid')),
      }),
    ],
    [
      'the JSON has no layers list',
      async () => ({ ok: true, json: async () => ({ v: '5.0.0' }) }),
    ],
    ['the JSON is empty', async () => ({ ok: true, json: async () => null })],
  ])('should report the load error when %s', async (_, respond) => {
    fetchMock.mockImplementation(respond)
    const onLoad = jest.fn()
    const onLoadError = jest.fn()

    const { result } = Hook({ src: createUrl(), onLoad, onLoadError })

    await waitFor(() => expect(onLoadError).toHaveBeenCalledTimes(1))
    expect(result.current.lottieData).toBeNull()
    expect(onLoad).not.toHaveBeenCalled()
  })

  it('should request the file again on a new mount after a failure', async () => {
    const src = createUrl()
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({}) })
    const onLoadError = jest.fn()
    const first = Hook({ src, onLoadError })
    await waitFor(() => expect(onLoadError).toHaveBeenCalled())
    first.unmount()

    const { result } = Hook({ src })

    await waitFor(() => expect(result.current.lottieData).toEqual({ layers: [] }))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('should notify the load once per mount, including from the cache', async () => {
    const src = createUrl()
    const firstOnLoad = jest.fn()
    const first = Hook({ src, onLoad: () => firstOnLoad() })
    await waitFor(() => expect(firstOnLoad).toHaveBeenCalled())
    first.rerender()

    const secondOnLoad = jest.fn()
    const second = Hook({ src, onLoad: () => secondOnLoad() })
    second.rerender()

    expect(firstOnLoad).toHaveBeenCalledTimes(1)
    expect(secondOnLoad).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
