import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, ItemView } from '../ItemView'

describe('ItemView', () => {
  const onPointerDown = jest.fn()

  const View = (props?: Partial<Props>) =>
    render(
      <ItemView
        label='retorne x'
        marginLeft={0}
        labelBackground='gray'
        iconColor='gray'
        isDisabled={false}
        attributes={{
          role: 'button',
          tabIndex: 0,
          'aria-disabled': false,
          'aria-pressed': undefined,
          'aria-roledescription': 'sortable',
          'aria-describedby': '',
        }}
        listeners={{ onPointerDown }}
        {...props}
      />,
    )

  beforeEach(() => onPointerDown.mockClear())

  it('should forward the drag controls', async () => {
    View()

    await userEvent.click(screen.getByRole('button', { name: 'retorne x' }))

    expect(onPointerDown).toHaveBeenCalledTimes(1)
  })

  it('should drop the drag controls when disabled', async () => {
    View({ isDisabled: true })

    await userEvent.click(screen.getByText('retorne x'))

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(onPointerDown).not.toHaveBeenCalled()
  })
})
