import { render, screen } from '@testing-library/react'

import {
  BlockAssemblyQuestionsFaker,
  SelectionQuestionsFaker,
} from '@stardust/core/lesson/entities/fakers'

import { StoryQuestionView } from '../StoryQuestionView'

jest.mock('../../StoryBlock', () => ({
  StoryBlock: ({ question }: { question: { stem: { value: string } } }) => (
    <p>{question.stem.value}</p>
  ),
}))

jest.mock('@/ui/global/widgets/components/CodeSnippet', () => ({
  CodeSnippet: ({ code, isRunnable }: { code: string; isRunnable: boolean }) => (
    <pre data-testid='code-snippet' data-runnable={isRunnable}>
      {code}
    </pre>
  ),
}))

describe('StoryQuestionView', () => {
  const question = SelectionQuestionsFaker.fake({ stem: 'O que será exibido?' })
  const Widget = ({ isReadOnly }: { isReadOnly?: boolean }) => (
    <button type='button' disabled={isReadOnly}>
      Alternativa
    </button>
  )

  it('should show the stem, the code and the answer widget', () => {
    render(<StoryQuestionView question={question} code='escreva(1)' Widget={Widget} />)

    expect(screen.getByRole('region', { name: 'Questão' })).toBeInTheDocument()
    expect(screen.getByText('O que será exibido?')).toBeInTheDocument()
    expect(screen.getByTestId('code-snippet')).toHaveTextContent('escreva(1)')
    expect(screen.getByTestId('code-snippet')).toHaveAttribute('data-runnable', 'false')
    expect(screen.getByRole('button', { name: 'Alternativa' })).toBeEnabled()
  })

  it('should not reserve a code area for a question without code', () => {
    render(<StoryQuestionView question={question} code={null} Widget={Widget} />)

    expect(screen.queryByTestId('code-snippet')).not.toBeInTheDocument()
  })

  it('should give the activity of a block question its handlers and the full width', () => {
    const onVerify = jest.fn()
    const BlockWidget = (props: { onVerify?: () => void }) => (
      <button type='button' onClick={props.onVerify}>
        Verificar resposta
      </button>
    )

    render(
      <StoryQuestionView
        question={BlockAssemblyQuestionsFaker.fake()}
        code={null}
        Widget={BlockWidget}
        onVerify={onVerify}
      />,
    )
    screen.getByRole('button', { name: 'Verificar resposta' }).click()

    expect(onVerify).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('region', { name: 'Questão' })).toHaveClass('max-w-[1440px]')
  })
})
