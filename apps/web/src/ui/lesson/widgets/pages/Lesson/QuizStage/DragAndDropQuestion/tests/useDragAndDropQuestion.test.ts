import { act, renderHook } from '@testing-library/react'

import { UserAnswer } from '@stardust/core/global/structures'
import { DragAndDropQuestionsFaker } from '@stardust/core/lesson/entities/fakers'
import { DropZone } from '@stardust/core/lesson/structures'

import { useDragAndDropQuestion } from '../useDragAndDropQuestion'

type Params = Parameters<typeof useDragAndDropQuestion>[0]

describe('useDragAndDropQuestion', () => {
  const question = DragAndDropQuestionsFaker.fake({
    picture: 'panda.png',
    lines: [
      { number: 1, texts: ['var x =', 'dropZone'], indentation: 0 },
      { number: 2, texts: ['dropZone'], indentation: 1 },
    ],
    items: [
      { index: 1, label: 'um' },
      { index: 2, label: 'dois' },
      { index: 3, label: 'três' },
    ],
    correctItems: ['dois', 'um'],
  })
  const createSlot = (index: number) =>
    DropZone.create({ index, type: 'slot', hasItem: false })
  let setUserAnswer: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(
      (props: Partial<Params>) =>
        useDragAndDropQuestion({
          question,
          isReadOnly: false,
          userAnswer: UserAnswer.create(),
          setUserAnswer,
          ...props,
        }),
      { initialProps: params ?? {} },
    )

  const getSlotLabels = (lines: ReturnType<typeof useDragAndDropQuestion>['lines']) =>
    lines
      .flatMap((line) => line.blocks)
      .flatMap((block) =>
        block.type === 'slot' ? [block.item?.label.value ?? null] : [],
      )

  beforeEach(() => {
    setUserAnswer = jest.fn()
  })

  it('should only answer the question when every slot is filled', () => {
    const { result } = Hook()

    act(() => result.current.handleDragEnd(2, createSlot(1)))
    expect(setUserAnswer.mock.calls[0][0].isAnswered.isTrue).toBe(false)

    act(() => result.current.handleDragEnd(1, createSlot(2)))
    expect(setUserAnswer.mock.calls[1][0].value).toEqual(['dois', 'um'])
    expect(getSlotLabels(result.current.lines)).toEqual(['dois', 'um'])
  })

  it('should keep the filled slots while the answer is incomplete', () => {
    const { result, rerender } = Hook()

    act(() => result.current.handleDragEnd(2, createSlot(1)))
    rerender({ userAnswer: UserAnswer.create() })

    expect(getSlotLabels(result.current.lines)).toEqual(['dois', null])
  })

  it('should empty the slots when a verified answer is cleared to try again', () => {
    const { result, rerender } = Hook()

    act(() => result.current.handleDragEnd(2, createSlot(1)))
    rerender({ userAnswer: UserAnswer.create(['dois', 'três']).becomeVerified() })
    rerender({ userAnswer: UserAnswer.create() })

    expect(getSlotLabels(result.current.lines)).toEqual([null, null])
  })

  it('should not move items of a verified answer', () => {
    const { result } = Hook({
      userAnswer: UserAnswer.create(['um', 'dois']).becomeVerified(),
    })

    act(() => result.current.handleDragEnd(2, createSlot(1)))

    expect(setUserAnswer).not.toHaveBeenCalled()
  })

  it('should expose the item being dragged', () => {
    const { result } = Hook()

    act(() => result.current.handleDragStart(3))
    expect(result.current.activeItem?.label.value).toBe('três')

    act(() => result.current.handleDragCancel())
    expect(result.current.activeItem).toBeNull()
  })

  it('should place the saved answer in the slots when read only', () => {
    const { result } = Hook({
      isReadOnly: true,
      answer: UserAnswer.create(['dois', 'um']),
    })

    act(() => result.current.handleDragEnd(3, createSlot(1)))

    expect(getSlotLabels(result.current.lines)).toEqual(['dois', 'um'])
    expect(result.current.isCorrect).toBe(true)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })
})
