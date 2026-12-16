import type { DraggableItem, DropZone } from '@stardust/core/lesson/structures'

import { Dnd } from './Dnd'
import { DropZoneBank } from './DropZoneBank'
import { DropZoneSlot } from './DropZoneSlot'
import { getItemWidth } from './getItemWidth'
import { Item } from './Item'
import type { DragAndDropLine } from './useDragAndDropQuestion'

export type Props = {
  lines: DragAndDropLine[]
  bankItems: DraggableItem[]
  activeItem: DraggableItem | null
  isReadOnly: boolean
  isVerified: boolean
  isCorrect: boolean
  onDragStart: (itemIndex: number) => void
  onDragEnd: (itemIndex: number, dropZone: DropZone) => void
  onDragCancel: () => void
}

export const DragAndDropQuestionView = ({
  lines,
  bankItems,
  activeItem,
  isReadOnly,
  isVerified,
  isCorrect,
  onDragStart,
  onDragEnd,
  onDragCancel,
}: Props) => {
  const itemState = { isReadOnly, isVerified, isCorrect }

  return (
    <Dnd
      activeItem={activeItem}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className='flex w-full flex-col items-center'>
        <ul className='px-6 md:w-max space-y-4 overflow-auto'>
          {lines.map((line) => (
            <li
              key={line.key}
              style={{ marginLeft: 24 * line.indentation }}
              className='flex items-center gap-3'
            >
              {line.blocks.map((block) =>
                block.type === 'text' ? (
                  <span key={block.key} className='font-code w-max text-gray-100'>
                    {block.text}
                  </span>
                ) : (
                  <div key={block.key}>
                    <DropZoneSlot index={block.index} item={block.item} {...itemState} />
                  </div>
                ),
              )}
            </li>
          ))}
        </ul>

        <ul className='mt-3 md:mt-12 flex w-full flex-wrap justify-center gap-3'>
          {bankItems.map((item) => {
            const itemWidth = getItemWidth(item.label.value)

            return (
              <DropZoneBank
                key={item.index.value}
                index={item.originalDropZoneIndex.value}
                hasItem={item.isDropped.isFalse}
                width={itemWidth}
              >
                <Item
                  index={item.index.value}
                  originalDropZoneIndex={item.originalDropZoneIndex.value}
                  label={item.label.value}
                  isActive={activeItem?.index.value === item.index.value}
                  width={itemWidth}
                  {...itemState}
                />
              </DropZoneBank>
            )
          })}
        </ul>
      </div>
    </Dnd>
  )
}
