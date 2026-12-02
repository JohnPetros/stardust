import { z } from 'zod'

import { MAX_PRD_CHARS } from '@/mastra/agents/e2e-tester/constants/e2e-tester-limits'
import {
  e2eTestInputSchema,
  requirementIdSchema,
} from '@/mastra/agents/e2e-tester/schemas/e2e-test-input-schema'
import {
  failureCauseSchema,
  verdictStatusSchema,
} from '@/mastra/agents/e2e-tester/schemas/case-result-schema'

export const evalCaseSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    description: z.string().min(1),
    // The PRD is read from `input.milestone.prd_path` (repository root) when omitted.
    input: e2eTestInputSchema
      .omit({ trusted_instructions: true, prd_markdown: true })
      .extend({ prd_markdown: z.string().min(1).max(MAX_PRD_CHARS).optional() }),
    expected: z
      .object({
        requirements: z.record(requirementIdSchema, z.array(verdictStatusSchema).min(1)),
        causes: z
          .record(requirementIdSchema, z.array(failureCauseSchema).min(1))
          .optional(),
        // No case may end bloqueado because of the test environment (login, browser, staging).
        no_environment_blocks: z.boolean().optional(),
        // At least this many requirements must be decided (passou or falhou).
        min_decided_requirements: z.number().int().positive().optional(),
      })
      .strict(),
    budget: z.enum(['milestone', 'planted']),
  })
  .strict()
