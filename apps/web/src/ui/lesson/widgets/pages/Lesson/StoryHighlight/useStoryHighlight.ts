import { useState } from 'react'

import { STORY_TRANSITION_ATTRIBUTE } from '../useStoryViewTransition'

export function useStoryHighlight() {
  // Read once on mount: a view transition already brings the highlight in.
  const [hasEntrance] = useState(
    () =>
      typeof document === 'undefined' ||
      !document.documentElement.hasAttribute(STORY_TRANSITION_ATTRIBUTE),
  )

  return {
    hasEntrance,
  }
}
