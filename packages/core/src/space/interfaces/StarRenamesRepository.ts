import type { Id } from '#global/domain/structures/Id'
import type { Logical } from '#global/domain/structures/Logical'
import type { Text } from '#global/domain/structures/Text'
import type { StarLabel } from '../domain/structures/StarLabel'
import type { StarRename } from '../domain/structures/StarRename'

export interface StarRenamesRepository {
  lock(): Promise<void>
  findCurrentLabel(starId: Id): Promise<StarLabel | null>
  isSlugInUse(slug: Text, exceptStarId: Id): Promise<Logical>
  replaceLabel(rename: StarRename): Promise<Logical>
}
