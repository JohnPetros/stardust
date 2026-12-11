'use client'

import type { RefObject } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { twMerge } from 'tailwind-merge'

import type { Id } from '@stardust/core/global/structures'
import type { Star as StarEntity } from '@stardust/core/space/entities'

import { Icon } from '@/ui/global/widgets/components/Icon'
import { VideoDialog } from '@/ui/global/widgets/components/VideoDialog'
import { AnimatedSign } from './AnimatedSign'
import { PlanetLock } from './PlanetLock'
import { Star } from './Star'
import type { PlanetVideoDialogState } from './usePlanet'

export type Props = {
  planetId: Id
  name: string
  concept: string | null
  image: string
  state: 'locked' | 'liberated' | 'opened'
  stars: StarEntity[]
  completedStarsCount: number
  starsCount: number
  previousPlanetName: string | null
  isOpenable: boolean
  isOpening: boolean
  isJustOpened: boolean
  isCurrent: boolean
  isAnimated: boolean
  currentItemRef: RefObject<HTMLDivElement | null>
  videoUrl: string | null
  videoDialog: PlanetVideoDialogState
  isReplayable: boolean
  buttonId: string
  onOpen: () => void
  onOpeningEnd: () => void
  onReplay: () => void
  onVideoDialogClose: () => void
}

const SIGN_TONE = {
  opened: 'success',
  liberated: 'reward',
  locked: 'quiet',
} as const

function DecorativeIcon({
  name,
  size = 16,
}: {
  name: 'lock' | 'check' | 'start'
  size?: number
}) {
  return (
    <span aria-hidden='true' className='inline-flex shrink-0'>
      <Icon name={name} size={size} />
    </span>
  )
}

function PlanetBadge({ state }: Pick<Props, 'state'>) {
  if (state !== 'liberated') return null

  return (
    <span className='col-start-2 row-start-1 text-xs font-medium text-theme-reward lg:col-span-2 lg:col-start-1 lg:row-start-3'>
      Próximo passo
    </span>
  )
}

function PlanetOpenedMark({ state }: Pick<Props, 'state'>) {
  if (state !== 'opened') return null

  return (
    <span className='mr-1 inline-flex items-center gap-1 align-top font-medium text-theme-accent-text lg:mr-1.5'>
      <DecorativeIcon name='check' size={14} />
      <span>
        Aberto <span aria-hidden='true'>·</span>
      </span>
    </span>
  )
}

// A cue inside the plate button, not a control of its own.
function PlanetReplayCue({ isReplayable }: Pick<Props, 'isReplayable'>) {
  if (!isReplayable) return null

  return (
    <span className='col-span-2 row-start-3 flex items-center gap-2 text-sm font-semibold text-theme-action lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:gap-1.5 lg:justify-self-start lg:text-xs'>
      <DecorativeIcon name='start' size={14} />
      Rever vídeo
    </span>
  )
}

function PlanetProgress({
  state,
  concept,
  previousPlanetName,
  completedStarsCount,
  starsCount,
}: Pick<
  Props,
  'state' | 'concept' | 'previousPlanetName' | 'completedStarsCount' | 'starsCount'
>) {
  if (state === 'locked') {
    return (
      <span className='col-span-2 row-start-2 flex items-start gap-1.5 text-xs text-theme-text-secondary'>
        <span className='mt-px'>
          <DecorativeIcon name='lock' />
        </span>
        <span>
          Conclua {previousPlanetName ?? 'o planeta anterior'} para liberar ·{' '}
          {completedStarsCount} de {starsCount}
        </span>
      </span>
    )
  }

  return (
    <span
      className={twMerge(
        'col-span-2 row-start-2 text-xs text-theme-text-secondary',
        state === 'opened' && 'lg:font-medium lg:text-theme-accent-text',
      )}
    >
      <PlanetOpenedMark state={state} />
      {concept && <span>{concept}</span>}
      {concept && <span aria-hidden='true'> · </span>}
      <span className='hidden lg:inline'>
        {completedStarsCount} de {starsCount} estrelas concluídas
      </span>
      <span className='lg:hidden'>
        {completedStarsCount} de {starsCount} concluídas
      </span>
    </span>
  )
}

function PlanetAction({ state }: Pick<Props, 'state'>) {
  if (state !== 'liberated') return null

  return (
    <span className='col-span-2 row-start-4 mt-2 flex h-theme-control w-fit items-center gap-theme-control-gap rounded-theme bg-theme-action px-theme-control-x text-sm font-medium text-theme-canvas'>
      <DecorativeIcon name='start' />
      Abrir planeta
    </span>
  )
}

function PlanetSign(props: Props) {
  const { name, state } = props

  return (
    <AnimatedSign tone={SIGN_TONE[state]}>
      <span
        className={twMerge(
          'grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 text-left',
          state === 'opened' && 'gap-y-2 lg:grid-cols-[auto_1fr] lg:gap-y-1',
        )}
      >
        <span className='col-start-1 row-start-1 flex items-center gap-3'>
          <strong className='text-lg font-semibold text-theme-text-primary'>
            {name}
          </strong>
        </span>
        <PlanetBadge state={state} />
        <PlanetProgress
          state={state}
          concept={props.concept}
          previousPlanetName={props.previousPlanetName}
          completedStarsCount={props.completedStarsCount}
          starsCount={props.starsCount}
        />
        <PlanetAction state={state} />
        <PlanetReplayCue isReplayable={props.isReplayable} />
      </span>
    </AnimatedSign>
  )
}

const ART_BOX_CLASS =
  'relative block h-[88px] w-[88px] shrink-0 lg:h-[140px] lg:w-[140px]'

// Centers the art box on the trail axis, 3.2rem from the left: the star connectors are
// 2rem wide and start at 2.2rem. The 44px and 70px are half of the art box above.
const TRAIL_AXIS_CLASS = 'ml-[calc(3.2rem-44px)] lg:ml-[calc(3.2rem-70px)]'

type PlanetArtLockProps = Pick<Props, 'state' | 'isJustOpened' | 'onOpeningEnd'>

function PlanetArtLock(props: PlanetArtLockProps) {
  return (
    <span className='absolute inset-0 grid place-content-center'>
      <PlanetLock
        planetState={props.state}
        isJustOpened={props.isJustOpened}
        onOpeningEnd={props.onOpeningEnd}
      />
    </span>
  )
}

function PlanetArt(props: PlanetArtLockProps & Pick<Props, 'image' | 'isAnimated'>) {
  const dimmedClass = props.state !== 'opened' && 'opacity-50'

  return (
    <span className={ART_BOX_CLASS}>
      <Image
        src={props.image}
        width={140}
        height={140}
        sizes='(min-width: 1024px) 140px, 88px'
        unoptimized={props.isAnimated}
        alt=''
        className={twMerge('transition-opacity', dimmedClass)}
      />
      <PlanetArtLock
        state={props.state}
        isJustOpened={props.isJustOpened}
        onOpeningEnd={props.onOpeningEnd}
      />
    </span>
  )
}

function PlanetBody(props: Props) {
  return (
    <span className='flex items-center gap-3 text-left'>
      <PlanetArt {...props} />
      <PlanetSign {...props} />
    </span>
  )
}

function getHeaderAction(props: Props) {
  if (props.isReplayable) {
    return {
      id: props.buttonId,
      'aria-label': `Rever vídeo de ${props.name}`,
      onClick: props.onReplay,
    }
  }

  if (!props.isOpenable) return null

  return {
    'aria-label': `Abrir planeta ${props.name}`,
    'aria-busy': props.isOpening,
    onClick: props.onOpen,
  }
}

function PlanetHeader(props: Props) {
  const action = getHeaderAction(props)

  if (!action) {
    return (
      <div className={TRAIL_AXIS_CLASS}>
        <PlanetBody {...props} />
      </div>
    )
  }

  // One element for both actions: the lock keeps running when the planet becomes opened.
  return (
    <button
      type='button'
      {...action}
      className={twMerge(
        'block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-theme-action',
        TRAIL_AXIS_CLASS,
      )}
    >
      <PlanetBody {...props} />
    </button>
  )
}

function PlanetStars({ planetId, stars }: Pick<Props, 'planetId' | 'stars'>) {
  return (
    <ul className='pl-[2.2rem]'>
      {stars.map((star, index) => (
        <li key={star.id.value}>
          <Star
            id={star.id}
            planetId={planetId}
            name={star.name}
            number={star.number}
            isChallenge={star.isChallenge.isTrue}
            previousStarNumber={stars[index - 1]?.number.value ?? null}
          />
        </li>
      ))}
    </ul>
  )
}

// Portaled to the body: the dialog backdrop is rendered in place and the map's stacking
// context would keep it under the page header and navigation.
function PlanetVideo(props: Props) {
  const { name, videoUrl, videoDialog, onVideoDialogClose } = props
  if (!videoUrl || !videoDialog.isOpen) return null

  return createPortal(
    <VideoDialog
      isOpen
      videoUrl={videoUrl}
      header={{ kind: 'planet', imageUrl: props.image, name, concept: props.concept }}
      note={
        videoDialog.isFirstOpening
          ? `A primeira estrela de ${name} já está disponível.`
          : null
      }
      skipLabel='Pular vídeo'
      onSkip={onVideoDialogClose}
      onClose={onVideoDialogClose}
      errorPrimaryAction={null}
    />,
    document.body,
  )
}

export const PlanetView = (props: Props) => {
  const { isCurrent, currentItemRef, planetId, stars } = props

  return (
    <div>
      <div ref={isCurrent ? currentItemRef : null}>
        <PlanetHeader {...props} />
      </div>
      <PlanetStars planetId={planetId} stars={stars} />
      <PlanetVideo {...props} />
    </div>
  )
}
