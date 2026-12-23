import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'

import { StoryFooterView } from '../StoryFooterView'

jest.mock('@/ui/global/widgets/components/Animation', () => ({
  Animation: ({ name, hasLoop }: { name: string; hasLoop?: boolean }) => (
    <span data-testid='animation' data-name={name} data-loop={String(hasLoop)} />
  ),
}))

type Props = ComponentProps<typeof StoryFooterView>

describe('StoryFooterView', () => {
  let onAction: jest.Mock

  const View = (props: Partial<Props> = {}) =>
    render(
      <StoryFooterView state='continue' isBusy={false} onAction={onAction} {...props} />,
    )

  beforeEach(() => {
    onAction = jest.fn()
  })

  it.each([
    ['continue', 'Continuar'],
    ['check', 'Verificar resposta'],
    ['success', 'Continuar'],
    ['danger', 'Tentar novamente'],
  ] as const)('should trigger the action of the %s state', async (state, label) => {
    View({ state })

    await userEvent.click(screen.getByRole('button', { name: label }))

    expect(onAction).toHaveBeenCalledTimes(1)
  })

  it('should disable the verification without an answer', () => {
    View({ state: 'disabled' })

    expect(screen.getByRole('button', { name: 'Verificar resposta' })).toBeDisabled()
  })

  it('should announce the result of the answer', () => {
    const { rerender } = View({ state: 'success' })

    expect(screen.getByText('Resposta correta!')).toBeInTheDocument()

    rerender(<StoryFooterView state='danger' isBusy={false} onAction={onAction} />)

    expect(screen.getByText('Resposta incorreta')).toBeInTheDocument()
    expect(screen.getByText('A nave perdeu 1 de energia.')).toBeInTheDocument()
  })

  it('should block the button while busy', () => {
    View({ isBusy: true })

    expect(screen.getByRole('button')).toBeDisabled()
    expect(screen.queryByText('Continuar')).not.toBeInTheDocument()
  })

  it.each([
    ['success', 'feedback-success'],
    ['danger', 'feedback-danger'],
  ] as const)('should play the %s animation once', (state, name) => {
    View({ state })

    expect(screen.getByTestId('animation')).toHaveAttribute('data-name', name)
    expect(screen.getByTestId('animation')).toHaveAttribute('data-loop', 'false')
  })

  it('should not show an animation without feedback', () => {
    View({ state: 'continue' })

    expect(screen.queryByTestId('animation')).not.toBeInTheDocument()
  })

  it.each([
    ['success', 'Isso! A soma está certa.'],
    ['danger', 'Confira a soma. A nave perdeu 1 de energia.'],
  ] as const)('should explain the %s result when there is one', (state, detail) => {
    View({ state, feedbackDetail: detail })

    expect(screen.getByText(detail)).toBeInTheDocument()
    expect(screen.queryByText('A nave perdeu 1 de energia.')).not.toBeInTheDocument()
  })

  it('should leave the verification of a block question to its activity', () => {
    View({ state: 'disabled', isBlockQuestion: true })

    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: 'Verificar resposta' }),
    ).not.toBeInTheDocument()
  })
})
