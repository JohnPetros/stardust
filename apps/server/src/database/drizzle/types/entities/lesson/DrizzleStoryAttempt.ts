import type { storyAttemptModel } from '../../../models/lesson/story-attempt-model'

export type DrizzleStoryAttempt = typeof storyAttemptModel.$inferSelect
export type DrizzleInsertStoryAttempt = typeof storyAttemptModel.$inferInsert
