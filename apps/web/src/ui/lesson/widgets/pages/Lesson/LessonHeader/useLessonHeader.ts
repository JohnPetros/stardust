import type { StoryAttempt } from '@stardust/core/lesson/entities'
import type { StorySequence } from '@stardust/core/lesson/structures'

// The story is only full once the completion is accepted, which leaves this page.
const MAX_PROGRESS_BEFORE_COMPLETION = 99

type Params = {
  sequence: StorySequence | null
  attempt: StoryAttempt | null
}

export function useLessonHeader({ sequence, attempt }: Params) {
  const blocksCount = sequence?.blocksCount.value ?? 0
  const passedBlocksCount =
    sequence && attempt ? attempt.getPassedBlocksCount(sequence).value : 0
  const percentage = blocksCount ? Math.floor((passedBlocksCount / blocksCount) * 100) : 0

  return {
    progress: Math.min(percentage, MAX_PROGRESS_BEFORE_COMPLETION),
    passedBlocksCount,
    blocksCount,
    livesCount: attempt?.livesCount.value ?? 0,
  }
}
