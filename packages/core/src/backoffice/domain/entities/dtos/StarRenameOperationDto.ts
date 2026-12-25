import type { StarRenameDto } from '#space/domain/structures/dtos/index'

export type StarRenameOperationDto = StarRenameDto & {
  type: 'star-rename'
  restoredPlanId?: string
}
