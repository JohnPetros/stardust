'use client'

import Link from 'next/link'
import type { RefObject } from 'react'

import type { NavigationProvider } from '@stardust/core/global/interfaces'

import { ROUTES } from '@/constants'
import { Animation } from '@/ui/global/widgets/components/Animation'
import { AnimatedOpacity } from '@/ui/global/widgets/components/AnimatedOpacity'
import { AnimatedProgressBar } from '@/ui/global/widgets/components/AnimatedProgressBar'
import { Button } from '@/ui/global/widgets/components/Button'
import { Icon } from '@/ui/global/widgets/components/Icon'
import { VideoDialog } from '@/ui/global/widgets/components/VideoDialog'
import { ThanksToDeleguaTeam } from './ThanksToDeleguaTeam'
import { ThanksToEtec } from './ThanksToEtec'
import { ThanksToFamily } from './ThanksToFamily'
import { ThanksToUser } from './ThanksToUser'
import type { AnimatedProgressBarRef } from '@/ui/global/widgets/components/AnimatedProgressBar/types'

export type Props = {
  progressBarRef: RefObject<AnimatedProgressBarRef | null>
  activeThankIndex: number
  lastThankIndex: number
  videoUrl: string | null
  isClosingVideoVisible: boolean
  navigationProvider: NavigationProvider
  onClosingVideoExit: () => void
  onProgressBarAnimationEnd: () => void
  onSkipTextButtonClick: () => void
}

type ClosingVideoProps = Pick<Props, 'isClosingVideoVisible' | 'onClosingVideoExit'> & {
  videoUrl: string
}

// Every way out of the video (skip, close, Escape, end and failure) leads to the thanks.
function ClosingVideo({
  videoUrl,
  isClosingVideoVisible,
  onClosingVideoExit,
}: ClosingVideoProps) {
  return (
    <VideoDialog
      isOpen={isClosingVideoVisible}
      videoUrl={videoUrl}
      header={{ kind: 'plain', title: 'Encerramento' }}
      note='Depois do vídeo, você segue para os agradecimentos.'
      skipLabel='Pular para os agradecimentos'
      errorPrimaryAction={{
        label: 'Ir para os agradecimentos',
        onClick: onClosingVideoExit,
      }}
      onSkip={onClosingVideoExit}
      onClose={onClosingVideoExit}
      onEnded={onClosingVideoExit}
    />
  )
}

type ThanksProps = Omit<
  Props,
  'videoUrl' | 'isClosingVideoVisible' | 'onClosingVideoExit'
>

function Thanks({
  progressBarRef,
  activeThankIndex,
  lastThankIndex,
  navigationProvider,
  onProgressBarAnimationEnd,
  onSkipTextButtonClick,
}: ThanksProps) {
  return (
    <main className='flex flex-col h-full mx-auto max-w-2xl px-6 md:px-0'>
      {lastThankIndex !== activeThankIndex && (
        <AnimatedProgressBar
          key={activeThankIndex}
          ref={progressBarRef}
          value={0}
          height={12}
          onAnimationEnd={onProgressBarAnimationEnd}
        />
      )}
      {lastThankIndex === activeThankIndex && (
        <button type='button' onClick={navigationProvider.refresh}>
          <Icon name='reload' className='text-gray-50 mt-3' />
        </button>
      )}

      <div className='flex-1 mt-16 overflow-hidden'>
        <AnimatedOpacity
          isVisible={activeThankIndex === 0}
          delay={0.7}
          className='space-y-6 text-gray-50'
        >
          <ThanksToUser />
        </AnimatedOpacity>
        <AnimatedOpacity
          isVisible={activeThankIndex === 1}
          delay={0.7}
          className='space-y-6 text-gray-50'
        >
          <ThanksToEtec />
        </AnimatedOpacity>
        <AnimatedOpacity
          isVisible={activeThankIndex === 2}
          delay={0.7}
          className='space-y-6 text-gray-50'
        >
          <ThanksToDeleguaTeam />
        </AnimatedOpacity>
        <AnimatedOpacity
          isVisible={activeThankIndex === 3}
          delay={0.7}
          className='space-y-6 text-gray-50'
        >
          <ThanksToFamily />
        </AnimatedOpacity>
      </div>

      <div className='mx-auto w-48 pb-12'>
        {lastThankIndex !== activeThankIndex && (
          <Button onClick={onSkipTextButtonClick}>Continuar</Button>
        )}
        {lastThankIndex === activeThankIndex && (
          <Button asChild>
            <Link href={ROUTES.space}>Continuar</Link>
          </Button>
        )}
      </div>
    </main>
  )
}

export const EndingPageView = ({
  videoUrl,
  isClosingVideoVisible,
  onClosingVideoExit,
  ...thanksProps
}: Props) => {
  return (
    <div className='h-screen'>
      <div className='fixed z-[-5] brightness-[0.25]'>
        <AnimatedOpacity delay={0.5} className='text-gray-50 text-center'>
          <Animation name='space' size='full' hasLoop={true} />
        </AnimatedOpacity>
      </div>

      {videoUrl && (
        <ClosingVideo
          videoUrl={videoUrl}
          isClosingVideoVisible={isClosingVideoVisible}
          onClosingVideoExit={onClosingVideoExit}
        />
      )}
      {!isClosingVideoVisible && <Thanks {...thanksProps} />}
    </div>
  )
}
