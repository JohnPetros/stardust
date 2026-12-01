import { createScorer } from '@mastra/core/evals'

import { e2eTestOutputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-output-schema'

export const evidenceScorer = createScorer({
  id: 'verdict-evidence',
  description:
    'Every passou or falhou requirement carries at least one piece of evidence.',
})
  .analyze(({ run }) => {
    const output = e2eTestOutputSchema.safeParse(run.output)

    if (!output.success) return { checked: 0, withEvidence: 0, isValid: false }

    const judged = output.data.requirements.filter(
      (requirement) => requirement.status === 'passou' || requirement.status === 'falhou',
    )

    return {
      checked: judged.length,
      withEvidence: judged.filter((requirement) => requirement.evidence.length > 0)
        .length,
      isValid: true,
    }
  })
  .generateScore(({ results }) => {
    const { checked, withEvidence, isValid } = results.analyzeStepResult

    if (!isValid) return 0

    return checked === 0 ? 1 : withEvidence / checked
  })
