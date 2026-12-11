import { Solution } from '@stardust/core/challenging/entities'
import type {
  DrizzleSolution,
  DrizzleInsertSolution,
} from '../../types/entities/challenging'
export class DrizzleSolutionMapper {
  static toEntity(row: DrizzleSolution): Solution {
    return Solution.create({
      ...DrizzleSolutionMapper.content(row),
      ...DrizzleSolutionMapper.publication(row),
      ...DrizzleSolutionMapper.engagement(row),
      postedAt: row.createdAt,
      author: DrizzleSolutionMapper.author(row),
    })
  }
  static toDrizzle(solution: Solution): DrizzleInsertSolution {
    return {
      id: solution.id.value,
      ...DrizzleSolutionMapper.persistenceContent(solution),
      ...DrizzleSolutionMapper.persistencePublication(solution),
      viewsCount: solution.viewsCount.value,
      createdAt: solution.postedAt,
    }
  }

  private static author(row: DrizzleSolution): Solution['dto']['author'] {
    return {
      id: row.authorId ?? row.userId,
      entity: DrizzleSolutionMapper.authorProfile(row),
    }
  }
  private static authorProfile(row: DrizzleSolution) {
    return {
      name: row.authorName ?? '',
      slug: row.authorSlug ?? '',
      avatar: { name: row.authorAvatarName ?? '', image: row.authorAvatarImage ?? '' },
    }
  }
  private static publication(row: DrizzleSolution) {
    return { slug: row.slug, challengeId: row.challengeId }
  }
  private static engagement(row: DrizzleSolution) {
    return {
      viewsCount: row.viewsCount,
      upvotesCount: row.upvotesCount,
      commentsCount: row.commentsCount,
    }
  }
  private static persistencePublication(solution: Solution) {
    return {
      slug: solution.slug.value,
      challengeId: solution.challengeId.value,
      userId: solution.author.id.value,
    }
  }
  private static content(
    row: DrizzleSolution,
  ): Pick<DrizzleSolution, 'id' | 'title' | 'content'> {
    return { id: row.id, title: row.title, content: row.content }
  }
  private static persistenceContent(
    solution: Solution,
  ): Pick<DrizzleInsertSolution, 'title' | 'content'> {
    return { title: solution.title.value, content: solution.content.value }
  }
}
