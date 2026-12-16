import { render, screen } from '@testing-library/react'

import { DragAndDrop } from '@stardust/core/lesson/structures'

import { type Props, DragAndDropQuestionView } from '../DragAndDropQuestionView'

describe('DragAndDropQuestionView', () => {
  // O embaralhamento do Core não termina com um único item.
  const bankItems = DragAndDrop.create([
    { index: 1, label: 'um' },
    { index: 2, label: 'dois' },
  ]).items

  const View = (props?: Partial<Props>) =>
    render(
      <DragAndDropQuestionView
        lines={[
          {
            key: 1,
            indentation: 0,
            blocks: [
              { key: '1-0', type: 'text', text: 'var x =' },
              { key: '1-1', type: 'slot', index: 1, item: null },
            ],
          },
        ]}
        bankItems={bankItems}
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

  it('should show the code and the draggable items of the bank', () => {
    View()

    expect(screen.getByText('var x =')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'um' })).toBeInTheDocument()
  })

  it('should show the items without drag controls when read only', () => {
    View({ isReadOnly: true, isVerified: true, isCorrect: true })

    expect(screen.getByText('um')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should keep the bank markup valid, without a list item inside another', () => {
    const { container } = View()

    expect(container.querySelectorAll('li li')).toHaveLength(0)
    expect(container.querySelectorAll('ul > ul')).toHaveLength(0)
  })
})
