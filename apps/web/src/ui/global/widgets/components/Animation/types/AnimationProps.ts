import type { AnimationName } from './AnimationName'
import type { AnimationRef } from './AnimationRef'

export type AnimationSource =
  | { name: AnimationName; src?: string }
  | { name?: AnimationName; src: string }

export type AnimationProps = AnimationSource & {
  ref?: React.Ref<AnimationRef>
  size: number | 'full' | 'fill'
  hasLoop?: boolean
  isStatic?: boolean
  staticFrame?: 'first' | 'last'
  onLoad?: () => void
  onLoadError?: () => void
}
