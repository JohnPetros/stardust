import { act, renderHook } from '@testing-library/react'

import { type Params, useVideoDialog } from '../useVideoDialog'

describe('useVideoDialog', () => {
  const createVideo = () => {
    const video = {
      muted: false,
      paused: true,
      currentTime: 0,
      duration: 45,
      play: jest.fn(async () => {
        video.paused = false
      }),
      pause: jest.fn(() => {
        video.paused = true
      }),
      load: jest.fn(),
    }

    return video
  }

  const Hook = (params?: Partial<Params>) => {
    const video = createVideo()
    const initialProps: Params = {
      isOpen: true,
      isAudioDisabled: false,
      isReducedMotion: false,
      ...params,
    }
    const hook = renderHook(useVideoDialog, { initialProps })
    hook.result.current.videoRef.current = video as unknown as HTMLVideoElement

    const rerender = (props: Partial<Params>) =>
      hook.rerender({ ...initialProps, ...props })

    return { video, result: hook.result, rerender }
  }

  const becomeReady = async (hook: ReturnType<typeof Hook>) => {
    await act(async () => hook.result.current.handleCanPlay())
  }

  const createPendingPlay = (video: ReturnType<typeof createVideo>) => {
    let resolve: () => void = () => {}
    video.play.mockImplementationOnce(() => {
      video.paused = false
      return new Promise<void>((done) => {
        resolve = done
      })
    })

    return async () => {
      await act(async () => resolve())
    }
  }

  it('should start loading without playing the video', () => {
    const { result, video } = Hook()

    expect(result.current.state).toBe('loading')
    expect(result.current.isPaused).toBe(true)
    expect(result.current.currentTime).toBe(0)
    expect(result.current.duration).toBe(0)
    expect(video.play).not.toHaveBeenCalled()
  })

  it('should play with sound when the video is ready and audio is enabled', async () => {
    const hook = Hook()

    await becomeReady(hook)

    expect(hook.result.current.state).toBe('playing')
    expect(hook.result.current.isMuted).toBe(false)
    expect(hook.result.current.isPaused).toBe(false)
    expect(hook.result.current.duration).toBe(45)
    expect(hook.video.muted).toBe(false)
    expect(hook.video.play).toHaveBeenCalledTimes(1)
  })

  it('should start muted when audio is disabled', async () => {
    const hook = Hook({ isAudioDisabled: true })

    await becomeReady(hook)

    expect(hook.result.current.state).toBe('muted')
    expect(hook.result.current.isMuted).toBe(true)
    expect(hook.video.muted).toBe(true)
  })

  it('should try again muted when playing with sound is rejected', async () => {
    const hook = Hook()
    hook.video.play.mockRejectedValueOnce(new Error('NotAllowedError'))

    await becomeReady(hook)

    expect(hook.video.play).toHaveBeenCalledTimes(2)
    expect(hook.video.muted).toBe(true)
    expect(hook.result.current.state).toBe('muted')
    expect(hook.result.current.isPaused).toBe(false)
  })

  it('should keep the video paused when the browser rejects every attempt', async () => {
    const hook = Hook()
    hook.video.play.mockImplementation(async () => {
      throw new Error('NotAllowedError')
    })

    await becomeReady(hook)

    expect(hook.result.current.state).toBe('muted')
    expect(hook.result.current.isPaused).toBe(true)
  })

  it('should only start the playback on the first time the video is ready', async () => {
    const hook = Hook()

    await becomeReady(hook)
    await becomeReady(hook)

    expect(hook.video.play).toHaveBeenCalledTimes(1)
  })

  it('should wait for the student when reduced motion is preferred', async () => {
    const hook = Hook({ isReducedMotion: true })

    await becomeReady(hook)

    expect(hook.result.current.state).toBe('reduced')
    expect(hook.result.current.duration).toBe(45)
    expect(hook.video.play).not.toHaveBeenCalled()

    await act(async () => hook.result.current.handleTogglePlay())

    expect(hook.result.current.state).toBe('playing')
    expect(hook.video.play).toHaveBeenCalledTimes(1)
  })

  it('should toggle only the muted flag of the video', async () => {
    const hook = Hook()
    await becomeReady(hook)

    act(() => hook.result.current.handleToggleSound())

    expect(hook.video.muted).toBe(true)
    expect(hook.result.current.state).toBe('muted')

    act(() => hook.result.current.handleToggleSound())

    expect(hook.video.muted).toBe(false)
    expect(hook.result.current.state).toBe('playing')
    expect(hook.video.play).toHaveBeenCalledTimes(1)
    expect(hook.video.pause).not.toHaveBeenCalled()
  })

  it('should keep the sound choice made while the video was loading', async () => {
    const hook = Hook()

    act(() => hook.result.current.handleToggleSound())
    await becomeReady(hook)

    expect(hook.video.muted).toBe(true)
    expect(hook.result.current.state).toBe('muted')
  })

  it('should pause and resume the video', async () => {
    const hook = Hook()
    await becomeReady(hook)

    act(() => hook.result.current.handleTogglePlay())

    expect(hook.video.pause).toHaveBeenCalledTimes(1)
    expect(hook.result.current.isPaused).toBe(true)
    expect(hook.result.current.state).toBe('playing')

    await act(async () => hook.result.current.handleTogglePlay())

    expect(hook.video.play).toHaveBeenCalledTimes(2)
    expect(hook.result.current.isPaused).toBe(false)
  })

  it('should not retry muted when the student pauses before the playback starts', async () => {
    const hook = Hook()
    await becomeReady(hook)
    act(() => hook.result.current.handleTogglePlay())
    let reject: (error: Error) => void = () => {}
    hook.video.play.mockImplementationOnce(() => {
      hook.video.paused = false
      return new Promise<void>((_, fail) => {
        reject = fail
      })
    })

    act(() => hook.result.current.handleTogglePlay())
    act(() => hook.result.current.handleTogglePlay())
    await act(async () => reject(new Error('AbortError')))

    expect(hook.video.play).toHaveBeenCalledTimes(2)
    expect(hook.video.muted).toBe(false)
    expect(hook.result.current.isPaused).toBe(true)
  })

  it('should follow the time and the pause state reported by the video', async () => {
    const hook = Hook()
    await becomeReady(hook)
    hook.video.currentTime = 12
    hook.video.paused = true

    act(() => hook.result.current.handleTimeUpdate())

    expect(hook.result.current.currentTime).toBe(12)
    expect(hook.result.current.duration).toBe(45)
    expect(hook.result.current.isPaused).toBe(true)
  })

  it('should ignore a duration that is not a finite number', async () => {
    const hook = Hook()
    hook.video.duration = Number.NaN

    await becomeReady(hook)

    expect(hook.result.current.duration).toBe(0)
  })

  it('should stay on the last frame and notify when the video ends', async () => {
    const onEnded = jest.fn()
    const hook = Hook({ onEnded })
    await becomeReady(hook)

    act(() => hook.result.current.handleEnded())

    expect(hook.result.current.state).toBe('ended')
    expect(hook.result.current.currentTime).toBe(45)
    expect(hook.result.current.isPaused).toBe(true)
    expect(onEnded).toHaveBeenCalledTimes(1)
  })

  it('should play again from the beginning on replay', async () => {
    const hook = Hook()
    await becomeReady(hook)
    hook.video.currentTime = 45
    act(() => hook.result.current.handleEnded())

    await act(async () => hook.result.current.handleReplay())

    expect(hook.video.currentTime).toBe(0)
    expect(hook.result.current.currentTime).toBe(0)
    expect(hook.result.current.state).toBe('playing')
    expect(hook.video.play).toHaveBeenCalledTimes(2)
  })

  it('should replay when the play control is used after the end', async () => {
    const hook = Hook()
    await becomeReady(hook)
    hook.video.currentTime = 45
    act(() => hook.result.current.handleEnded())

    await act(async () => hook.result.current.handleTogglePlay())

    expect(hook.video.currentTime).toBe(0)
    expect(hook.result.current.state).toBe('playing')
  })

  it('should show the failure and reload the source on retry', async () => {
    const hook = Hook()

    act(() => hook.result.current.handleError())

    expect(hook.result.current.state).toBe('error')

    act(() => hook.result.current.handleRetry())

    expect(hook.video.load).toHaveBeenCalledTimes(1)
    expect(hook.result.current.state).toBe('loading')

    await becomeReady(hook)

    expect(hook.result.current.state).toBe('playing')
  })

  it('should not let a pending playback override a failure', async () => {
    const hook = Hook()
    const resolvePlay = createPendingPlay(hook.video)
    await becomeReady(hook)

    act(() => hook.result.current.handleError())
    await resolvePlay()

    expect(hook.result.current.state).toBe('error')
  })

  it('should ignore the play control while loading or after a failure', async () => {
    const hook = Hook()

    act(() => hook.result.current.handleTogglePlay())
    act(() => hook.result.current.handleError())
    act(() => hook.result.current.handleTogglePlay())

    expect(hook.video.play).not.toHaveBeenCalled()
    expect(hook.video.pause).not.toHaveBeenCalled()
  })

  it('should pause and start over from loading when closed and reopened', async () => {
    const hook = Hook()
    await becomeReady(hook)
    hook.video.currentTime = 12
    act(() => hook.result.current.handleTimeUpdate())
    act(() => hook.result.current.handleToggleSound())

    act(() => hook.rerender({ isOpen: false }))

    expect(hook.video.pause).toHaveBeenCalledTimes(1)
    expect(hook.result.current.state).toBe('loading')
    expect(hook.result.current.currentTime).toBe(0)
    expect(hook.result.current.duration).toBe(0)
    expect(hook.result.current.isMuted).toBe(false)

    act(() => hook.rerender({ isOpen: true }))
    await becomeReady(hook)

    expect(hook.result.current.state).toBe('playing')
    expect(hook.video.muted).toBe(false)
  })

  it('should not let a pending playback override a closed dialog', async () => {
    const hook = Hook()
    const resolvePlay = createPendingPlay(hook.video)
    await becomeReady(hook)

    act(() => hook.rerender({ isOpen: false }))
    await resolvePlay()

    expect(hook.result.current.state).toBe('loading')
  })

  it('should do nothing when there is no video element', () => {
    const onEnded = jest.fn()
    const hook = Hook({ onEnded })
    hook.result.current.videoRef.current = null

    act(() => {
      hook.result.current.handleCanPlay()
      hook.result.current.handleTimeUpdate()
      hook.result.current.handleReplay()
      hook.result.current.handleTogglePlay()
      hook.result.current.handleRetry()
    })

    expect(hook.result.current.state).toBe('loading')
    expect(hook.video.play).not.toHaveBeenCalled()
  })
})
