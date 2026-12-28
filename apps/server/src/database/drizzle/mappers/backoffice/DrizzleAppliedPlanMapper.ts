import { AppliedPlan } from '@stardust/core/backoffice/entities'
import type {
  DrizzleAppliedPlan,
  DrizzleInsertAppliedPlan,
} from '../../types/entities/backoffice'

export class DrizzleAppliedPlanMapper {
  static toEntity(row: DrizzleAppliedPlan): AppliedPlan {
    return AppliedPlan.create(row)
  }

  static toDrizzle(plan: AppliedPlan): DrizzleInsertAppliedPlan {
    return plan.dto
  }
}
