import { randomUUID } from 'node:crypto'

import { Mastra } from '@mastra/core'
import { RequestContext } from '@mastra/core/request-context'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  E2eEvalHelper,
  InMemoryArtifactsRepository,
} from '@/mastra/agents/e2e-tester/evals/helpers/e2e-eval-helper'
import { costScorer } from '@/mastra/agents/e2e-tester/evals/scorers/cost-scorer'
import { coverageScorer } from '@/mastra/agents/e2e-tester/evals/scorers/coverage-scorer'
import { credentialsLeakScorer } from '@/mastra/agents/e2e-tester/evals/scorers/credentials-leak-scorer'
import { durationScorer } from '@/mastra/agents/e2e-tester/evals/scorers/duration-scorer'
import { evidenceScorer } from '@/mastra/agents/e2e-tester/evals/scorers/evidence-scorer'
import { plantedVerdictsScorer } from '@/mastra/agents/e2e-tester/evals/scorers/planted-verdicts-scorer'
import { validOutputScorer } from '@/mastra/agents/e2e-tester/evals/scorers/valid-output-scorer'
import { E2E_USAGE_RECORDER_KEY } from '@/mastra/agents/e2e-tester/constants/usage-recorder-key'
import { E2eTesterFixture } from '@/mastra/agents/e2e-tester/tests/e2e-tester-fixture'
import type { E2eEvalGroundTruth } from '@/mastra/agents/e2e-tester/types/e2e-eval-ground-truth'
import type { E2eTestOutput } from '@/mastra/agents/e2e-tester/types/e2e-test-output'
import type { EvalCase } from '@/mastra/agents/e2e-tester/types/eval-case'
import { RUN_ID_KEY } from '@/mastra/run-id-key'
import { E2eTestWorkflow } from '@/mastra/workflows/e2e-test-workflow'

const TEST_TIMEOUT_MS = 50 * 60_000

const fixture = new E2eTesterFixture()
const helper = new E2eEvalHelper()

const SCORERS = [
  validOutputScorer,
  coverageScorer,
  evidenceScorer,
  plantedVerdictsScorer,
  credentialsLeakScorer,
  costScorer,
  durationScorer,
]

describe('E2E Tester Agent (live, staging)', () => {
  const datasets = helper.load()

  beforeAll(async () => {
    await helper.assertPrerequisites(datasets)
  })

  async function evaluate(dataset: EvalCase) {
    const input = helper.buildInput(dataset)
    const artifacts = new InMemoryArtifactsRepository()
    const recorder = helper.createUsageRecorder(dataset.id)
    const requestContext = new RequestContext()
    const mastra = new Mastra({
      agents: { 'e2e-tester': fixture.loadE2eTesterAgent() },
      workflows: {
        'e2e-test': new E2eTestWorkflow({
          agentRunArtifactsRepository: artifacts,
        }).create(),
      },
      logger: false,
    })

    requestContext.set(RUN_ID_KEY, randomUUID())
    requestContext.set(E2E_USAGE_RECORDER_KEY, recorder.record)

    const startedAt = Date.now()
    const run = await mastra.getWorkflow('e2e-test').createRun()
    const result = await run.start({ inputData: input, requestContext })
    const durationMs = Date.now() - startedAt

    if (result.status !== 'success') {
      const code = (result as { error?: { details?: { code?: string } } }).error?.details
        ?.code
      throw new Error(
        `Workflow ended as ${result.status}${code ? ` (code ${code})` : ''} for ${dataset.id}.`,
      )
    }

    const output = result.result as E2eTestOutput
    const groundTruth: E2eEvalGroundTruth = {
      evalCase: dataset,
      input,
      usages: recorder.usages,
      artifacts: artifacts.added.map(({ kind, data }) => ({ kind, data })),
      durationMs,
    }
    const scores: Record<string, number> = {}

    for (const scorer of SCORERS) {
      const scored = await scorer.run({ input, output, groundTruth })

      scores[scorer.id] = scored.score ?? 0
    }

    console.log(
      [
        `[e2e-eval] ${dataset.id}: ${output.status} in ${(durationMs / 60_000).toFixed(1)} min`,
        ...output.requirements.map(
          (requirement) =>
            `  ${requirement.id}: ${requirement.status}${requirement.cause ? ` (${requirement.cause})` : ''}`,
        ),
        ...output.cases
          .filter((testCase) => testCase.status !== 'passou')
          .map(
            (testCase) =>
              `  case ${testCase.id}: ${testCase.status}${testCase.failure ? ` (${testCase.failure.cause}; fix: ${testCase.failure.fix_suggestion})` : ''} - ${testCase.summary}`,
          ),
        ...output.requirements
          .filter((requirement) => requirement.cause)
          .map(
            (requirement) =>
              `  ${requirement.id} cause ${requirement.cause}; fix: ${requirement.fix_suggestion}; observed: ${requirement.observed.slice(0, 300)}`,
          ),
        ...output.limitations.map((limitation) => `  limitation: ${limitation}`),
        `  scores: ${JSON.stringify(scores)}`,
      ].join('\n'),
    )

    return scores
  }

  for (const dataset of datasets) {
    it(
      dataset.description,
      async () => {
        const scores = await evaluate(dataset)

        for (const [scorerId, score] of Object.entries(scores)) {
          expect(score, scorerId).toBe(1)
        }
      },
      TEST_TIMEOUT_MS,
    )
  }
})
