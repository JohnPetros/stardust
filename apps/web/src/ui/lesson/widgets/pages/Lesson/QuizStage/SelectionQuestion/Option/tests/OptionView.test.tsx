import * as RadioGroup from '@radix-ui/react-radio-group'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, OptionView } from '../OptionView'

describe('OptionView', () => {
  const onClick = jest.fn()
  const incorrectStatus = 'Incorreta · a nave perdeu 1 de energia'

  const View = (props?: Partial<Props>) =>
    render(
      <RadioGroup.Root>
        <OptionView
          label='87.5'
          appearance='idle'
          isProse={false}
          isDisabled={false}
          isReadOnly={false}
          onClick={onClick}
          {...props}
        />
      </RadioGroup.Root>,
    )

  beforeEach(() => onClick.mockClear())

  it.each([['idle'], ['selected'], ['correct']] as const)(
    'should render the %s state without status text',
    (appearance) => {
      View({ appearance })

      expect(screen.getByRole('radio', { name: '87.5' })).toBeInTheDocument()
      expect(screen.queryByText(incorrectStatus)).not.toBeInTheDocument()
      expect(screen.queryByText('Resposta aprovada')).not.toBeInTheDocument()
    },
  )

  it('should render the incorrect state as disabled with its status', () => {
    View({ appearance: 'incorrect', isDisabled: true })

    expect(screen.getByText(incorrectStatus)).toBeInTheDocument()
    expect(screen.getByRole('radio')).toHaveAttribute('aria-disabled', 'true')
  })

  it('should render the approved state with its status', () => {
    View({ appearance: 'approved', isDisabled: true, isReadOnly: true })

    expect(screen.getByText('Resposta aprovada')).toBeInTheDocument()
    expect(screen.getByRole('radio')).toBeDisabled()
  })

  it('should keep a locked option focusable for keyboard and screen readers', async () => {
    View({ appearance: 'locked', isDisabled: true })

    await userEvent.tab()

    expect(screen.getByRole('radio')).toHaveFocus()
  })

  it('should forward clicks', async () => {
    View()

    await userEvent.click(screen.getByRole('radio'))

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
