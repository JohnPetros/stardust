import type { z } from 'zod'

import type { e2eTestOutputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-output-schema'

export type E2eTestOutput = z.infer<typeof e2eTestOutputSchema>
