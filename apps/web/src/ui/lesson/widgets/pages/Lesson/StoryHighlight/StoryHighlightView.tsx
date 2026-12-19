import { MotionConfig, motion } from 'motion/react'

import type { TextBlock } from '@stardust/core/lesson/structures'

import { StoryLottie } from '../StoryLottie'

// The same entrance as the story blocks; reduced motion keeps only the fade.
const ENTRANCE_TRANSITION = { duration: 0.5, delay: 0.15, ease: 'easeOut' } as const

type Props = {
  textBlock: TextBlock
  transitionName: string
  hasEntrance: boolean
}

export const StoryHighlightView = ({ textBlock, transitionName, hasEntrance }: Props) => {
  return (
    <MotionConfig reducedMotion='user'>
      <motion.section
        aria-label='Conteúdo em destaque'
        className='flex flex-col border-b border-theme-border-quiet bg-theme-background px-4 py-3 max-lg:flex-none lg:w-[752px] lg:min-w-0 lg:border-b-0 lg:bg-transparent lg:p-0 lg:[container-type:size]'
        initial={hasEntrance ? { opacity: 0, y: 16 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={ENTRANCE_TRANSITION}
      >
        <StoryLottie
          textBlock={textBlock}
          transitionName={transitionName}
          isHighlighted
        />
      </motion.section>
    </MotionConfig>
  )
}
