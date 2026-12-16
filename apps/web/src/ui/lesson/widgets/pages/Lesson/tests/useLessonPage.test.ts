import { act, renderHook } from '@testing-library/react'
import { mock, type Mock } from 'ts-jest-mocker'

import { RestResponse } from '@stardust/core/global/responses'
import { Integer, UserAnswer } from '@stardust/core/global/structures'
import {
  CheckboxQuestionsFaker,
  SelectionQuestionsFaker,
  StoryAttemptsFaker,
  TextBlocksFaker,
} from '@stardust/core/lesson/entities/fakers'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import type { LessonService } from '@stardust/core/lesson/interfaces'
import {
  StorySequence,
  StorySequenceItem,
  TextBlock,
} from '@stardust/core/lesson/structures'
import type { StorageService } from '@stardust/core/storage/interfaces'

import { COOKIES, ROUTES } from '@/constants'
import { lessonStore } from '@/ui/lesson/stores/LessonStore'
import { INITIAL_LESSON_STATE } from '@/ui/lesson/stores/LessonStore/constants'
import { getStorySecondsKey, useLessonPage } from '../useLessonPage'

const STAR_ID = '5c71a8f2-d2db-4cc7-bc98-1dc7c9c34b76'
const SAVE_ERROR_MESSAGE = 'Não foi possível salvar seu progresso.'
const TEXT_BLOCKS = TextBlocksFaker.fakeManyDto(2, { type: 'default' })
const SELECTION = SelectionQuestionsFaker.fakeDto({ answer: 'A', options: ['A', 'B'] })
const CHECKBOX = CheckboxQuestionsFaker.fakeDto({
  options: ['A', 'B', 'C'],
  correctOptions: ['A'],
})

function makeAttemptDto(dto?: Partial<StoryAttemptDto>) {
  return StoryAttemptsFaker.fakeDto({ starId: STAR_ID, ...dto })
}

function respondWith(dto?: Partial<StoryAttemptDto>) {
  return new RestResponse({ body: makeAttemptDto(dto) })
}

function failWith(statusCode: number) {
  return new RestResponse<never>({ statusCode, errorMessage: 'Request failed' })
}

function deferResponse() {
  let resolve: (response: RestResponse<StoryAttemptDto>) => void = () => {}
  const promise = new Promise<RestResponse<StoryAttemptDto>>((done) => {
    resolve = done
  })

  return { promise, resolve }
}

describe('useLessonPage', () => {
  let lessonService: Mock<LessonService>
  let showError: jest.Mock
  let goTo: jest.Mock
  let setCookieAndRedirect: jest.Mock

  const storageService = { listFiles: jest.fn() } as unknown as StorageService

  function makeParams(
    attemptDto: Partial<StoryAttemptDto> = {},
    questionsDto = [SELECTION, CHECKBOX],
  ) {
    return {
      starId: STAR_ID,
      questionsDto,
      textsBlocksDto: TEXT_BLOCKS,
      storyAttemptDto: makeAttemptDto(attemptDto),
      lessonService,
      storageService,
      toast: { showError },
      goTo,
      setCookieAndRedirect,
    }
  }

  function Hook(
    attemptDto?: Partial<StoryAttemptDto>,
    questionsDto?: Parameters<typeof makeParams>[1],
  ) {
    const params = makeParams(attemptDto, questionsDto)

    return renderHook(() => useLessonPage(params))
  }

  function getAttempt() {
    const { attempt } = lessonStore.getState()
    if (!attempt) throw new Error('Attempt not loaded')
    return attempt
  }

  function answer(value: unknown) {
    act(() => {
      lessonStore.setState({
        ...lessonStore.getState(),
        userAnswer: UserAnswer.create(value),
      })
    })
  }

  async function flush() {
    await act(async () => {
      for (let tick = 0; tick < 20; tick++) await Promise.resolve()
    })
  }

  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers()
    localStorage.clear()
    lessonStore.setState(INITIAL_LESSON_STATE)

    lessonService = mock<LessonService>()
    showError = jest.fn()
    goTo = jest.fn()
    setCookieAndRedirect = jest.fn()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should empty the store only when the page closes', () => {
    const { unmount } = Hook()

    expect(lessonStore.getState().sequence).not.toBeNull()

    unmount()

    expect(lessonStore.getState().sequence).toBeNull()
    expect(lessonStore.getState().attempt).toBeNull()
  })

  it('should keep the story loaded when React mounts the page twice', () => {
    renderHook(() => useLessonPage(makeParams()), { reactStrictMode: true })

    expect(lessonStore.getState().sequence?.blocksCount.value).toBe(4)
    expect(lessonStore.getState().attempt).not.toBeNull()
  })

  it('should build the sequence and the attempt from the page data', () => {
    const { result } = Hook({ continuationPosition: 1, livesCount: 8 })

    expect(lessonStore.getState().sequence?.blocksCount.value).toBe(4)
    expect(getAttempt().continuationPosition.value).toBe(1)
    expect(getAttempt().livesCount.value).toBe(8)
    expect(result.current.currentItem?.position.value).toBe(1)
    expect(result.current.isEnergyDialogOpen).toBe(false)
  })

  it('should offer the current block to the highlight layout only when it asks for it', () => {
    const { result } = Hook()
    const textBlock = TextBlock.create({
      type: 'default',
      content: 'Hangar da nave',
      audio: { fileName: 'hangar.mp3', voice: 'panda', status: 'done' },
    })

    expect(result.current.highlight).toBeNull()

    act(() => {
      lessonStore.setState({
        ...lessonStore.getState(),
        sequence: StorySequence.create([
          StorySequenceItem.create({
            position: Integer.create(0),
            content: textBlock,
            isHighlighted: true,
          }),
        ]),
      })
    })

    expect(result.current.highlight).toEqual({ textBlock, audioFile: undefined })
  })

  it('should hide the page transition after one second', () => {
    const { result } = Hook()

    expect(result.current.isTransitionVisible).toBe(true)

    act(() => jest.advanceTimersByTime(1000))

    expect(result.current.isTransitionVisible).toBe(false)
  })

  it('should advance the reading at once and send the writes in order', async () => {
    const firstWrite = deferResponse()
    lessonService.advanceStoryAttempt
      .mockReturnValueOnce(firstWrite.promise)
      .mockResolvedValue(respondWith({ continuationPosition: 2 }))
    const { result } = Hook()

    await act(() => result.current.handleContinue())
    await act(() => result.current.handleContinue())

    expect(getAttempt().continuationPosition.value).toBe(2)
    expect(lessonService.advanceStoryAttempt).toHaveBeenCalledTimes(1)

    firstWrite.resolve(respondWith({ continuationPosition: 1 }))
    await flush()

    expect(lessonService.advanceStoryAttempt).toHaveBeenCalledTimes(2)
    expect(
      lessonService.advanceStoryAttempt.mock.calls.map(([, position]) => position.value),
    ).toEqual([1, 2])
    expect(getAttempt().continuationPosition.value).toBe(2)
  })

  it('should keep the energy returned by the server', async () => {
    lessonService.advanceStoryAttempt.mockResolvedValue(
      respondWith({ continuationPosition: 1, livesCount: 4 }),
    )
    const { result } = Hook()

    await act(() => result.current.handleContinue())
    await flush()

    expect(getAttempt().livesCount.value).toBe(4)
  })

  it('should spend energy on a wrong selection and approve the right one', async () => {
    lessonService.registerStoryAttemptIncorrectAnswer.mockResolvedValue(
      respondWith({ continuationPosition: 2, livesCount: 9 }),
    )
    lessonService.registerStoryAttemptApprovedAnswer.mockResolvedValue(
      respondWith({ continuationPosition: 3, livesCount: 9 }),
    )
    const { result } = Hook({ continuationPosition: 2 })

    answer('B')
    act(() => result.current.handleVerify())

    expect(getAttempt().livesCount.value).toBe(9)
    expect(lessonStore.getState().userAnswer.isVerified.isTrue).toBe(true)
    expect(lessonStore.getState().userAnswer.isCorrect.isFalse).toBe(true)
    expect(result.current.feedbackMessage).toBe(
      'Resposta incorreta. A nave perdeu 1 de energia.',
    )

    act(() => result.current.handleVerify())
    await flush()

    expect(lessonService.registerStoryAttemptIncorrectAnswer).toHaveBeenCalledTimes(1)

    answer('A')
    act(() => result.current.handleVerify())
    await flush()

    expect(result.current.feedbackMessage).toBe('Resposta correta!')
    expect(lessonService.registerStoryAttemptApprovedAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ value: STAR_ID }),
      expect.objectContaining({ value: 2 }),
      expect.objectContaining({ value: 'A' }),
    )
    expect(getAttempt().continuationPosition.value).toBe(3)
    expect(result.current.currentItem?.position.value).toBe(2)

    await act(() => result.current.handleContinue())

    expect(result.current.currentItem?.position.value).toBe(3)
    expect(lessonStore.getState().userAnswer.value).toBeNull()
    expect(lessonService.advanceStoryAttempt).not.toHaveBeenCalled()
  })

  it('should clear a wrong answer on retry without any cost', async () => {
    lessonService.registerStoryAttemptIncorrectAnswer.mockResolvedValue(
      respondWith({ continuationPosition: 3, livesCount: 9 }),
    )
    const { result } = Hook({ continuationPosition: 3 })

    answer(['B'])
    act(() => result.current.handleVerify())
    await flush()
    act(() => result.current.handleRetry())

    expect(lessonStore.getState().userAnswer.value).toBeNull()
    expect(getAttempt().livesCount.value).toBe(9)
    expect(lessonService.registerStoryAttemptIncorrectAnswer).toHaveBeenCalledTimes(1)
  })

  it('should not continue past a question that was not approved', async () => {
    const { result } = Hook({ continuationPosition: 2 })

    await act(() => result.current.handleContinue())

    expect(getAttempt().continuationPosition.value).toBe(2)
    expect(lessonService.advanceStoryAttempt).not.toHaveBeenCalled()
    expect(lessonService.completeStoryAttempt).not.toHaveBeenCalled()
  })

  it('should read the attempt again after a conflict and drop queued writes', async () => {
    const firstWrite = deferResponse()
    lessonService.advanceStoryAttempt.mockReturnValueOnce(firstWrite.promise)
    lessonService.fetchStoryAttempt.mockResolvedValue(
      respondWith({ continuationPosition: 0, livesCount: 0 }),
    )
    const { result } = Hook()

    await act(() => result.current.handleContinue())
    await act(() => result.current.handleContinue())
    answer('B')
    firstWrite.resolve(failWith(409))
    await flush()

    expect(lessonService.fetchStoryAttempt).toHaveBeenCalledTimes(1)
    expect(lessonService.advanceStoryAttempt).toHaveBeenCalledTimes(1)
    expect(getAttempt().continuationPosition.value).toBe(0)
    expect(lessonStore.getState().userAnswer.value).toBeNull()
    expect(result.current.isEnergyDialogOpen).toBe(true)
    expect(showError).not.toHaveBeenCalled()
  })

  it('should show a toast and keep the story going when a write fails', async () => {
    lessonService.advanceStoryAttempt
      .mockResolvedValueOnce(failWith(500))
      .mockRejectedValueOnce(new Error('offline'))
    const { result } = Hook()

    await act(() => result.current.handleContinue())
    await flush()
    await act(() => result.current.handleContinue())
    await flush()

    expect(showError).toHaveBeenNthCalledWith(1, SAVE_ERROR_MESSAGE)
    expect(showError).toHaveBeenNthCalledWith(2, SAVE_ERROR_MESSAGE)
    expect(getAttempt().continuationPosition.value).toBe(2)
  })

  it('should complete after the pending writes and go to the rewarding page', async () => {
    const lastWrite = deferResponse()
    lessonService.advanceStoryAttempt.mockReturnValueOnce(lastWrite.promise)
    lessonService.completeStoryAttempt.mockResolvedValue(
      new RestResponse({ body: { questionsCount: 0, incorrectAnswersCount: 3 } }),
    )
    const { result } = Hook({ continuationPosition: 1 }, [])
    act(() => jest.advanceTimersByTime(5000))

    act(() => {
      result.current.handleContinue()
    })
    await flush()

    expect(result.current.isCompleting).toBe(true)
    expect(lessonService.completeStoryAttempt).not.toHaveBeenCalled()

    lastWrite.resolve(respondWith({ continuationPosition: 2 }))
    await flush()

    expect(setCookieAndRedirect).toHaveBeenCalledTimes(1)
    expect(setCookieAndRedirect).toHaveBeenCalledWith({
      route: ROUTES.rewarding.star,
      key: COOKIES.keys.rewardingPayload,
      value: JSON.stringify({
        questionsCount: 0,
        incorrectAnswersCount: 3,
        secondsCount: 5,
        starId: STAR_ID,
      }),
    })
    expect(localStorage.getItem(getStorySecondsKey(STAR_ID))).toBeNull()
    expect(goTo).not.toHaveBeenCalled()
    // The actions stay locked until the redirect replaces the page.
    expect(result.current.isCompleting).toBe(true)
    // The finished story stays on screen meanwhile.
    expect(lessonStore.getState().sequence).not.toBeNull()
    expect(lessonStore.getState().attempt).not.toBeNull()

    act(() => jest.advanceTimersByTime(3000))

    expect(localStorage.getItem(getStorySecondsKey(STAR_ID))).toBeNull()
  })

  it('should complete from an approved last question without a new write', async () => {
    lessonService.registerStoryAttemptApprovedAnswer.mockResolvedValue(
      respondWith({ continuationPosition: 3 }),
    )
    lessonService.completeStoryAttempt.mockResolvedValue(
      new RestResponse({ body: { questionsCount: 1, incorrectAnswersCount: 0 } }),
    )
    const { result } = Hook({ continuationPosition: 2 }, [SELECTION])

    answer('A')
    act(() => result.current.handleVerify())
    await act(() => result.current.handleContinue())

    expect(lessonService.advanceStoryAttempt).not.toHaveBeenCalled()
    expect(lessonService.completeStoryAttempt).toHaveBeenCalledTimes(1)
    expect(setCookieAndRedirect).toHaveBeenCalledTimes(1)
  })

  it('should stay on the last block and allow another try when completion fails', async () => {
    lessonService.completeStoryAttempt
      .mockResolvedValueOnce(failWith(500))
      .mockResolvedValueOnce(
        new RestResponse({ body: { questionsCount: 0, incorrectAnswersCount: 0 } }),
      )
    const { result } = Hook({ continuationPosition: 2 }, [])

    await act(() => result.current.handleContinue())

    expect(showError).toHaveBeenCalledWith(SAVE_ERROR_MESSAGE)
    expect(result.current.isCompleting).toBe(false)
    expect(getAttempt().continuationPosition.value).toBe(2)
    expect(setCookieAndRedirect).not.toHaveBeenCalled()

    await act(() => result.current.handleContinue())

    expect(setCookieAndRedirect).toHaveBeenCalledTimes(1)
  })

  it('should restart the story from the start when the energy is over', async () => {
    localStorage.setItem(getStorySecondsKey(STAR_ID), JSON.stringify('90'))
    lessonService.restartStoryAttempt.mockResolvedValue(new RestResponse())
    lessonService.fetchStoryAttempt.mockResolvedValue(respondWith())
    const { result } = Hook({ continuationPosition: 2, livesCount: 0 })

    expect(result.current.isEnergyDialogOpen).toBe(true)

    await act(() => result.current.handleRestart())

    expect(lessonService.restartStoryAttempt).toHaveBeenCalledTimes(1)
    expect(getAttempt().continuationPosition.value).toBe(0)
    expect(getAttempt().livesCount.value).toBe(10)
    expect(localStorage.getItem(getStorySecondsKey(STAR_ID))).toBeNull()
    expect(result.current.isEnergyDialogOpen).toBe(false)
    expect(result.current.isRestarting).toBe(false)
  })

  it('should restart a story in progress with answers and energy left', async () => {
    localStorage.setItem(getStorySecondsKey(STAR_ID), JSON.stringify('45'))
    lessonService.restartStoryAttempt.mockResolvedValue(new RestResponse())
    lessonService.fetchStoryAttempt.mockResolvedValue(respondWith())
    const { result } = Hook({ continuationPosition: 4, livesCount: 6 })

    expect(result.current.isEnergyDialogOpen).toBe(false)

    await act(() => result.current.handleRestart())

    expect(lessonService.restartStoryAttempt).toHaveBeenCalledTimes(1)
    expect(getAttempt().continuationPosition.value).toBe(0)
    expect(getAttempt().livesCount.value).toBe(10)
    expect(localStorage.getItem(getStorySecondsKey(STAR_ID))).toBeNull()
  })

  it('should keep the story and show the error when the attempt cannot be read again', async () => {
    lessonService.restartStoryAttempt.mockResolvedValue(new RestResponse())
    lessonService.fetchStoryAttempt.mockResolvedValue(failWith(500))
    const { result } = Hook({ continuationPosition: 4, livesCount: 6 })

    await act(() => result.current.handleRestart())

    expect(showError).toHaveBeenCalledWith(SAVE_ERROR_MESSAGE)
    expect(getAttempt().continuationPosition.value).toBe(4)
    expect(getAttempt().livesCount.value).toBe(6)
    expect(result.current.isRestarting).toBe(false)
  })

  it('should ignore a second restart while the first one is running', async () => {
    let finishRestart: (response: RestResponse) => void = () => {}
    lessonService.restartStoryAttempt.mockReturnValue(
      new Promise<RestResponse>((resolve) => {
        finishRestart = resolve
      }),
    )
    lessonService.fetchStoryAttempt.mockResolvedValue(respondWith())
    const { result } = Hook({ continuationPosition: 4, livesCount: 6 })

    let first: Promise<void> = Promise.resolve()
    act(() => {
      first = result.current.handleRestart()
    })
    await act(() => result.current.handleRestart())

    expect(lessonService.restartStoryAttempt).toHaveBeenCalledTimes(1)
    expect(result.current.isRestarting).toBe(true)

    await act(async () => {
      finishRestart(new RestResponse())
      await first
    })

    expect(result.current.isRestarting).toBe(false)
  })

  it('should treat a missing attempt as already restarted', async () => {
    lessonService.restartStoryAttempt.mockResolvedValue(failWith(404))
    lessonService.fetchStoryAttempt.mockResolvedValue(respondWith())
    const { result } = Hook({ livesCount: 0 })

    await act(() => result.current.handleRestart())

    expect(getAttempt().livesCount.value).toBe(10)
    expect(showError).not.toHaveBeenCalled()
  })

  it('should keep the dialog open when the restart fails', async () => {
    lessonService.restartStoryAttempt.mockResolvedValue(failWith(500))
    const { result } = Hook({ livesCount: 0 })

    await act(() => result.current.handleRestart())

    expect(showError).toHaveBeenCalledWith(SAVE_ERROR_MESSAGE)
    expect(lessonService.fetchStoryAttempt).not.toHaveBeenCalled()
    expect(result.current.isEnergyDialogOpen).toBe(true)
  })

  it('should leave to the space without removing the attempt', () => {
    const { result } = Hook({ continuationPosition: 1 })

    act(() => result.current.handleLeave())

    expect(goTo).toHaveBeenCalledWith(ROUTES.space)
    expect(lessonService.restartStoryAttempt).not.toHaveBeenCalled()
    expect(lessonService.completeStoryAttempt).not.toHaveBeenCalled()
  })

  it('should keep counting the seconds saved before a reload', () => {
    localStorage.setItem(getStorySecondsKey(STAR_ID), JSON.stringify('30'))

    Hook()
    act(() => jest.advanceTimersByTime(2000))

    expect(localStorage.getItem(getStorySecondsKey(STAR_ID))).toBe(JSON.stringify('32'))
  })
})
