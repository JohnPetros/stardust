import Image from 'next/image'

import { AnimatedProgressBar } from '@/ui/global/widgets/components/AnimatedProgressBar'
import { Icon } from '@/ui/global/widgets/components/Icon'
import { NotesDrawer } from '@/ui/global/widgets/components/NotesDrawer'
import { EnergyCounter } from './EnergyCounter'
import { RestartStoryButton } from './RestartStoryButton'

const BUTTON_STYLES =
  'flex size-[44px] flex-none items-center justify-center rounded-theme border border-transparent text-theme-text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-action lg:size-8 lg:border-theme-border'

const PROGRESS_STYLES =
  'min-w-0 flex-1 [&_[role=progressbar]]:rounded-[6px] [&_[role=progressbar]]:bg-theme-surface [&_[role=progressbar]>*]:bg-theme-action'

type Props = {
  planet: { name: string; image: string; concept: string | null } | null
  progress: number
  passedBlocksCount: number
  blocksCount: number
  livesCount: number
  isMobile: boolean
  isBusy: boolean
  onLeave: () => void
  onRestart: () => void
}

export const LessonHeaderView = ({
  planet,
  progress,
  passedBlocksCount,
  blocksCount,
  livesCount,
  isMobile,
  isBusy,
  onLeave,
  onRestart,
}: Props) => {
  return (
    <header className='flex h-14 w-full flex-none items-center gap-2 border-b border-theme-border-quiet bg-theme-background px-3 lg:h-20 lg:gap-6 lg:px-10'>
      <button
        type='button'
        aria-label='Sair da história'
        onClick={onLeave}
        className={BUTTON_STYLES}
      >
        <Icon name='close' size={18} />
      </button>

      {!isMobile && planet && (
        <div className='flex items-center gap-3'>
          <Image
            src={planet.image}
            width={36}
            height={36}
            alt=''
            className='size-9 rounded-full object-cover'
          />
          <div>
            <p className='text-sm font-semibold text-theme-text-primary'>{planet.name}</p>
            {planet.concept && (
              <p className='text-xs font-medium text-theme-text-secondary'>
                {planet.concept}
              </p>
            )}
          </div>
        </div>
      )}

      <div className='flex min-w-0 flex-1 items-center gap-4'>
        <div className={PROGRESS_STYLES}>
          <AnimatedProgressBar value={progress} height={isMobile ? 10 : 12} />
        </div>
        {!isMobile && (
          <p className='text-xs font-medium text-theme-text-secondary'>
            {passedBlocksCount} de {blocksCount}
          </p>
        )}
      </div>

      <EnergyCounter livesCount={livesCount} />

      <RestartStoryButton isBusy={isBusy} onRestart={onRestart} />

      <NotesDrawer>
        <button type='button' aria-label='Abrir anotações' className={BUTTON_STYLES}>
          <svg
            aria-hidden='true'
            viewBox='0 0 24 24'
            className='size-[18px] fill-none stroke-current stroke-2'
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <rect x='5' y='3' width='14' height='18' rx='2' />
            <path d='M9 8h6M9 12h6' />
          </svg>
        </button>
      </NotesDrawer>
    </header>
  )
}
