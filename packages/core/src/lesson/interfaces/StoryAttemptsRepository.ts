import type { Id } from '#global/domain/structures/Id'
import type { StoryAttempt } from '../domain/entities/StoryAttempt'

export interface StoryAttemptsRepository {
  findByUserAndStar(userId: Id, starId: Id): Promise<StoryAttempt | null>
  add(attempt: StoryAttempt): Promise<void>
  replace(attempt: StoryAttempt): Promise<void>
  remove(attempt: StoryAttempt): Promise<void>
}
