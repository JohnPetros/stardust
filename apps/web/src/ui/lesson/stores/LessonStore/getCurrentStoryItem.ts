import type { UserAnswer } from '@stardust/core/global/structures'
import type { StoryAttempt } from '@stardust/core/lesson/entities'
import type { StorySequence, StorySequenceItem } from '@stardust/core/lesson/structures'

export function isAnswerApproved(userAnswer: UserAnswer) {
  return userAnswer.isVerified.isTrue && userAnswer.isCorrect.isTrue
}

/**
 * Block the student is on. An approval moves the continuation past the question right
 * away, so the approved question stays current until "Continuar" clears the answer.
 */
export function getCurrentStoryItem(
  sequence: StorySequence,
  attempt: StoryAttempt,
  userAnswer: UserAnswer,
): StorySequenceItem | null {
  const continuationPosition = attempt.continuationPosition.value
  const position = isAnswerApproved(userAnswer)
    ? continuationPosition - 1
    : continuationPosition

  return sequence.items[position] ?? null
}
