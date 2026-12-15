import {
  SelectionQuestionsFaker,
  StoryAttemptsFaker,
  TextBlocksFaker,
} from '@stardust/core/lesson/entities/fakers'
import { StorySequence } from '@stardust/core/lesson/structures'

import { useLessonHeader } from '../useLessonHeader'

// Five blocks with the question on the fourth one.
const sequence = StorySequence.createFromContent(TextBlocksFaker.fakeMany(4), [
  SelectionQuestionsFaker.fake(),
])

describe('useLessonHeader', () => {
  it.each([
    ['at the start', 0, 0, 0],
    ['with the question open', 3, 3, 60],
    ['after the question is approved', 4, 4, 80],
    ['at the end, before the completion', 5, 5, 99],
  ])('should measure the progress %s', (_, continuationPosition, passed, progress) => {
    const header = useLessonHeader({
      sequence,
      attempt: StoryAttemptsFaker.fake({ continuationPosition }),
    })

    expect(header).toMatchObject({
      passedBlocksCount: passed,
      blocksCount: 5,
      progress,
    })
  })

  it('should show the energy of the attempt', () => {
    const attempt = StoryAttemptsFaker.fake({ livesCount: 7 })

    expect(useLessonHeader({ sequence, attempt }).livesCount).toBe(7)
  })

  it('should be empty before the story is loaded', () => {
    expect(useLessonHeader({ sequence: null, attempt: null })).toEqual({
      progress: 0,
      passedBlocksCount: 0,
      blocksCount: 0,
      livesCount: 0,
    })
  })
})
