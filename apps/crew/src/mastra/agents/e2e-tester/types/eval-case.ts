import type { z } from 'zod'

import type { evalCaseSchema } from '@/mastra/agents/e2e-tester/schemas/eval-case-schema'

export type EvalCase = z.infer<typeof evalCaseSchema>
