export type StoryAttemptAnswerValue = string | string[] | number[]

export type StoryAttemptDto = {
  id?: string
  userId: string
  starId: string
  continuationPosition: number
  livesCount: number
  approvedAnswers: { questionPosition: number; answer: StoryAttemptAnswerValue }[]
  incorrectQuestionPositions: number[]
  version: number
}

export type StoryAttemptCompletionDto = {
  questionsCount: number
  incorrectAnswersCount: number
}
