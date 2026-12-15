import type { TextBlock } from '@stardust/core/lesson/structures'

import { StoryBlock } from '../StoryBlock'

type Props = {
  textBlock: TextBlock
  audioFile?: string
}

export const StoryHighlightView = ({ textBlock, audioFile }: Props) => {
  return (
    <section
      aria-label='Conteúdo em destaque'
      className='flex flex-col gap-2 border-b border-theme-border-quiet bg-theme-background px-4 py-3 lg:w-[752px] lg:gap-3 lg:border-b-0 lg:bg-transparent lg:p-0'
    >
      <StoryBlock textBlock={textBlock} audioFile={audioFile} isHighlighted isActive />
    </section>
  )
}
