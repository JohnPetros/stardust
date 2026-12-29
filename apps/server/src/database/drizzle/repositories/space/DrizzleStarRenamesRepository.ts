import { and, eq, ne, notExists, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { StarRenamesRepository } from '@stardust/core/space/interfaces'
import type { StarLabel, StarRename } from '@stardust/core/space/structures'
import { StarLinkInUseError } from '@stardust/core/space/errors'
import { AuthError } from '@stardust/core/global/errors'
import { type Id, Logical, type Text } from '@stardust/core/global/structures'

import { DrizzleRepository } from '../../DrizzleRepository'
import { starModel } from '../../models/space/star-model'
import { DrizzleStarLabelMapper } from '../../mappers/space/DrizzleStarLabelMapper'

const STAR_RENAMES_LOCK = 'backoffice_star_renames'

export class DrizzleStarRenamesRepository
  extends DrizzleRepository
  implements StarRenamesRepository
{
  private authorizeAdmin(): void {
    if (this.access.kind !== 'god') throw new AuthError('Conta não autorizada')
  }

  protected override handleQueryError(error: unknown): never {
    if (this.violatesConstraint(error, 'stars_slug_key')) throw new StarLinkInUseError()
    return super.handleQueryError(error)
  }

  // Held until the end of the transaction of the caller.
  async lock(): Promise<void> {
    this.authorizeAdmin()
    await this.executeQuery(async () => {
      await this.database.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${STAR_RENAMES_LOCK}))`,
      )
    })
  }

  async findCurrentLabel(starId: Id): Promise<StarLabel | null> {
    this.authorizeAdmin()
    return this.findOneResult(
      async () =>
        this.database
          .select({ name: starModel.name, slug: starModel.slug })
          .from(starModel)
          .where(eq(starModel.id, starId.value))
          .limit(1),
      DrizzleStarLabelMapper.toEntity,
    )
  }

  async isSlugInUse(slug: Text, exceptStarId: Id): Promise<Logical> {
    this.authorizeAdmin()
    return this.executeQuery(async () => {
      const rows = await this.database
        .select({ id: starModel.id })
        .from(starModel)
        .where(and(eq(starModel.slug, slug.value), ne(starModel.id, exceptStarId.value)))
        .limit(1)

      return Logical.create(rows.length > 0)
    })
  }

  // The write repeats what authorizes it, so a change made after the read is refused.
  async replaceLabel(rename: StarRename): Promise<Logical> {
    this.authorizeAdmin()
    return this.executeQuery(async () => {
      const rows = await this.database
        .update(starModel)
        .set(DrizzleStarLabelMapper.toDrizzle(rename.next))
        .where(and(this.expectedStar(rename), this.freeSlug(rename)))
        .returning({ id: starModel.id })

      return Logical.create(rows.length > 0)
    })
  }

  private expectedStar({ starId, current }: StarRename): SQL | undefined {
    const { name, slug } = DrizzleStarLabelMapper.toDrizzle(current)

    return and(
      eq(starModel.id, starId.value),
      eq(starModel.name, name),
      eq(starModel.slug, slug),
    )
  }

  private freeSlug({ starId, next }: StarRename): SQL {
    const otherStarModel = alias(starModel, 'other_stars')

    return notExists(
      this.database
        .select({ id: otherStarModel.id })
        .from(otherStarModel)
        .where(
          and(
            eq(otherStarModel.slug, next.slug.value),
            ne(otherStarModel.id, starId.value),
          ),
        ),
    )
  }
}
