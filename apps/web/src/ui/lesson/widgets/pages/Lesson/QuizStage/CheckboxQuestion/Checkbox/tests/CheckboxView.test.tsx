import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, CheckboxView } from '../CheckboxView'

describe('CheckboxView', () => {
  const onCheckedChange = jest.fn()

  const View = (props?: Partial<Props>) =>
    render(
      <CheckboxView
        id='option'
        checkboxRef={createRef()}
        style='gray'
        isChecked={false}
        isLocked={false}
        onCheckedChange={onCheckedChange}
        onKeyDown={jest.fn()}
        {...props}
      >
        soma
      </CheckboxView>,
    )

  beforeEach(() => onCheckedChange.mockClear())

  it('should change when clicked', async () => {
    View()

    await userEvent.click(screen.getByRole('checkbox', { name: 'soma' }))

    expect(onCheckedChange).toHaveBeenCalledTimes(1)
  })

  it('should be announced as disabled and ignore clicks when locked', async () => {
    View({ isLocked: true, isChecked: true, style: 'green' })
    const checkbox = screen.getByRole('checkbox', { name: 'soma' })

    await userEvent.click(checkbox)
    await userEvent.tab()

    expect(checkbox).toHaveAttribute('aria-disabled', 'true')
    expect(checkbox).toBeChecked()
    expect(checkbox).not.toHaveFocus()
    expect(onCheckedChange).not.toHaveBeenCalled()
  })
})
