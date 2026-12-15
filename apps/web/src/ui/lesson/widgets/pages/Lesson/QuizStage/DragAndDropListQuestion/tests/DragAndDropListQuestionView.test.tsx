import { render, screen } from '@testing-library/react'

import { type Props, DragAndDropListQuestionView } from '../DragAndDropListQuestionView'

describe('DragAndDropListQuestionView', () => {
  const View = (props?: Partial<Props>) =>
    render(
      <DragAndDropListQuestionView
        items={[
          { id: 2, label: 'dois' },
          { id: 1, label: 'um' },
        ]}
        activeItem={null}
        isReadOnly={false}
        isVerified={false}
        isCorrect={false}
        onDragStart={jest.fn()}
        onDragEnd={jest.fn()}
        onDragCancel={jest.fn()}
        {...props}
      />,
    )

  it('should list the draggable items in the given order', () => {
    View()

    const items = screen.getAllByRole('button')
    expect(items.map((item) => item.textContent)).toEqual(['dois', 'um'])
  })

  it('should list the items without drag controls when read only', () => {
    View({ isReadOnly: true, isVerified: true, isCorrect: true })

    expect(screen.getByText('dois')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
