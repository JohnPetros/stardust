import type { StarRenameOperationDto } from './StarRenameOperationDto'

export type AppliedPlanDto = {
  id: string
  accountId: string
  operation: StarRenameOperationDto
  appliedAt: Date
}
