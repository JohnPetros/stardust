import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, CheckboxQuestionView } from '../CheckboxQuestionView'

describe('CheckboxQuestionView', () => {
  const onCheckboxChange = jest.fn()

  const View = (props?: Partial<Props>) =>
    render(
      <CheckboxQuestionView
        options={['soma', 'texto']}
        checkedOptions={['soma']}
        isReadOnly={false}
        isVerified={false}
        isCorrect={false}
        onCheckboxChange={onCheckboxChange}
        {...props}
      />,
    )

  beforeEach(() => onCheckboxChange.mockClear())

  it('should list the options with their checked state', () => {
    View()

    expect(screen.getByRole('checkbox', { name: 'soma' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'texto' })).not.toBeChecked()
  })

  it('should report the option that was clicked', async () => {
    View()

    await userEvent.click(screen.getByRole('checkbox', { name: 'texto' }))

    expect(onCheckboxChange).toHaveBeenCalledWith('texto')
  })

  it('should not be interactive when read only', async () => {
    View({ isReadOnly: true, isVerified: true, isCorrect: true })

    await userEvent.click(screen.getByRole('checkbox', { name: 'texto' }))

    expect(onCheckboxChange).not.toHaveBeenCalled()
  })
})
