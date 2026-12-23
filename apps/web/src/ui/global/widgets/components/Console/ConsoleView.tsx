'use client'

import { Tooltip } from '../Tooltip'
import { AnimatedPanel } from './AnimatedPanel'
import { Icon } from '../Icon'

export type Props = {
  outputs: string[]
  isOpen: boolean
  panelHeight: string
  onDragDown: VoidFunction
  onClose: VoidFunction
  positionMode: 'absolute' | 'fixed'
  /** For a short panel: the list scrolls, so the panel is closed by its button only. */
  isScrollable?: boolean
}

export const ConsoleView = ({
  outputs,
  isOpen,
  panelHeight,
  onDragDown,
  onClose,
  positionMode,
  isScrollable = false,
}: Props) => {
  const positionClassName =
    positionMode === 'fixed'
      ? 'fixed bottom-0 left-0 z-50 w-screen cursor-pointer rounded-t-lg bg-gray-700'
      : 'absolute -bottom-4 w-full cursor-pointer rounded-t-lg bg-gray-700'

  return (
    <AnimatedPanel
      isOpen={isOpen}
      height={panelHeight}
      onDragDown={onDragDown}
      isDraggable={!isScrollable}
      className={positionClassName}
    >
      <div className='border-b border-gray-400 px-6 py-2'>
        <span className='mx-auto block h-[2px] w-1/6 rounded-md bg-gray-400' />
        <div className='mt-1 flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <strong className='text-gray-200'>Saída</strong>
          </div>
          <Tooltip direction='bottom' content='Fechar console'>
            <button
              type='button'
              aria-label='Fechar console'
              onClick={onClose}
              tabIndex={isOpen ? undefined : -1}
            >
              <Icon
                name='simple-arrow-down'
                className='text-lg text-gray-400'
                weight='bold'
              />
            </button>
          </Tooltip>
        </div>
      </div>

      {outputs.length > 0 ? (
        <ul className={isScrollable ? 'max-h-14 overflow-y-auto px-6 py-2' : 'px-6 py-2'}>
          {outputs.map((output, index) => (
            <li key={`${index}-${output}`} className='block text-sm text-gray-300'>
              {output}
            </li>
          ))}
        </ul>
      ) : (
        <p className='block px-6 py-2 text-sm text-gray-300'>Sem saída</p>
      )}
    </AnimatedPanel>
  )
}
