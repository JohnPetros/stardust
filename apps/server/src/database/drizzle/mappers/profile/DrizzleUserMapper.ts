import { User } from '@stardust/core/profile/entities'
import type { UserDto } from '@stardust/core/profile/entities/dtos'
import type { DrizzleUser, DrizzleInsertUser } from '../../types/entities/profile'

export class DrizzleUserMapper {
  static toEntity(row: DrizzleUser): User {
    return User.create(DrizzleUserMapper.toDto(row))
  }
  static toDto(row: DrizzleUser): UserDto {
    return {
      ...DrizzleUserMapper.accountProfile(row),
      ...DrizzleUserMapper.appearance(row),
      currentGalaxy: DrizzleUserMapper.currentGalaxy(row),
      ...DrizzleUserMapper.progress(row),
      ...DrizzleUserMapper.rankingState(row),
    }
  }

  static toDrizzle(user: User): DrizzleInsertUser {
    return {
      ...DrizzleUserMapper.persistenceIdentity(user),
      ...DrizzleUserMapper.persistenceSelection(user),
      ...DrizzleUserMapper.persistencePerformance(user),
      ...DrizzleUserMapper.persistenceStudyRoutine(user),
      ...DrizzleUserMapper.persistenceSpaceProgress(user),
    }
  }

  private static accountProfile(row: DrizzleUser) {
    return {
      ...DrizzleUserMapper.identity(row),
      ...DrizzleUserMapper.performance(row),
      ...DrizzleUserMapper.studyRoutine(row),
    }
  }

  private static appearance(row: DrizzleUser) {
    return {
      avatar: DrizzleUserMapper.selectedItem(row.avatar),
      rocket: DrizzleUserMapper.selectedItem(row.rocket),
      tier: DrizzleUserMapper.selectedTier(row),
    }
  }

  private static currentGalaxy(row: DrizzleUser) {
    const galaxy = row.currentGalaxy
    if (!galaxy?.id) return null
    return { id: galaxy.id, entity: { name: galaxy.name, slug: galaxy.slug } }
  }

  private static selectedTier(row: DrizzleUser) {
    return {
      id: row.tier?.id ?? '',
      entity: DrizzleUserMapper.tierProfile(row.tier),
    }
  }
  private static identity(row: DrizzleUser) {
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      slug: row.slug,
      createdAt: row.createdAt,
    }
  }
  private static performance(row: DrizzleUser) {
    return { level: row.level, coins: row.coins, xp: row.xp, weeklyXp: row.weeklyXp }
  }
  private static studyRoutine(row: DrizzleUser) {
    return {
      streak: row.streak,
      didBreakStreak: row.didBreakStreak,
      weekStatus: row.weekStatus,
    }
  }
  private static rankingState(row: DrizzleUser) {
    return {
      canSeeRankingResult: row.canSeeRanking,
      hasCompletedSpace: row.hasCompletedSpace,
      lastWeekRankingPosition: row.lastWeekRankingPosition,
    }
  }
  private static selectedItem(item: DrizzleUser['avatar'] | DrizzleUser['rocket']) {
    return {
      id: item?.id ?? '',
      entity: { name: item?.name ?? '', image: item?.image ?? '' },
    }
  }
  private static tierProfile(tier: DrizzleUser['tier']) {
    return {
      name: tier?.name ?? '',
      image: tier?.image ?? '',
      position: tier?.position ?? 0,
      reward: tier?.reward ?? 0,
    }
  }
  private static progress(row: DrizzleUser) {
    return {
      ...DrizzleUserMapper.achievements(row),
      ...DrizzleUserMapper.starUnlocks(row),
      ...DrizzleUserMapper.acquisitions(row),
      ...DrizzleUserMapper.endorsements(row),
      ...DrizzleUserMapper.completions(row),
    }
  }
  private static relationshipIds<Row>(
    rows: readonly Row[] | null | undefined,
    id: (row: Row) => string,
  ): string[] {
    return rows?.map(id) ?? []
  }
  private static achievements(row: DrizzleUser) {
    return {
      ...DrizzleUserMapper.achievementProgress(row),
      insigniaRoles: row.insignias?.map((item) => item.role) ?? [],
    }
  }
  private static achievementProgress(row: DrizzleUser) {
    return {
      unlockedAchievementsIds: DrizzleUserMapper.relationshipIds(
        row.usersUnlockedAchievements,
        (item) => item.achievementId,
      ),
      rescuableAchievementsIds: DrizzleUserMapper.relationshipIds(
        row.usersRescuableAchievements,
        (item) => item.achievementId,
      ),
    }
  }
  private static starUnlocks(row: DrizzleUser) {
    return {
      completedStarsIds: DrizzleUserMapper.relationshipIds(
        row.usersCompletedStars,
        (item) => item.starId,
      ),
      openedPlanetsIds: DrizzleUserMapper.relationshipIds(
        row.usersOpenedPlanets,
        (item) => item.planetId,
      ),
    }
  }
  private static acquisitions(row: DrizzleUser) {
    return {
      acquiredRocketsIds: DrizzleUserMapper.relationshipIds(
        row.usersAcquiredRockets,
        (item) => item.rocketId,
      ),
      acquiredAvatarsIds: DrizzleUserMapper.relationshipIds(
        row.usersAcquiredAvatars,
        (item) => item.avatarId,
      ),
    }
  }
  private static endorsements(row: DrizzleUser) {
    return {
      upvotedCommentsIds: DrizzleUserMapper.relationshipIds(
        row.usersUpvotedComments,
        (item) => item.commentId,
      ),
      upvotedSolutionsIds: DrizzleUserMapper.relationshipIds(
        row.usersUpvotedSolutions,
        (item) => item.solutionId,
      ),
    }
  }
  private static completions({
    usersCompletedChallenges,
    usersCompletedPlanets,
  }: DrizzleUser) {
    return {
      completedChallengesIds: DrizzleUserMapper.relationshipIds(
        usersCompletedChallenges,
        (item) => item.challengeId,
      ),
      completedPlanetsIds:
        usersCompletedPlanets?.flatMap((item) =>
          item.planetId ? [item.planetId] : [],
        ) ?? [],
    }
  }
  private static persistenceIdentity(user: User) {
    return {
      id: user.id.value,
      name: user.name.value,
      email: user.email.value,
      slug: user.slug.value,
    }
  }
  private static persistenceSelection(user: User) {
    return {
      avatarId: user.avatar.id.value,
      rocketId: user.rocket.id.value,
      tierId: user.tier.id.value,
      currentGalaxyId: user.currentGalaxy?.id.value ?? null,
    }
  }
  private static persistencePerformance(user: User) {
    return {
      coins: user.coins.value,
      xp: user.xp.value,
      weeklyXp: user.weeklyXp.value,
      level: user.level.value.number.value,
    }
  }
  private static persistenceSpaceProgress(user: User) {
    return {
      hasCompletedSpace: user.hasCompletedSpace.value,
    }
  }
  private static persistenceStudyRoutine(user: User) {
    return {
      streak: user.streak.value,
      weekStatus: user.weekStatus.value,
      canSeeRanking: user.canSeeRankingResult.value,
      didBreakStreak: user.didBreakStreak.value,
    }
  }
}
