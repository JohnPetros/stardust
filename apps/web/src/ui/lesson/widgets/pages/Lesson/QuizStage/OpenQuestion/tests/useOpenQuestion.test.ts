import { act, renderHook } from '@testing-library/react'

import { UserAnswer } from '@stardust/core/global/structures'
import { OpenQuestionsFaker } from '@stardust/core/lesson/entities/fakers'

import { useOpenQuestion } from '../useOpenQuestion'

type Params = Parameters<typeof useOpenQuestion>[0]

describe('useOpenQuestion', () => {
  const question = OpenQuestionsFaker.fake({
    answers: ['var', 'escreva'],
    lines: [
      { number: 1, texts: ['input', 'x = 1'], indentation: 0 },
      { number: 2, texts: ['input'], indentation: 1 },
    ],
  })
  let setUserAnswer: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useOpenQuestion({
        question,
        isReadOnly: false,
        userAnswer: UserAnswer.create(),
        setUserAnswer,
        ...params,
      }),
    )

  const getInputValues = (lines: ReturnType<typeof useOpenQuestion>['lines']) =>
    lines
      .flatMap((line) => line.blocks)
      .flatMap((block) => (block.type === 'input' ? [block.value] : []))

  beforeEach(() => {
    setUserAnswer = jest.fn()
  })

  it('should build the code lines with their empty inputs', () => {
    const { result } = Hook()

    expect(result.current.lines.map((line) => line.indentation)).toEqual([0, 1])
    expect(result.current.lines[0].blocks.map((block) => block.type)).toEqual([
      'input',
      'text',
    ])
    expect(getInputValues(result.current.lines)).toEqual(['', ''])
  })

  it('should write the answers of every input', () => {
    const { result } = Hook()

    act(() => result.current.handleInputChange('var', 0))

    expect(setUserAnswer.mock.calls[0][0].value).toEqual(['var', ''])
  })

  it('should leave the question unanswered when every input is cleared', () => {
    const { result } = Hook({ userAnswer: UserAnswer.create(['v', '']) })

    act(() => result.current.handleInputChange('', 0))

    expect(setUserAnswer.mock.calls[0][0].isAnswered.isTrue).toBe(false)
  })

  it('should not change a verified answer', () => {
    const userAnswer = UserAnswer.create(['let', 'x']).becomeVerified()
    const { result } = Hook({ userAnswer })

    act(() => result.current.handleInputChange('var', 0))

    expect(result.current.isCorrect).toBe(false)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })

  it('should show the approved answer without writing when read only', () => {
    const { result } = Hook({
      isReadOnly: true,
      answer: UserAnswer.create(['var', 'escreva']),
      userAnswer: UserAnswer.create(['x', 'y']),
    })

    act(() => result.current.handleInputChange('z', 0))

    expect(getInputValues(result.current.lines)).toEqual(['var', 'escreva'])
    expect(result.current.isCorrect).toBe(true)
    expect(setUserAnswer).not.toHaveBeenCalled()
  })
})
