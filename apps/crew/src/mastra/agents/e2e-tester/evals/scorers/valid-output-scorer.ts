import { createScorer } from '@mastra/core/evals'

import { e2eTestOutputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-output-schema'

export const validOutputScorer = createScorer({
  id: 'valid-e2e-output',
  description: 'The run finished and its output matches the output schema.',
})
  .analyze(({ run }) => ({
    isValid: e2eTestOutputSchema.safeParse(run.output).success,
  }))
  .generateScore(({ results }) => (results.analyzeStepResult.isValid ? 1 : 0))
