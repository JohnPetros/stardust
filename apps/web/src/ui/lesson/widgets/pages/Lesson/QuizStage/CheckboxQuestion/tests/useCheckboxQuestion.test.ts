import { act, renderHook } from '@testing-library/react'

import { UserAnswer } from '@stardust/core/global/structures'

import { useCheckboxQuestion } from '../useCheckboxQuestion'

type Params = Parameters<typeof useCheckboxQuestion>[0]

describe('useCheckboxQuestion', () => {
  let setUserAnswer: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useCheckboxQuestion({
        isReadOnly: false,
        userAnswer: UserAnswer.create(),
        setUserAnswer,
        ...params,
      }),
    )

  beforeEach(() => {
    setUserAnswer = jest.fn()
  })

  it('should add the checked option to the answer', () => {
    const { result } = Hook({ userAnswer: UserAnswer.create(['a']) })

    act(() => result.current.handleCheckboxChange('b'))

    expect(setUserAnswer.mock.calls[0][0].value).toEqual(['a', 'b'])
  })

  it('should leave the question unanswered when the last option is unchecked', () => {
    const { result } = Hook({ userAnswer: UserAnswer.create(['a']) })

    act(() => result.current.handleCheckboxChange('a'))

    expect(setUserAnswer.mock.calls[0][0].isAnswered.isTrue).toBe(false)
  })

  it('should start empty once the answer is cleared to try again', () => {
    const { result } = Hook()

    expect(result.current.checkedOptions).toEqual([])
    expect(result.current.isVerified).toBe(false)
  })

  it('should not change a verified answer', () => {
    const userAnswer = UserAnswer.create(['a']).becomeVerified().becomeIncorrect()
    const { result } = Hook({ userAnswer })

    act(() => result.current.handleCheckboxChange('b'))

    expect(result.current.isVerified).toBe(true)
    expect(result.current.isCorrect).toBe(false)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })

  it('should show the approved answer without writing when read only', () => {
    const { result } = Hook({
      isReadOnly: true,
      answer: UserAnswer.create(['a', 'c']),
      userAnswer: UserAnswer.create(['b']),
    })

    act(() => result.current.handleCheckboxChange('b'))

    expect(result.current.checkedOptions).toEqual(['a', 'c'])
    expect(result.current.isCorrect).toBe(true)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })
})
