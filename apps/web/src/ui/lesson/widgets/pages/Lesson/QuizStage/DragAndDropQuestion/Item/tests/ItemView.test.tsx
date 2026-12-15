import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, ItemView } from '../ItemView'

describe('ItemView', () => {
  const onPointerDown = jest.fn()

  const View = (props?: Partial<Props>) =>
    render(
      <ItemView
        label='um'
        isDisabled={false}
        isPlaceholder={false}
        textColor='text-gray-100'
        border='border-gray-10'
        attributes={{
          role: 'button',
          tabIndex: 0,
          'aria-disabled': false,
          'aria-pressed': undefined,
          'aria-roledescription': 'draggable',
          'aria-describedby': '',
        }}
        listeners={{ onPointerDown }}
        {...props}
      />,
    )

  beforeEach(() => onPointerDown.mockClear())

  it('should forward the drag controls', async () => {
    View()

    await userEvent.click(screen.getByRole('button', { name: 'um' }))

    expect(onPointerDown).toHaveBeenCalledTimes(1)
  })

  it('should drop the drag controls when disabled', async () => {
    View({ isDisabled: true })

    await userEvent.click(screen.getByText('um'))

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(onPointerDown).not.toHaveBeenCalled()
  })

  it('should leave only a placeholder while the item is dragged out of the bank', () => {
    View({ isPlaceholder: true })

    expect(screen.queryByText('um')).not.toBeInTheDocument()
  })
})
