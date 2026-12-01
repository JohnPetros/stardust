import { createScorer } from '@mastra/core/evals'

import { e2eTestOutputSchema } from '@/mastra/agents/e2e-tester/schemas/e2e-test-output-schema'
import type { E2eEvalGroundTruth } from '@/mastra/agents/e2e-tester/types/e2e-eval-ground-truth'

export const plantedVerdictsScorer = createScorer({
  id: 'expected-verdicts',
  description:
    'Share of the expected requirement verdicts (and causes for falhou) that the run produced.',
})
  .analyze(({ run }) => {
    const output = e2eTestOutputSchema.safeParse(run.output)
    const { expected } = (run.groundTruth as E2eEvalGroundTruth).evalCase
    const entries = Object.entries(expected.requirements)
    const extraChecks =
      (expected.no_environment_blocks ? 1 : 0) +
      (expected.min_decided_requirements ? 1 : 0)
    const total = entries.length + extraChecks

    if (!output.success) return { total, matched: 0 }

    let matched = entries.filter(([id, statuses]) => {
      const requirement = output.data.requirements.find((item) => item.id === id)

      if (!requirement || !statuses.includes(requirement.status)) return false

      const causes = expected.causes?.[id]
      const needsCause =
        requirement.status === 'falhou' || requirement.status === 'bloqueado'

      return !causes || !needsCause
        ? true
        : requirement.cause !== undefined && causes.includes(requirement.cause)
    }).length

    if (expected.no_environment_blocks) {
      const isEnvironmentBlock = (status: string, cause: string | undefined) =>
        status === 'bloqueado' && cause === 'problema_de_teste_ou_ambiente'
      const hasBlock =
        output.data.cases.some((testCase) =>
          isEnvironmentBlock(testCase.status, testCase.failure?.cause),
        ) ||
        output.data.requirements.some((requirement) =>
          isEnvironmentBlock(requirement.status, requirement.cause),
        )

      if (!hasBlock) matched++
    }

    if (expected.min_decided_requirements) {
      const decided = output.data.requirements.filter(
        (requirement) =>
          requirement.status === 'passou' || requirement.status === 'falhou',
      ).length

      if (decided >= expected.min_decided_requirements) matched++
    }

    return { total, matched }
  })
  .generateScore(({ results }) => {
    const { total, matched } = results.analyzeStepResult

    return total === 0 ? 1 : matched / total
  })
