import type { z } from 'zod'

import type { caseResultSchema } from '@/mastra/agents/e2e-tester/schemas/case-result-schema'

export type CaseResult = z.infer<typeof caseResultSchema>
