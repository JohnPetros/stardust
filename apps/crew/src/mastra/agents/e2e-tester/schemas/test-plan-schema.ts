import { z } from 'zod'

import { MAX_CASES_PER_MILESTONE } from '@/mastra/agents/e2e-tester/constants/e2e-tester-limits'
import { requirementIdSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-input-schema'

export const testCaseSchema = z
  .object({
    id: z.string().regex(/^CT-\d{2}$/),
    title: z.string().max(200),
    requirements: z.array(requirementIdSchema).min(1),
    auth: z.enum(['explorer', 'anonymous']),
    objective: z.string().max(1000),
    steps: z.array(z.string().max(300)).max(15),
    expected: z.string().max(1000),
  })
  .strict()

export const testPlanSchema = z
  .object({
    cases: z.array(testCaseSchema).max(MAX_CASES_PER_MILESTONE),
    not_applicable: z
      .array(
        z
          .object({
            requirement: requirementIdSchema,
            reason: z.string().max(500),
          })
          .strict(),
      )
      .max(100),
  })
  .strict()
  .superRefine((plan, context) => {
    const ids = plan.cases.map((testCase) => testCase.id)

    if (new Set(ids).size !== ids.length) {
      context.addIssue({
        code: 'custom',
        path: ['cases'],
        message: 'case ids must be unique',
      })
    }
  })
