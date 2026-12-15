import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, OpenQuestionView } from '../OpenQuestionView'

describe('OpenQuestionView', () => {
  const onInputChange = jest.fn()

  const View = (props?: Partial<Props>) =>
    render(
      <OpenQuestionView
        lines={[
          {
            key: 1,
            indentation: 0,
            blocks: [
              { key: '1-0', type: 'input', index: 0, answer: 'var', value: '' },
              { key: '1-1', type: 'text', text: 'x = 1' },
            ],
          },
        ]}
        isReadOnly={false}
        isVerified={false}
        isCorrect={false}
        onInputChange={onInputChange}
        {...props}
      />,
    )

  beforeEach(() => onInputChange.mockClear())

  it('should render the code texts and report what is typed', async () => {
    View()

    await userEvent.type(screen.getByRole('textbox', { name: 'Lacuna 1' }), 'v')

    expect(screen.getByText('x = 1')).toBeInTheDocument()
    expect(onInputChange).toHaveBeenCalledWith('v', 0)
  })

  it('should not accept typing when read only', async () => {
    View({ isReadOnly: true, isVerified: true, isCorrect: true })
    const input = screen.getByRole('textbox')

    await userEvent.type(input, 'v')

    expect(input).toHaveAttribute('readonly')
    expect(onInputChange).not.toHaveBeenCalled()
  })
})
