import { flushSync } from 'react-dom'

/** Marks the document while a story view transition runs. */
export const STORY_TRANSITION_ATTRIBUTE = 'data-story-transition'

/** One name per block, so a scene leaving the highlight glides into the history. */
export function getSceneTransitionName(position: number) {
  return `story-scene-${position}`
}

export function useStoryViewTransition() {
  /** Applies the change at once when the browser cannot, or should not, animate it. */
  function runViewTransition(update: () => void) {
    const canAnimate =
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (!canAnimate) return update()

    const root = document.documentElement
    // Marked inside the callback, so a transition that replaces another keeps the mark.
    const transition = document.startViewTransition(() => {
      root.setAttribute(STORY_TRANSITION_ATTRIBUTE, '')
      flushSync(update)
    })
    // A callback that throws rejects `finished`; the browser has already reported the error.
    transition.finished
      .finally(() => root.removeAttribute(STORY_TRANSITION_ATTRIBUTE))
      .catch(() => {})
  }

  return {
    runViewTransition,
  }
}
