import { DragOverlay } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'

import { Dnd } from './Dnd'
import { Item } from './Item'
import type { DragAndDropListItem } from './useDragAndDropListQuestion'

export type Props = {
  items: DragAndDropListItem[]
  activeItem: DragAndDropListItem | null
  isReadOnly: boolean
  isVerified: boolean
  isCorrect: boolean
  onDragStart: (itemId: number) => void
  onDragEnd: (fromPosition: number, toPosition: number) => void
  onDragCancel: () => void
}

export const DragAndDropListQuestionView = ({
  items,
  activeItem,
  isReadOnly,
  isVerified,
  isCorrect,
  onDragStart,
  onDragEnd,
  onDragCancel,
}: Props) => {
  return (
    <Dnd onDragCancel={onDragCancel} onDragEnd={onDragEnd} onDragStart={onDragStart}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className='mx-auto w-full space-y-2'>
          {items.map((item) => (
            <Item
              key={item.id}
              id={item.id}
              label={item.label}
              isActive={activeItem?.id === item.id}
              isReadOnly={isReadOnly}
              isVerified={isVerified}
              isCorrect={isCorrect}
            />
          ))}
        </div>
      </SortableContext>

      <DragOverlay>
        {activeItem ? (
          <Item id={activeItem.id} label={activeItem.label} isActive={true} />
        ) : null}
      </DragOverlay>
    </Dnd>
  )
}
