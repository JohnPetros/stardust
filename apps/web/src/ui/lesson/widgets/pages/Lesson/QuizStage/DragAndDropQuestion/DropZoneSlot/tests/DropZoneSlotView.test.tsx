import { render, screen } from '@testing-library/react'

import { type Props, DropZoneSlotView } from '../DropZoneSlotView'

describe('DropZoneSlotView', () => {
  const View = (props?: Partial<Props>) =>
    render(<DropZoneSlotView hasItem={false} borderColor='border-red-700' {...props} />)

  it('should render the empty slot with its verification color', () => {
    const { container } = View()

    expect(container.firstChild).toHaveClass('border-red-700', 'px-6')
  })

  it('should render the item of the slot', () => {
    const { container } = View({ hasItem: true, children: 'um' })

    expect(screen.getByText('um')).toBeInTheDocument()
    expect(container.firstChild).toHaveClass('px-0')
  })
})
