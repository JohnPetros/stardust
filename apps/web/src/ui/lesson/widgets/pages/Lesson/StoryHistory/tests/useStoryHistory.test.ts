import { act, renderHook } from '@testing-library/react'

import { Integer, UserAnswer } from '@stardust/core/global/structures'
import {
  SelectionQuestionsFaker,
  StoryAttemptsFaker,
  TextBlocksFaker,
} from '@stardust/core/lesson/entities/fakers'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import { StorySequence, StorySequenceItem } from '@stardust/core/lesson/structures'

import { useStoryHistory } from '../useStoryHistory'

const questionPosition = 3

// Three text blocks, the question on the fourth position and a last text block.
const sequence = StorySequence.create(
  [
    TextBlocksFaker.fake(),
    TextBlocksFaker.fake(),
    TextBlocksFaker.fake(),
    SelectionQuestionsFaker.fake({ answer: 'A', options: ['A', 'B'] }),
    TextBlocksFaker.fake(),
  ].map((content, position) =>
    StorySequenceItem.create({ position: Integer.create(position), content }),
  ),
)

describe('useStoryHistory', () => {
  let scrollIntoView: jest.Mock

  function useHistoryWithScroll(props: Parameters<typeof useStoryHistory>[0]) {
    const history = useStoryHistory(props)
    history.endRef.current = { scrollIntoView } as unknown as HTMLDivElement
    return history
  }

  function Hook(
    attemptDto: Partial<StoryAttemptDto> = {},
    userAnswer = UserAnswer.create(),
    storySequence = sequence,
  ) {
    const attempt = StoryAttemptsFaker.fake(attemptDto)

    return renderHook(useHistoryWithScroll, {
      initialProps: { sequence: storySequence, attempt, userAnswer },
    })
  }

  const positions = (hook: ReturnType<typeof Hook>) =>
    hook.result.current.entries.map((entry) => entry.position)

  beforeEach(() => {
    scrollIntoView = jest.fn()
  })

  it('should show the blocks up to the current text block', () => {
    const hook = Hook({ continuationPosition: 2 })

    expect(positions(hook)).toEqual([0, 1, 2])
    expect(hook.result.current.entries.at(-1)?.isCurrent).toBe(true)
  })

  it('should leave the current question out of the history', () => {
    const hook = Hook({ continuationPosition: questionPosition })

    expect(positions(hook)).toEqual([0, 1, 2])
  })

  it('should not reveal the next block while the approval is on screen', () => {
    const approved = UserAnswer.create('A').becomeVerified().becomeCorrect()
    const hook = Hook({ continuationPosition: questionPosition + 1 }, approved)

    expect(positions(hook)).toEqual([0, 1, 2])
  })

  it('should list the approved question with its answer once it is passed', () => {
    const hook = Hook({
      continuationPosition: questionPosition + 1,
      approvedAnswers: [{ questionPosition, answer: 'A' }],
    })

    expect(positions(hook)).toEqual([0, 1, 2, 3, 4])
    expect(hook.result.current.entries[questionPosition].answer?.value).toBe('A')
  })

  describe('highlighted block', () => {
    // A text, a Lottie that follows one block and two texts after it.
    const highlighted = StorySequence.create(
      [
        TextBlocksFaker.fake({ type: 'default' }),
        TextBlocksFaker.fake({
          type: 'lottie',
          lottie: { fileName: 'hangar.json', highlightedBlocksCount: 1 },
        }),
        TextBlocksFaker.fake({ type: 'default' }),
        TextBlocksFaker.fake({ type: 'default' }),
      ].map((content, position) =>
        StorySequenceItem.create({ position: Integer.create(position), content }),
      ),
    )
    const at = (continuationPosition: number) =>
      Hook({ continuationPosition }, UserAnswer.create(), highlighted)

    it('should keep it apart while it is the current block', () => {
      expect(positions(at(1))).toEqual([0])
    })

    it('should keep it apart while it follows a later current block', () => {
      const hook = at(2)

      expect(positions(hook)).toEqual([0, 2])
      expect(hook.result.current.entries.at(-1)?.isCurrent).toBe(true)
    })

    it('should list it in its own position once its reach is over', () => {
      expect(positions(at(3))).toEqual([0, 1, 2, 3])
    })

    it('should list it when the story is over, even within its reach', () => {
      const shortStory = StorySequence.create(highlighted.items.slice(0, 3))
      const hook = Hook({ continuationPosition: 3 }, UserAnswer.create(), shortStory)

      expect(positions(hook)).toEqual([0, 1, 2])
    })
  })

  it('should scroll to each new position', () => {
    const userAnswer = UserAnswer.create()
    const hook = Hook({ continuationPosition: 1 }, userAnswer)

    hook.rerender({
      sequence,
      attempt: StoryAttemptsFaker.fake({ continuationPosition: 2 }),
      userAnswer,
    })

    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'smooth', block: 'end' })

    hook.rerender({
      sequence,
      attempt: StoryAttemptsFaker.fake({ continuationPosition: questionPosition }),
      userAnswer,
    })

    expect(scrollIntoView).toHaveBeenLastCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
  })

  it('should be empty before the story is loaded, as on the server', () => {
    const { result } = renderHook(() =>
      useStoryHistory({
        sequence: null,
        attempt: null,
        userAnswer: UserAnswer.create(),
      }),
    )

    expect(result.current.entries).toEqual([])
  })

  describe('scroll marker', () => {
    let notify: (isIntersecting: boolean) => void
    const disconnect = jest.fn()

    beforeEach(() => {
      global.IntersectionObserver = jest.fn((callback) => {
        notify = (isIntersecting) =>
          callback(
            [{ isIntersecting } as IntersectionObserverEntry],
            {} as IntersectionObserver,
          )
        return { observe: jest.fn(), disconnect, unobserve: jest.fn() }
      }) as unknown as typeof IntersectionObserver
    })

    it('should flag the history as scrolled only while the top marker is out of view', () => {
      const { result } = renderHook(() => {
        const history = useStoryHistory({
          sequence: null,
          attempt: null,
          userAnswer: UserAnswer.create(),
        })
        history.topRef.current = document.createElement('div')
        return history
      })

      expect(result.current.isScrolled).toBe(false)

      act(() => notify(false))
      expect(result.current.isScrolled).toBe(true)

      act(() => notify(true))
      expect(result.current.isScrolled).toBe(false)
    })

    it('should stop watching the marker when unmounted', () => {
      const { unmount } = renderHook(() => {
        const history = useStoryHistory({
          sequence: null,
          attempt: null,
          userAnswer: UserAnswer.create(),
        })
        history.topRef.current = document.createElement('div')
        return history
      })

      unmount()

      expect(disconnect).toHaveBeenCalled()
    })
  })
})
