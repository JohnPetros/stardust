import type { RefObject } from 'react'

type Props = {
  containerRef: RefObject<HTMLDivElement | null>
  bankWidth: number | null
  isDimmed: boolean
  isFlat: boolean
  onBankClose: () => void
}

export const BlocklyCanvasView = ({
  containerRef,
  bankWidth,
  isDimmed,
  isFlat,
  onBankClose,
}: Props) => {
  return (
    <div data-testid='blockly-canvas' className='relative isolate h-full w-full'>
      <div
        ref={containerRef}
        data-flat-fields={isFlat}
        data-dimmed={isDimmed}
        className={`h-full w-full bg-theme-background ${isDimmed ? 'pointer-events-none opacity-45' : ''}`}
      />
      {bankWidth !== null && (
        <button
          type='button'
          aria-label='Fechar banco de blocos'
          onClick={onBankClose}
          style={{ left: Math.max(bankWidth - 44, 52) }}
          className='absolute top-0 z-30 flex size-[44px] items-center justify-center text-theme-text-primary lg:hidden'
        >
          <svg
            aria-hidden='true'
            viewBox='0 0 24 24'
            className='size-[18px] fill-none stroke-current stroke-2'
            strokeLinecap='round'
          >
            <path d='M6 6l12 12M18 6L6 18' />
          </svg>
        </button>
      )}
    </div>
  )
}
