import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, SelectionQuestionView } from '../SelectionQuestionView'

describe('SelectionQuestionView', () => {
  const onOptionSelect = jest.fn()

  const View = (props?: Partial<Props>) =>
    render(
      <SelectionQuestionView
        options={[
          { label: '87.5', state: 'idle', isDisabled: false },
          { label: '7512.5', state: 'incorrect', isDisabled: true },
        ]}
        checkedOption={null}
        isReadOnly={false}
        onOptionSelect={onOptionSelect}
        {...props}
      />,
    )

  beforeEach(() => onOptionSelect.mockClear())

  it('should list the options as a radio group', () => {
    View()

    expect(screen.getByRole('radiogroup', { name: 'Alternativas' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(2)
  })

  it('should select an enabled option by click and by Space', async () => {
    const user = userEvent.setup()
    View()

    await user.click(screen.getByRole('radio', { name: '87.5' }))
    await user.keyboard(' ')

    expect(onOptionSelect).toHaveBeenCalledTimes(2)
    expect(onOptionSelect).toHaveBeenCalledWith('87.5')
  })

  it('should announce the locked option and not select it', async () => {
    View()
    const locked = screen.getByRole('radio', {
      name: /Incorreta · a nave perdeu 1 de energia/,
    })

    await userEvent.click(locked)

    expect(locked).toHaveAttribute('aria-disabled', 'true')
    expect(onOptionSelect).not.toHaveBeenCalled()
  })

  it('should show the approved answer without interaction when read only', async () => {
    View({
      isReadOnly: true,
      checkedOption: '87.5',
      options: [
        { label: '87.5', state: 'approved', isDisabled: true },
        { label: '7512.5', state: 'idle', isDisabled: true },
      ],
    })
    const approved = screen.getByRole('radio', { name: /Resposta aprovada/ })

    await userEvent.click(approved)

    expect(approved).toBeChecked()
    screen.getAllByRole('radio').forEach((radio) => expect(radio).toBeDisabled())
    expect(onOptionSelect).not.toHaveBeenCalled()
  })
})
