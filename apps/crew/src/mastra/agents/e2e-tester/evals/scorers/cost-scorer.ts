import { createScorer } from '@mastra/core/evals'

import { EVAL_BUDGETS } from '@/mastra/agents/e2e-tester/constants/eval-budgets'
import { E2eEvalHelper } from '@/mastra/agents/e2e-tester/evals/helpers/e2e-eval-helper'
import type { E2eEvalGroundTruth } from '@/mastra/agents/e2e-tester/types/e2e-eval-ground-truth'

const helper = new E2eEvalHelper()

export const costScorer = createScorer({
  id: 'e2e-cost',
  description: 'Estimated cost of the run against the budget of its dataset.',
})
  .preprocess(({ run }) => {
    const { evalCase, usages } = run.groundTruth as E2eEvalGroundTruth

    return {
      callsCount: usages.length,
      estimatedCost: helper.estimateCost(usages),
      budget: EVAL_BUDGETS[evalCase.budget].costUsd,
    }
  })
  .generateScore(({ results }) => {
    const { callsCount, estimatedCost, budget } = results.preprocessStepResult

    if (callsCount === 0 || estimatedCost === undefined) return 0

    return estimatedCost <= budget ? 1 : budget / estimatedCost
  })
  .generateReason(({ results }) => {
    const { estimatedCost, budget } = results.preprocessStepResult

    return estimatedCost === undefined
      ? 'Cost unknown: no usage or an unpriced model.'
      : `Estimated cost ~$${estimatedCost.toFixed(4)} against a budget of $${budget}.`
  })
