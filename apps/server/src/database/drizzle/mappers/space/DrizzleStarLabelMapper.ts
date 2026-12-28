import { StarLabel } from '@stardust/core/space/structures'
import type { DrizzleStar } from '../../types/entities/space'

type DrizzleStarLabel = Pick<DrizzleStar, 'name' | 'slug'>

export class DrizzleStarLabelMapper {
  static toEntity({ name, slug }: DrizzleStarLabel): StarLabel {
    return StarLabel.create({ name, slug })
  }

  static toDrizzle(label: StarLabel): DrizzleStarLabel {
    return label.dto
  }
}
