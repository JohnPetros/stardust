import { createScorer } from '@mastra/core/evals'

import { EVAL_BUDGETS } from '@/mastra/agents/e2e-tester/constants/eval-budgets'
import type { E2eEvalGroundTruth } from '@/mastra/agents/e2e-tester/types/e2e-eval-ground-truth'

export const durationScorer = createScorer({
  id: 'e2e-duration',
  description: 'Wall-clock duration of the run against the budget of its dataset.',
})
  .preprocess(({ run }) => {
    const { evalCase, durationMs } = run.groundTruth as E2eEvalGroundTruth

    return { durationMs, budgetMs: EVAL_BUDGETS[evalCase.budget].durationMs }
  })
  .generateScore(({ results }) => {
    const { durationMs, budgetMs } = results.preprocessStepResult

    return durationMs <= budgetMs ? 1 : budgetMs / durationMs
  })
  .generateReason(({ results }) => {
    const { durationMs, budgetMs } = results.preprocessStepResult

    return `Duration ${(durationMs / 60_000).toFixed(1)} min against a budget of ${(budgetMs / 60_000).toFixed(0)} min.`
  })
