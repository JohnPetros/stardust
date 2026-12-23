import { and, eq, sql } from 'drizzle-orm'
import type { Id, Integer } from '@stardust/core/global/structures'
import type { StoryAttempt } from '@stardust/core/lesson/entities'
import type { BlockAssembly } from '@stardust/core/lesson/structures'
import type { StoryAttemptsRepository } from '@stardust/core/lesson/interfaces'
import {
  StoryAttemptPositionConflictError,
  StoryAttemptVersionConflictError,
} from '@stardust/core/lesson/errors'
import { AuthError } from '@stardust/core/global/errors'
import { DrizzleRepository } from '../../DrizzleRepository'
import { storyAttemptModel } from '../../models/lesson/story-attempt-model'
import { DrizzleStoryAttemptMapper } from '../../mappers/lesson'

export class DrizzleStoryAttemptsRepository
  extends DrizzleRepository
  implements StoryAttemptsRepository
{
  /** Returns the verified account id, which every query filters by. */
  private authorizeOwner(userId: string): string {
    if (this.access.kind !== 'user' && this.access.kind !== 'god')
      throw new AuthError('Conta não autorizada')

    if (this.access.accountId.value !== userId)
      throw new AuthError('Conta não autorizada')

    return this.access.accountId.value
  }

  private ownedAttempt(attempt: StoryAttempt) {
    const accountId = this.authorizeOwner(attempt.dto.userId)

    return and(
      eq(storyAttemptModel.id, attempt.id.value),
      eq(storyAttemptModel.userId, accountId),
    )
  }

  async findByUserAndStar(userId: Id, starId: Id): Promise<StoryAttempt | null> {
    const accountId = this.authorizeOwner(userId.value)

    return this.findOneResult(
      async () =>
        this.database
          .select()
          .from(storyAttemptModel)
          .where(
            and(
              eq(storyAttemptModel.userId, accountId),
              eq(storyAttemptModel.starId, starId.value),
            ),
          )
          .limit(1),
      DrizzleStoryAttemptMapper.toEntity,
    )
  }

  async add(attempt: StoryAttempt): Promise<void> {
    this.authorizeOwner(attempt.dto.userId)

    await this.executeQuery(async () => {
      await this.database
        .insert(storyAttemptModel)
        .values(DrizzleStoryAttemptMapper.toDrizzle(attempt))
        .onConflictDoNothing({
          target: [storyAttemptModel.userId, storyAttemptModel.starId],
        })
    })
  }

  async replace(attempt: StoryAttempt): Promise<void> {
    const filter = and(
      this.ownedAttempt(attempt),
      eq(storyAttemptModel.version, attempt.version.value),
    )

    await this.executeQuery(async () => {
      const rows = await this.database
        .update(storyAttemptModel)
        .set(this.replacementData(attempt))
        .where(filter)
        .returning({ id: storyAttemptModel.id })

      if (!rows.length) throw new StoryAttemptVersionConflictError()
    })
  }

  /**
   * Writes only the key of the question, so drafts never compete for the version. The
   * position is checked again by the update: an approval may land after the attempt was read.
   */
  async saveBlockDraft(
    attempt: StoryAttempt,
    questionPosition: Integer,
    assembly: BlockAssembly,
  ): Promise<void> {
    const filter = and(
      this.ownedAttempt(attempt),
      eq(storyAttemptModel.continuationPosition, questionPosition.value),
    )
    const path = sql`ARRAY[${String(questionPosition.value)}]::text[]`
    const value = sql`${JSON.stringify(assembly.dto)}::text::jsonb`

    await this.executeQuery(async () => {
      const rows = await this.database
        .update(storyAttemptModel)
        .set({
          blockDrafts: sql`jsonb_set(${storyAttemptModel.blockDrafts}, ${path}, ${value}, true)`,
        })
        .where(filter)
        .returning({ id: storyAttemptModel.id })

      if (!rows.length) throw new StoryAttemptPositionConflictError()
    })
  }

  private replacementData(attempt: StoryAttempt) {
    const row = DrizzleStoryAttemptMapper.toDrizzle(attempt)

    return {
      continuationPosition: row.continuationPosition,
      livesCount: row.livesCount,
      approvedAnswers: row.approvedAnswers,
      incorrectQuestionPositions: row.incorrectQuestionPositions,
      version: sql`${storyAttemptModel.version} + 1`,
      updatedAt: sql`now()`,
    }
  }

  async remove(attempt: StoryAttempt): Promise<void> {
    const filter = this.ownedAttempt(attempt)

    await this.executeQuery(async () => {
      await this.database.delete(storyAttemptModel).where(filter)
    })
  }
}
