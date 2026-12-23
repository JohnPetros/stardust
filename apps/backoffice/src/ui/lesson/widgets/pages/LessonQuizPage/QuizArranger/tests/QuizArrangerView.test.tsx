import { render, screen } from '@testing-library/react'

import {
  BlockAssemblyQuestionsFaker,
  BlockExecutionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'

import { QuizArrangerView } from '../QuizArrangerView'

jest.mock('@/ui/global/widgets/components/SortableList', () => ({
  SortableList: {
    Container: ({
      items,
      children,
    }: {
      items: unknown[]
      children: (items: unknown[]) => React.ReactNode
    }) => <div>{children(items)}</div>,
    Item: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  },
}))
jest.mock('@/ui/global/widgets/components/ConfirmDialog', () => ({
  ConfirmDialog: () => null,
}))

describe('QuizArrangerView', () => {
  it('should label the block question types', () => {
    const questions = [
      BlockAssemblyQuestionsFaker.fake(),
      BlockExecutionQuestionsFaker.fake(),
    ].map((question, index) => ({ id: `question-${index}`, data: question }))

    render(
      <QuizArrangerView
        questions={questions}
        selectedQuestionId='question-0'
        onSelectQuestion={jest.fn()}
        onRemoveQuestion={jest.fn()}
        onDragEnd={jest.fn()}
      />,
    )

    expect(screen.getByText('Montagem com blocos')).toBeInTheDocument()
    expect(screen.getByText('Execução com blocos')).toBeInTheDocument()
  })
})
