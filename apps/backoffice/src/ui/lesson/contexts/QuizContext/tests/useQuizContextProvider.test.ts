import { act, renderHook } from '@testing-library/react'

import {
  BlockAssemblyQuestionsFaker,
  BlockExecutionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'

import { useQuizContextProvider } from '../useQuizContextProvider'

const mockSetCanExecute = jest.fn()

jest.mock('@/ui/global/stores/ActionButtonStore', () => ({
  useActionButtonStore: () => ({
    useCanExecute: () => ({ setCanExecute: mockSetCanExecute }),
    useIsFailure: () => ({ setIsFailure: jest.fn() }),
    useIsSuccessful: () => ({ setIsSuccessful: jest.fn() }),
  }),
}))

describe('useQuizContextProvider', () => {
  const assembly = BlockAssemblyQuestionsFaker.fakeDto()
  const execution = BlockExecutionQuestionsFaker.fakeDto({
    inputs: ['Ana'],
    scene: {
      kind: 'lottie',
      file: 'panel.json',
      description: 'Painel da nave',
      reactions: [{ when: 'any-output', segment: [0, 10], showValue: true }],
    },
  })

  const Hook = () => renderHook(() => useQuizContextProvider([assembly, execution]))

  it('should load block questions and give back the same dtos', () => {
    const { result } = Hook()

    expect(result.current.questions.map((question) => question.data.dto)).toEqual([
      assembly,
      execution,
    ])
  })

  it('should reorder block questions keeping their dtos', () => {
    const { result } = Hook()

    act(() => {
      result.current.reorderQuestions(
        [...result.current.questions].reverse(),
        execution.id as string,
        assembly.id as string,
      )
    })

    expect(result.current.questions.map((question) => question.data.dto)).toEqual([
      execution,
      assembly,
    ])
    expect(mockSetCanExecute).toHaveBeenCalledWith(true)
  })
})
