import { render, screen } from '@testing-library/react'

import { UserAnswer } from '@stardust/core/global/structures'
import {
  CheckboxQuestionsFaker,
  DragAndDropListQuestionsFaker,
  DragAndDropQuestionsFaker,
  OpenQuestionsFaker,
  SelectionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'

import { StudentAnswerView } from '../StudentAnswerView'

const mockWidget =
  (name: string) =>
  ({ isReadOnly, answer }: { isReadOnly: boolean; answer: { value: string } }) => (
    <div data-testid={name} data-readonly={isReadOnly}>
      {answer.value}
    </div>
  )

jest.mock('../../../QuizStage/SelectionQuestion', () => ({
  SelectionQuestion: (props: never) => mockWidget('selection')(props),
}))
jest.mock('../../../QuizStage/CheckboxQuestion', () => ({
  CheckboxQuestion: (props: never) => mockWidget('checkbox')(props),
}))
jest.mock('../../../QuizStage/OpenQuestion', () => ({
  OpenQuestion: (props: never) => mockWidget('open')(props),
}))
jest.mock('../../../QuizStage/DragAndDropQuestion', () => ({
  DragAndDropQuestion: (props: never) => mockWidget('drag-and-drop')(props),
}))
jest.mock('../../../QuizStage/DragAndDropListQuestion', () => ({
  DragAndDropListQuestion: (props: never) => mockWidget('drag-and-drop-list')(props),
}))

jest.mock('@/ui/global/widgets/components/Mdx', () => ({
  Mdx: ({ children }: { children: string }) => <p>{children}</p>,
}))
jest.mock('@/ui/global/widgets/components/CodeSnippet', () => ({
  CodeSnippet: ({ code }: { code: string }) => <pre>{code}</pre>,
}))
jest.mock('@/ui/global/widgets/components/UserAvatar', () => ({
  UserAvatar: ({ avatarName }: { avatarName: string }) => (
    <span>{`Avatar ${avatarName}`}</span>
  ),
}))

describe('StudentAnswerView', () => {
  it.each([
    ['selection', () => SelectionQuestionsFaker.fake({ stem: 'Qual?' })],
    ['checkbox', () => CheckboxQuestionsFaker.fake({ stem: 'Qual?' })],
    ['open', () => OpenQuestionsFaker.fake({ stem: 'Qual?' })],
    [
      'drag-and-drop',
      () => DragAndDropQuestionsFaker.fake({ stem: 'Qual?', picture: 'panda.png' }),
    ],
    ['drag-and-drop-list', () => DragAndDropListQuestionsFaker.fake({ stem: 'Qual?' })],
  ])('should show the approved %s answer without interaction', (name, fakeQuestion) => {
    render(
      <StudentAnswerView question={fakeQuestion()} answer={UserAnswer.create('A')} />,
    )

    expect(screen.getByText('Você respondeu')).toBeInTheDocument()
    expect(screen.getByText('Qual?')).toBeInTheDocument()
    expect(screen.getByTestId(name)).toHaveAttribute('data-readonly', 'true')
    expect(screen.getByTestId(name)).toHaveTextContent('A')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should show the student avatar and the code of the question', () => {
    render(
      <StudentAnswerView
        question={SelectionQuestionsFaker.fake({ code: 'escreva(1)' })}
        answer={UserAnswer.create('A')}
        student={{ name: 'Apollo', image: 'apollo.png' }}
      />,
    )

    expect(screen.getByText('Avatar Apollo')).toBeInTheDocument()
    expect(screen.getByText('escreva(1)')).toBeInTheDocument()
  })
})
