import { act, renderHook } from '@testing-library/react'

import { COOKIES } from '@/constants'
import { useCookieActions } from '../../../hooks/useCookieActions'
import { useAudioContextProvider } from '../useAudioContextProvider'

jest.mock('../../../hooks/useCookieActions', () => ({
  useCookieActions: jest.fn(),
}))

describe('useAudioContextProvider', () => {
  const setCookie = jest.fn()
  const deleteCookie = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    jest.mocked(useCookieActions).mockReturnValue({
      setCookie,
      deleteCookie,
    } as unknown as ReturnType<typeof useCookieActions>)
  })

  it('should start with the audio disability from the cookie', () => {
    const { result } = renderHook(() => useAudioContextProvider(true))

    expect(result.current.isAudioDisabled).toBe(true)
  })

  it('should enable the audio and delete the cookie when the audio is disabled', async () => {
    const { result } = renderHook(() => useAudioContextProvider(true))

    await act(async () => {
      await result.current.toggleAudioDisability()
    })

    expect(deleteCookie).toHaveBeenCalledWith(COOKIES.isAudioDisabled.key)
    expect(setCookie).not.toHaveBeenCalled()
    expect(result.current.isAudioDisabled).toBe(false)
  })

  it('should disable the audio and set the cookie when the audio is enabled', async () => {
    const { result } = renderHook(() => useAudioContextProvider(false))

    await act(async () => {
      await result.current.toggleAudioDisability()
    })

    expect(setCookie).toHaveBeenCalledWith({
      key: COOKIES.isAudioDisabled.key,
      value: 'true',
    })
    expect(deleteCookie).not.toHaveBeenCalled()
    expect(result.current.isAudioDisabled).toBe(true)
  })

  it('should not play audio when the audio is disabled', () => {
    const play = jest.fn()
    const audioSpy = jest
      .spyOn(window, 'Audio')
      .mockImplementation(() => ({ play }) as unknown as HTMLAudioElement)
    const { result } = renderHook(() => useAudioContextProvider(true))

    result.current.playAudio('earning.wav')

    expect(audioSpy).not.toHaveBeenCalled()
    audioSpy.mockRestore()
  })

  it('should play the audio file when the audio is enabled', () => {
    const play = jest.fn()
    const audioSpy = jest
      .spyOn(window, 'Audio')
      .mockImplementation(() => ({ play }) as unknown as HTMLAudioElement)
    const { result } = renderHook(() => useAudioContextProvider(false))

    result.current.playAudio('earning.wav')

    expect(audioSpy).toHaveBeenCalledWith('/audios/earning.wav')
    expect(play).toHaveBeenCalled()
    audioSpy.mockRestore()
  })

  it('should ignore the rejection when the browser blocks the audio', async () => {
    const play = jest.fn().mockRejectedValue(new Error('NotAllowedError'))
    const audioSpy = jest
      .spyOn(window, 'Audio')
      .mockImplementation(() => ({ play }) as unknown as HTMLAudioElement)
    const { result } = renderHook(() => useAudioContextProvider(false))

    await expect(result.current.playAudio('crying.wav')).resolves.toBeUndefined()

    expect(play).toHaveBeenCalled()
    audioSpy.mockRestore()
  })
})
