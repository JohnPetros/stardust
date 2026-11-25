import type { z } from 'zod'

import type {
  testCaseSchema,
  testPlanSchema,
} from '@/mastra/agents/e2e-tester/schemas/test-plan-schema'

export type TestCase = z.infer<typeof testCaseSchema>
export type TestPlan = z.infer<typeof testPlanSchema>
