import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import { StoryAttempt } from '@stardust/core/lesson/entities'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import type {
  DrizzleInsertStoryAttempt,
  DrizzleStoryAttempt,
} from '../../types/entities/lesson'

export class DrizzleStoryAttemptMapper {
  static toEntity(row: DrizzleStoryAttempt): StoryAttempt {
    return StoryAttempt.create({
      id: row.id,
      userId: row.userId,
      starId: row.starId,
      continuationPosition: row.continuationPosition,
      livesCount: row.livesCount,
      approvedAnswers: row.approvedAnswers as StoryAttemptDto['approvedAnswers'],
      incorrectQuestionPositions: row.incorrectQuestionPositions as number[],
      blockDrafts: DrizzleStoryAttemptMapper.toBlockDraftsDto(row.blockDrafts),
      version: row.version,
    })
  }

  static toDrizzle(attempt: StoryAttempt): DrizzleInsertStoryAttempt {
    const dto = attempt.dto

    return {
      id: attempt.id.value,
      userId: dto.userId,
      starId: dto.starId,
      continuationPosition: dto.continuationPosition,
      livesCount: dto.livesCount,
      approvedAnswers: dto.approvedAnswers,
      incorrectQuestionPositions: dto.incorrectQuestionPositions,
      blockDrafts: Object.fromEntries(
        (dto.blockDrafts ?? []).map(({ questionPosition, assembly }) => [
          questionPosition,
          assembly,
        ]),
      ),
      version: dto.version,
    }
  }

  /** The column keeps one assembly per question position; the domain keeps a list. */
  private static toBlockDraftsDto(
    blockDrafts: unknown,
  ): NonNullable<StoryAttemptDto['blockDrafts']> {
    const drafts = blockDrafts as Record<string, BlockAssemblyDto>

    return Object.entries(drafts).map(([questionPosition, assembly]) => ({
      questionPosition: Number(questionPosition),
      assembly,
    }))
  }
}
