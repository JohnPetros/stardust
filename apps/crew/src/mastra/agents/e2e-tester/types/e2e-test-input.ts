import type { z } from 'zod'

import type { e2eTestInputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-input-schema'

export type E2eTestInput = z.infer<typeof e2eTestInputSchema>
