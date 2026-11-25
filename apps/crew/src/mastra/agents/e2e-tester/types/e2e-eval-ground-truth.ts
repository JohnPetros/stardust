import type { E2eTestInput } from '@/mastra/agents/e2e-tester/types/e2e-test-input'
import type { EvalCase } from '@/mastra/agents/e2e-tester/types/eval-case'

export type E2eEvalUsage = {
  modelId?: string
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
}

export type E2eEvalArtifact = { kind: 'screenshot' | 'trace'; data: Buffer }

export type E2eEvalGroundTruth = {
  evalCase: EvalCase
  input: E2eTestInput
  usages: E2eEvalUsage[]
  artifacts: E2eEvalArtifact[]
  durationMs: number
}
