import type { Id } from '#global/domain/structures/Id'
import type { Logical } from '#global/domain/structures/Logical'
import type { AppliedPlan } from '../domain/entities/AppliedPlan'

export interface AppliedPlansRepository {
  findById(planId: Id): Promise<AppliedPlan | null>
  add(plan: AppliedPlan): Promise<Logical>
}
