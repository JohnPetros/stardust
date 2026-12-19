import type { RefObject } from 'react'

import { Animation } from '@/ui/global/widgets/components/Animation'
import { Button } from '@/ui/global/widgets/components/Button'
import type { StoryLottieStatus } from './useStoryLottie'

const BOX_STYLES =
  'relative flex w-full flex-none flex-col items-center justify-center overflow-hidden rounded-theme border border-theme-border-quiet bg-theme-surface text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-action'

// Beside the history the box keeps its ratio and shrinks with the width or the height of
// the highlight column, which leaves 64px under it for the caption.
const HIGHLIGHT_BOX_STYLES =
  'h-[200px] lg:aspect-[752/441] lg:h-auto lg:w-[min(100%,752px,calc((100cqh_-_64px)*752/441))]'

const HISTORY_BOX_STYLES = 'h-[200px] lg:h-[300px]'

// The ring and the fade live on different elements, so the mask does not clip the ring.
const RING_STYLES =
  'mb-4 mt-1 flex min-h-0 w-full max-w-[440px] flex-col rounded-theme has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-theme-action lg:mb-6 lg:mt-2'

const FADE_STYLES =
  '[-webkit-mask-image:linear-gradient(to_top,transparent,black_2rem)] [mask-image:linear-gradient(to_top,transparent,black_2rem)]'

type Props = {
  src: string
  description: string
  caption?: string
  isHighlighted: boolean
  transitionName?: string
  status: StoryLottieStatus
  loadKey: number
  isStatic: boolean
  boxRef: RefObject<HTMLDivElement | null>
  descriptionRef: RefObject<HTMLParagraphElement | null>
  isDescriptionScrollable: boolean
  hasTextBelow: boolean
  announcement: string
  onLoad: () => void
  onLoadError: () => void
  onRetry: () => void
  onDescriptionScroll: () => void
}

export const StoryLottieView = ({
  src,
  description,
  caption,
  isHighlighted,
  transitionName,
  status,
  loadKey,
  isStatic,
  boxRef,
  descriptionRef,
  isDescriptionScrollable,
  hasTextBelow,
  announcement,
  onLoad,
  onLoadError,
  onRetry,
  onDescriptionScroll,
}: Props) => {
  const hasFailed = status === 'error'
  const sizeStyles = isHighlighted ? HIGHLIGHT_BOX_STYLES : HISTORY_BOX_STYLES

  return (
    <div
      className={`relative flex w-full flex-col gap-2 ${isHighlighted ? 'lg:gap-3' : 'lg:pl-20'}`}
    >
      <div
        ref={boxRef}
        tabIndex={-1}
        {...(hasFailed ? { role: 'group' } : { role: 'img', 'aria-label': description })}
        aria-busy={status === 'loading' ? true : undefined}
        style={{ viewTransitionName: transitionName }}
        className={`story-scene ${BOX_STYLES} ${sizeStyles} ${hasFailed ? 'p-4 lg:p-6' : ''}`}
      >
        {hasFailed ? (
          <>
            <p className='flex-none text-sm font-semibold leading-normal text-theme-text-primary lg:text-base'>
              Não foi possível carregar a animação
            </p>
            <div className={RING_STYLES}>
              <p
                ref={descriptionRef}
                tabIndex={isDescriptionScrollable ? 0 : undefined}
                onScroll={onDescriptionScroll}
                className={`min-h-0 overflow-y-auto break-words text-sm leading-normal text-theme-text-secondary focus:outline-none ${hasTextBelow ? FADE_STYLES : ''}`}
              >
                {description}
              </p>
            </div>
            <Button
              onClick={onRetry}
              className='min-h-[44px] w-auto flex-none border border-theme-border bg-transparent px-6 text-theme-text-primary'
            >
              Tentar novamente
            </Button>
          </>
        ) : (
          <div className='absolute inset-0'>
            <Animation
              key={loadKey}
              src={src}
              size='fill'
              hasLoop={false}
              isStatic={isStatic}
              staticFrame='last'
              onLoad={onLoad}
              onLoadError={onLoadError}
            />
          </div>
        )}
      </div>

      <p role='status' className='sr-only'>
        {announcement}
      </p>

      {caption && (
        <p className='text-xs font-medium leading-4 text-theme-text-secondary'>
          {caption}
        </p>
      )}
    </div>
  )
}
