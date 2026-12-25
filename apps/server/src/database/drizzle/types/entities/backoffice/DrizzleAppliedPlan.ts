import type { appliedPlanModel } from '../../../models/backoffice/applied-plan-model'

export type DrizzleAppliedPlan = typeof appliedPlanModel.$inferSelect
export type DrizzleInsertAppliedPlan = typeof appliedPlanModel.$inferInsert
