import type { RefObject } from 'react'

import { Animation } from '@/ui/global/widgets/components/Animation'
import type { AnimationRef } from '@/ui/global/widgets/components/Animation/types'
import { Button } from '@/ui/global/widgets/components/Button'

type Props = {
  kind: 'image' | 'lottie'
  src: string
  description: string
  caption?: string
  status: 'idle' | 'reacting' | 'failed'
  value: string | null
  loadKey: number
  animationRef: RefObject<AnimationRef | null>
  onLoad: () => void
  onLoadError: () => void
  onRetry: () => void
}

const Failure = ({ description, onRetry }: Pick<Props, 'description' | 'onRetry'>) => (
  <div className='flex h-full flex-col items-center justify-center gap-2 overflow-auto bg-theme-surface p-4 text-center'>
    <p className='text-sm font-semibold text-theme-text-primary'>
      Não foi possível carregar a cena
    </p>
    <p className='text-sm text-theme-text-secondary'>{description}</p>
    <Button
      onClick={onRetry}
      className='h-[44px] w-auto border border-theme-border bg-transparent px-4 text-theme-text-primary lg:h-8'
    >
      Tentar novamente
    </Button>
  </div>
)

const Scene = ({
  kind,
  src,
  description,
  loadKey,
  animationRef,
  onLoad,
  onLoadError,
}: Omit<Props, 'status' | 'value' | 'caption' | 'onRetry'>) => (
  <div role='img' aria-label={description} className='h-full w-full'>
    {kind === 'lottie' ? (
      <Animation
        key={loadKey}
        ref={animationRef}
        src={src}
        size='fill'
        hasLoop={false}
        isStatic
        onLoad={onLoad}
        onLoadError={onLoadError}
      />
    ) : (
      <img
        key={loadKey}
        src={src}
        alt=''
        onLoad={onLoad}
        onError={onLoadError}
        className='h-full w-full object-contain'
      />
    )}
  </div>
)

export const BlockSceneCardView = (props: Props) => {
  const { status, value, caption, description, onRetry } = props

  return (
    <figure data-scene-status={status} className='flex w-full flex-col gap-2'>
      <div className='relative h-40 overflow-hidden rounded-theme border border-theme-border-quiet bg-theme-surface lg:h-[260px]'>
        {status === 'failed' ? (
          <Failure description={description} onRetry={onRetry} />
        ) : (
          <Scene {...props} />
        )}
        <p
          aria-live='polite'
          className='pointer-events-none absolute inset-0 flex items-center justify-center font-code text-[22px] leading-7 text-theme-success'
        >
          {status === 'failed' ? null : value}
        </p>
      </div>
      {caption && (
        <figcaption className='text-xs text-theme-text-secondary'>{caption}</figcaption>
      )}
    </figure>
  )
}
