import { and, eq, inArray } from 'drizzle-orm'

import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import {
  SelectionQuestionsFaker,
  StoryAttemptsFaker,
  TextBlocksFaker,
} from '@stardust/core/lesson/entities/fakers'

import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { starModel, storyAttemptModel } from '@/database/drizzle/schema'

type StarContent = {
  textBlocksCount?: number
  questionsCount?: number
}

export class LessonFixture {
  private get database() {
    return DrizzleClient.getInstance()
  }

  /** Writes the text blocks and then the questions that build the story sequence. */
  async createStarContent(
    starId: string,
    { textBlocksCount = 3, questionsCount = 2 }: StarContent = {},
  ): Promise<void> {
    await this.database
      .update(starModel)
      .set({
        texts: TextBlocksFaker.fakeManyDto(textBlocksCount, { type: 'default' }),
        questions: Array.from({ length: questionsCount }, () =>
          SelectionQuestionsFaker.fakeDto(),
        ),
      })
      .where(eq(starModel.id, starId))
  }

  async createStoryAttempt(
    attempt: Partial<StoryAttemptDto> & Pick<StoryAttemptDto, 'userId' | 'starId'>,
  ): Promise<StoryAttemptDto> {
    const dto = StoryAttemptsFaker.fakeDto(attempt)

    await this.database.insert(storyAttemptModel).values({
      ...dto,
      blockDrafts: Object.fromEntries(
        (dto.blockDrafts ?? []).map(({ questionPosition, assembly }) => [
          questionPosition,
          assembly,
        ]),
      ),
    })

    return { ...dto, blockDrafts: dto.blockDrafts ?? [] }
  }

  /** Writes a draft straight to the database, without going through the route. */
  async saveBlockDraft(
    attempt: Pick<StoryAttemptDto, 'userId' | 'starId'>,
    questionPosition: number,
    assembly: BlockAssemblyDto,
  ): Promise<void> {
    await this.database
      .update(storyAttemptModel)
      .set({ blockDrafts: { [questionPosition]: assembly } })
      .where(
        and(
          eq(storyAttemptModel.userId, attempt.userId),
          eq(storyAttemptModel.starId, attempt.starId),
        ),
      )
  }

  async findStoryAttempt(
    userId: string,
    starId: string,
  ): Promise<StoryAttemptDto | null> {
    const [row] = await this.database
      .select()
      .from(storyAttemptModel)
      .where(
        and(eq(storyAttemptModel.userId, userId), eq(storyAttemptModel.starId, starId)),
      )

    return row ? this.toDto(row) : null
  }

  async findStarStoryAttempts(starId: string): Promise<StoryAttemptDto[]> {
    const rows = await this.database
      .select()
      .from(storyAttemptModel)
      .where(eq(storyAttemptModel.starId, starId))

    return rows.map((row) => this.toDto(row))
  }

  async removeStoryAttempts(starsIds: string[]): Promise<void> {
    if (!starsIds.length) return

    await this.database
      .delete(storyAttemptModel)
      .where(inArray(storyAttemptModel.starId, starsIds))
  }

  private toDto(row: typeof storyAttemptModel.$inferSelect): StoryAttemptDto {
    return {
      id: row.id,
      userId: row.userId,
      starId: row.starId,
      continuationPosition: row.continuationPosition,
      livesCount: row.livesCount,
      approvedAnswers: row.approvedAnswers as StoryAttemptDto['approvedAnswers'],
      incorrectQuestionPositions: row.incorrectQuestionPositions as number[],
      blockDrafts: Object.entries(
        row.blockDrafts as Record<string, BlockAssemblyDto>,
      ).map(([questionPosition, assembly]) => ({
        questionPosition: Number(questionPosition),
        assembly,
      })),
      version: row.version,
    }
  }
}
