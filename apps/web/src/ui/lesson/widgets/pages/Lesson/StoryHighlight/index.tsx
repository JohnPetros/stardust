'use client'

import type { TextBlock } from '@stardust/core/lesson/structures'

import { StoryHighlightView } from './StoryHighlightView'
import { useStoryHighlight } from './useStoryHighlight'

type Props = {
  textBlock: TextBlock
  transitionName: string
}

export const StoryHighlight = (props: Props) => {
  const { hasEntrance } = useStoryHighlight()

  return <StoryHighlightView {...props} hasEntrance={hasEntrance} />
}
