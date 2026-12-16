import { act, renderHook } from '@testing-library/react'

import { UserAnswer } from '@stardust/core/global/structures'
import { SelectionQuestionsFaker } from '@stardust/core/lesson/entities/fakers'

import { useSelectionQuestion } from '../useSelectionQuestion'

type Params = Parameters<typeof useSelectionQuestion>[0]

describe('useSelectionQuestion', () => {
  const question = SelectionQuestionsFaker.fake({
    options: ['87.5', '7512.5', 'combustivel + distancia'],
    answer: '87.5',
  })
  const incorrect = UserAnswer.create('7512.5').becomeVerified().becomeIncorrect()
  const correct = UserAnswer.create('87.5').becomeVerified().becomeCorrect()
  let setUserAnswer: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(
      (props: Partial<Params>) =>
        useSelectionQuestion({
          question,
          isReadOnly: false,
          userAnswer: UserAnswer.create(),
          setUserAnswer,
          ...props,
        }),
      { initialProps: params ?? {} },
    )

  const findOption = (
    options: ReturnType<typeof useSelectionQuestion>['options'],
    label: string,
  ) => options.find((option) => option.label === label)

  beforeEach(() => {
    setUserAnswer = jest.fn()
  })

  it('should write an unverified answer when an option is selected', () => {
    const { result } = Hook()

    act(() => result.current.handleOptionSelect('7512.5'))

    const [userAnswer] = setUserAnswer.mock.calls[0]
    expect(userAnswer.value).toBe('7512.5')
    expect(userAnswer.isVerified.isTrue).toBe(false)
  })

  it('should mark the chosen option as selected', () => {
    const { result } = Hook({ userAnswer: UserAnswer.create('7512.5') })

    expect(findOption(result.current.options, '7512.5')?.state).toBe('selected')
    expect(findOption(result.current.options, '87.5')?.state).toBe('idle')
    expect(result.current.checkedOption).toBe('7512.5')
  })

  it('should lock the incorrect option and keep it locked after a new choice', () => {
    const { result, rerender } = Hook({ userAnswer: incorrect })

    expect(findOption(result.current.options, '7512.5')).toMatchObject({
      state: 'incorrect',
      isDisabled: true,
    })
    expect(findOption(result.current.options, '87.5')?.isDisabled).toBe(false)

    rerender({ userAnswer: UserAnswer.create('87.5') })

    expect(findOption(result.current.options, '7512.5')?.state).toBe('incorrect')
    expect(findOption(result.current.options, '87.5')?.state).toBe('selected')

    act(() => result.current.handleOptionSelect('7512.5'))

    expect(setUserAnswer).not.toHaveBeenCalled()
  })

  it('should lock every option after the answer is approved', () => {
    const { result } = Hook({ userAnswer: correct })

    act(() => result.current.handleOptionSelect('combustivel + distancia'))

    expect(findOption(result.current.options, '87.5')?.state).toBe('correct')
    expect(result.current.options.every((option) => option.isDisabled)).toBe(true)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })

  it('should show only the approved answer when read only, ignoring the store', () => {
    const { result } = Hook({
      isReadOnly: true,
      answer: UserAnswer.create('87.5'),
      userAnswer: incorrect,
    })

    act(() => result.current.handleOptionSelect('7512.5'))

    expect(findOption(result.current.options, '87.5')?.state).toBe('approved')
    expect(findOption(result.current.options, '7512.5')?.state).toBe('idle')
    expect(result.current.options.every((option) => option.isDisabled)).toBe(true)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })
})
