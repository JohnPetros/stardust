import type { AnimationSpeed } from './AnimationSpeed'

export type AnimationRef = {
  stopAt(second: number): void
  setSpeed(speed: AnimationSpeed): void
  restart(): void
  /** Plays the frames once and resolves when they end or the animation unmounts. */
  playSegment(from: number, to: number): Promise<void>
  goToFrame(frame: number): void
}
