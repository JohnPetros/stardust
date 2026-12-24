import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'
import type { BlockAssemblyAnswerDto } from './BlockAssemblyQuestionDto'

export type StoryAttemptAnswerValue =
  | string
  | string[]
  | number[]
  | BlockAssemblyAnswerDto

export type StoryAttemptDto = {
  id?: string
  userId: string
  starId: string
  continuationPosition: number
  livesCount: number
  approvedAnswers: { questionPosition: number; answer: StoryAttemptAnswerValue }[]
  incorrectQuestionPositions: number[]
  blockDrafts?: { questionPosition: number; assembly: BlockAssemblyDto }[]
  version: number
}

export type StoryAttemptCompletionDto = {
  questionsCount: number
  incorrectAnswersCount: number
}
