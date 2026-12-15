import { act, renderHook } from '@testing-library/react'

import { SortableList, UserAnswer } from '@stardust/core/global/structures'
import { DragAndDropListQuestionsFaker } from '@stardust/core/lesson/entities/fakers'

import { useDragAndDropListQuestion } from '../useDragAndDropListQuestion'

type Params = Parameters<typeof useDragAndDropListQuestion>[0]

describe('useDragAndDropListQuestion', () => {
  const question = DragAndDropListQuestionsFaker.fake({
    items: [
      { position: 1, label: 'um' },
      { position: 2, label: 'dois' },
      { position: 3, label: 'três' },
    ],
  })
  const initialIds = question.sortableList.items.map(
    (item) => item.originalPosition.value,
  )
  let setUserAnswer: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(
      (props: Partial<Params>) =>
        useDragAndDropListQuestion({
          question,
          isReadOnly: false,
          userAnswer: UserAnswer.create(),
          setUserAnswer,
          ...props,
        }),
      { initialProps: params ?? {} },
    )

  beforeEach(() => {
    setUserAnswer = jest.fn()
  })

  it('should write the sorted list as the answer after a drag', () => {
    const { result } = Hook()

    act(() => result.current.handleDragEnd(initialIds[0], initialIds[2]))

    const [userAnswer] = setUserAnswer.mock.calls[0]
    expect(SortableList.isSoratableList(userAnswer.value)).toBe(true)
    expect(
      (userAnswer.value as SortableList).items.map((item) => item.originalPosition.value),
    ).toEqual([initialIds[1], initialIds[2], initialIds[0]])
  })

  it('should follow the answer and return to the initial order once it is cleared', () => {
    const movedList = SortableList.create(
      [...question.sortableList.items].reverse(),
      false,
    )
    const { result, rerender } = Hook({ userAnswer: UserAnswer.create(movedList) })

    expect(result.current.items.map((item) => item.id)).toEqual([...initialIds].reverse())

    rerender({ userAnswer: UserAnswer.create() })

    expect(result.current.items.map((item) => item.id)).toEqual(initialIds)
  })

  it('should keep the dragged item while it is being dragged', () => {
    const { result } = Hook()

    act(() => result.current.handleDragStart(2))
    expect(result.current.activeItem).toEqual({ id: 2, label: 'dois' })

    act(() => result.current.handleDragCancel())
    expect(result.current.activeItem).toBeNull()
  })

  it('should not change a verified answer', () => {
    const { result } = Hook({
      userAnswer: UserAnswer.create(question.sortableList).becomeVerified(),
    })

    act(() => result.current.handleDragEnd(1, 2))

    expect(setUserAnswer).not.toHaveBeenCalled()
  })

  it('should order the items by the saved positions when read only', () => {
    const { result } = Hook({ isReadOnly: true, answer: UserAnswer.create([3, 1, 2]) })

    act(() => result.current.handleDragEnd(1, 2))

    expect(result.current.items.map((item) => item.label)).toEqual(['três', 'um', 'dois'])
    expect(result.current.isCorrect).toBe(true)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })
})
