import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, InputView } from '../InputView'

describe('InputView', () => {
  const View = (props?: Partial<Props>) =>
    render(
      <InputView
        aria-label='Lacuna 1'
        width='5.8ch'
        background='gray'
        maxLength={3}
        {...props}
      />,
    )

  it('should limit the typed text to the answer length', async () => {
    View()
    const input = screen.getByRole('textbox', { name: 'Lacuna 1' })

    await userEvent.type(input, 'vari')

    expect(input).toHaveValue('var')
  })

  it('should not accept typing when it is read only', async () => {
    View({ readOnly: true })
    const input = screen.getByRole('textbox')

    await userEvent.type(input, 'v')

    expect(input).toHaveValue('')
  })
})
