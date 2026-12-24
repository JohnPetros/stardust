import type { Id } from '#global/domain/structures/Id'
import type { Integer } from '#global/domain/structures/Integer'
import type { StoryAttempt } from '../domain/entities/StoryAttempt'
import type { BlockAssembly } from '../domain/structures/BlockAssembly'

export interface StoryAttemptsRepository {
  findByUserAndStar(userId: Id, starId: Id): Promise<StoryAttempt | null>
  add(attempt: StoryAttempt): Promise<void>
  replace(attempt: StoryAttempt): Promise<void>
  remove(attempt: StoryAttempt): Promise<void>
  saveBlockDraft(
    attempt: StoryAttempt,
    questionPosition: Integer,
    assembly: BlockAssembly,
  ): Promise<void>
}
