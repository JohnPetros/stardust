import { createScorer } from '@mastra/core/evals'

import { e2eTestOutputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-output-schema'
import type { E2eEvalGroundTruth } from '@/mastra/agents/e2e-tester/types/e2e-eval-ground-truth'

export const coverageScorer = createScorer({
  id: 'exact-requirement-coverage',
  description: 'The requirement ids of the output are exactly the affected requirements.',
})
  .analyze(({ run }) => {
    const output = e2eTestOutputSchema.safeParse(run.output)
    const expected = (run.groundTruth as E2eEvalGroundTruth).input.affected_requirements
    const actual = output.success
      ? output.data.requirements.map((requirement) => requirement.id)
      : []

    return {
      isExact:
        actual.length === expected.length && expected.every((id) => actual.includes(id)),
    }
  })
  .generateScore(({ results }) => (results.analyzeStepResult.isExact ? 1 : 0))
