import type { RefObject } from 'react'
import Image from 'next/image'
import { twMerge } from 'tailwind-merge'

import { Button } from '@/ui/global/widgets/components/Button'
import * as Dialog from '@/ui/global/widgets/components/Dialog'
import { Icon } from '@/ui/global/widgets/components/Icon'
import type { VideoDialogState } from './useVideoDialog'

export type VideoDialogHeader =
  | { kind: 'planet'; imageUrl: string; name: string; concept: string | null }
  | { kind: 'plain'; title: string }

export type VideoDialogErrorAction = {
  label: string
  onClick: () => void
}

export type Props = {
  isOpen: boolean
  videoUrl: string
  header: VideoDialogHeader
  note: string | null
  skipLabel: string
  errorPrimaryAction: VideoDialogErrorAction | null
  videoRef: RefObject<HTMLVideoElement | null>
  state: VideoDialogState
  isMuted: boolean
  isPaused: boolean
  currentTime: number
  duration: number
  onSkip: () => void
  onClose: () => void
  onCanPlay: () => void
  onVideoError: () => void
  onVideoEnded: () => void
  onTimeUpdate: () => void
  onTogglePlay: () => void
  onToggleSound: () => void
  onRetry: () => void
  onReplay: () => void
}

const ERROR_COPY = {
  planet: {
    detail: 'O planeta continua aberto e a primeira estrela, disponível.',
    note: 'Você pode fechar e rever o vídeo depois, pelo planeta.',
  },
  plain: {
    detail: 'Você pode seguir para os agradecimentos mesmo assim.',
    note: 'O vídeo continua disponível para rever depois, pelo encerramento.',
  },
} as const

const FOCUS_CLASS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-action'

// 44 px by the control height token: rem sizes shrink with the root font size on mobile.
const SQUARE_CLASS = twMerge(
  'flex h-theme-control w-[var(--theme-control-height)] shrink-0 items-center justify-center rounded-theme',
  FOCUS_CLASS,
)

const CONTROL_CLASS = twMerge(
  SQUARE_CLASS,
  'border border-theme-border text-theme-text-primary disabled:pointer-events-none disabled:opacity-40',
)

const OUTLINE_BUTTON_CLASS =
  'w-fit border border-theme-border bg-transparent px-5 text-theme-text-primary'

const TIME_CLASS = 'shrink-0 text-xs font-medium tabular-nums text-theme-text-secondary'

function formatTime(seconds: number) {
  const totalSeconds = Math.floor(seconds)
  const minutes = Math.floor(totalSeconds / 60)

  return `${minutes}:${String(totalSeconds % 60).padStart(2, '0')}`
}

function toProgress({ currentTime, duration }: Pick<Props, 'currentTime' | 'duration'>) {
  if (duration <= 0) return 0

  return Math.min(100, (currentTime / duration) * 100)
}

function getSubtitle(header: VideoDialogHeader) {
  if (header.kind === 'plain') return 'Vídeo de encerramento da trilha'
  if (!header.concept) return 'Vídeo de apresentação'

  return `${header.concept} · vídeo de apresentação`
}

function getVideoLabel(header: VideoDialogHeader) {
  if (header.kind === 'plain') return 'Vídeo de encerramento da trilha'

  return `Vídeo de apresentação de ${header.name}`
}

function Header({ header, onClose }: Pick<Props, 'header' | 'onClose'>) {
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex min-h-[var(--theme-control-height)] items-center gap-3'>
        {header.kind === 'planet' && (
          <Image
            src={header.imageUrl}
            width={40}
            height={40}
            alt=''
            className='h-10 w-10 shrink-0 object-contain'
          />
        )}
        <div className='flex min-w-0 flex-1 flex-col'>
          <Dialog.Title className='text-lg font-semibold leading-[1.222] text-theme-text-primary'>
            {header.kind === 'planet' ? header.name : header.title}
          </Dialog.Title>
          <span className='text-xs font-medium text-theme-text-secondary'>
            {getSubtitle(header)}
          </span>
        </div>
        <button
          type='button'
          aria-label='Fechar diálogo'
          onClick={onClose}
          className={twMerge(SQUARE_CLASS, 'text-theme-text-secondary')}
        >
          <Icon name='close' size={20} />
        </button>
      </div>
      <div aria-hidden='true' className='h-px bg-theme-border-quiet' />
    </div>
  )
}

function MutedChip() {
  return (
    <span className='absolute left-3 top-3 flex h-8 items-center gap-2 rounded-theme bg-theme-surface px-3 text-xs font-medium text-theme-text-primary'>
      <span aria-hidden='true' className='inline-flex'>
        <Icon name='speaker-off' size={14} />
      </span>
      Som desligado
    </span>
  )
}

function LoadingNotice() {
  return (
    <div
      role='status'
      className='relative flex flex-col items-center gap-3 text-xs font-medium text-theme-text-secondary'
    >
      <svg
        aria-hidden='true'
        width={32}
        height={32}
        viewBox='0 0 24 24'
        fill='none'
        strokeWidth={2.4}
        strokeLinecap='round'
        className='animate-spin motion-reduce:animate-none'
      >
        <circle cx={12} cy={12} r={9} className='stroke-theme-border' />
        <path d='M12 3a9 9 0 0 1 9 9' className='stroke-theme-action' />
      </svg>
      Carregando vídeo…
    </div>
  )
}

function ReducedMotionAction({ onTogglePlay }: Pick<Props, 'onTogglePlay'>) {
  return (
    <Button onClick={onTogglePlay} className='w-fit px-6'>
      Reproduzir vídeo
    </Button>
  )
}

function ReplayAction({ onReplay }: Pick<Props, 'onReplay'>) {
  return (
    <Button
      onClick={onReplay}
      className={twMerge(OUTLINE_BUTTON_CLASS, 'gap-theme-control-gap bg-theme-surface')}
    >
      <span aria-hidden='true' className='inline-flex -scale-x-100'>
        <Icon name='reload' size={18} />
      </span>
      Assistir de novo
    </Button>
  )
}

function ErrorNotice({ header, onRetry }: Pick<Props, 'header' | 'onRetry'>) {
  return (
    <div
      role='alert'
      className='relative flex flex-col items-center gap-3 px-4 py-2 text-center text-theme-text-secondary'
    >
      <span aria-hidden='true' className='inline-flex'>
        <Icon name='alert' size={32} weight='normal' />
      </span>
      <p className='text-base font-semibold text-theme-text-primary'>
        Não foi possível carregar o vídeo
      </p>
      <p className='text-xs'>{ERROR_COPY[header.kind].detail}</p>
      <Button onClick={onRetry} className={OUTLINE_BUTTON_CLASS}>
        Tentar novamente
      </Button>
    </div>
  )
}

function StageOverlay(
  props: Pick<Props, 'state' | 'header' | 'onTogglePlay' | 'onReplay' | 'onRetry'>,
) {
  const overlays = {
    loading: <LoadingNotice />,
    playing: null,
    muted: <MutedChip />,
    reduced: <ReducedMotionAction onTogglePlay={props.onTogglePlay} />,
    ended: <ReplayAction onReplay={props.onReplay} />,
    error: <ErrorNotice header={props.header} onRetry={props.onRetry} />,
  }

  return overlays[props.state]
}

function Stage(props: Props) {
  return (
    <div className='relative flex aspect-video w-full shrink-0 flex-col items-center justify-center rounded-theme bg-theme-border-quiet'>
      {/* biome-ignore lint/a11y/useMediaCaption: the catalog videos have no caption tracks. */}
      <video
        ref={props.videoRef}
        src={props.videoUrl}
        aria-label={getVideoLabel(props.header)}
        playsInline
        preload='auto'
        onCanPlay={props.onCanPlay}
        onError={props.onVideoError}
        onEnded={props.onVideoEnded}
        onTimeUpdate={props.onTimeUpdate}
        className={twMerge(
          'absolute inset-0 h-full w-full rounded-theme object-contain',
          props.state === 'error' && 'invisible',
        )}
      />
      <StageOverlay {...props} />
    </div>
  )
}

function getPlayControl({ state, isPaused }: Pick<Props, 'state' | 'isPaused'>) {
  if (state === 'ended') {
    return { label: 'Reiniciar vídeo', icon: 'reload', size: 18 } as const
  }

  const isStopped = state === 'loading' || state === 'reduced' || isPaused

  if (isStopped) return { label: 'Reproduzir', icon: 'start', size: 16 } as const

  return { label: 'Pausar', icon: null, size: 16 } as const
}

// The canvas pause is two solid bars; the shared Icon only offers outline weights.
function PauseGlyph() {
  return (
    <svg
      aria-hidden='true'
      width={16}
      height={16}
      viewBox='0 0 24 24'
      fill='currentColor'
    >
      <rect x={6} y={4} width={4} height={16} rx={1} />
      <rect x={14} y={4} width={4} height={16} rx={1} />
    </svg>
  )
}

function Controls(props: Props) {
  const isLoading = props.state === 'loading'
  const playControl = getPlayControl(props)

  return (
    <div className='flex items-center gap-3'>
      <button
        type='button'
        aria-label={playControl.label}
        disabled={isLoading}
        onClick={props.onTogglePlay}
        className={CONTROL_CLASS}
      >
        <span
          aria-hidden='true'
          className={twMerge('inline-flex', props.state === 'ended' && '-scale-x-100')}
        >
          {playControl.icon ? (
            <Icon name={playControl.icon} size={playControl.size} />
          ) : (
            <PauseGlyph />
          )}
        </span>
      </button>
      <span className={twMerge(TIME_CLASS, isLoading && 'invisible')}>
        {formatTime(props.currentTime)}
      </span>
      <div
        aria-hidden='true'
        data-testid='video-track'
        className={twMerge(
          'h-1 min-w-0 flex-1 rounded bg-theme-border',
          isLoading && 'opacity-40',
        )}
      >
        <div
          data-testid='video-progress'
          className='h-1 rounded bg-theme-action'
          style={{ width: `${toProgress(props)}%` }}
        />
      </div>
      <span className={twMerge(TIME_CLASS, isLoading && 'invisible')}>
        {formatTime(props.duration)}
      </span>
      <button
        type='button'
        aria-label='Silenciar vídeo'
        aria-pressed={props.isMuted}
        onClick={props.onToggleSound}
        className={CONTROL_CLASS}
      >
        <span aria-hidden='true' className='inline-flex'>
          <Icon name={props.isMuted ? 'speaker-off' : 'speaker-on'} size={18} />
        </span>
      </button>
    </div>
  )
}

function getFooterAction(
  props: Pick<Props, 'state' | 'skipLabel' | 'errorPrimaryAction' | 'onSkip' | 'onClose'>,
) {
  const close = { label: 'Fechar', onClick: props.onClose, isPrimary: false }

  if (props.state === 'ended') return close

  if (props.state === 'error') {
    if (!props.errorPrimaryAction) return close
    return { ...props.errorPrimaryAction, isPrimary: true }
  }

  return { label: props.skipLabel, onClick: props.onSkip, isPrimary: false }
}

function Footer(props: Props) {
  const action = getFooterAction(props)
  const note = props.state === 'error' ? ERROR_COPY[props.header.kind].note : props.note

  return (
    <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
      {note && <p className='text-xs text-theme-text-secondary'>{note}</p>}
      <Button
        onClick={action.onClick}
        className={twMerge(
          action.isPrimary ? 'px-5' : OUTLINE_BUTTON_CLASS,
          'w-full shrink-0 sm:ml-auto sm:w-fit',
        )}
      >
        {action.label}
      </Button>
    </div>
  )
}

export const VideoDialogView = (props: Props) => {
  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) props.onClose()
  }

  return (
    <Dialog.Container open={props.isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Content
        className='max-h-[100dvh] max-w-[calc(720px+2rem)] overflow-y-auto p-4'
        animationClassName='flex flex-col gap-4 border-0 ring-1 ring-inset ring-theme-border-quiet'
      >
        <Header header={props.header} onClose={props.onClose} />
        <Stage {...props} />
        {props.state !== 'error' && <Controls {...props} />}
        <Footer {...props} />
      </Dialog.Content>
    </Dialog.Container>
  )
}
