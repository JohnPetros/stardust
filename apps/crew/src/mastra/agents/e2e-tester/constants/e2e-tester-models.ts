import type { ModelWithRetries } from '@mastra/core/agent'

export const PLANNER_MODELS: ModelWithRetries[] = [
  { model: 'anthropic/claude-sonnet-5-5', maxRetries: 1 },
]

export const EXECUTOR_MODELS: ModelWithRetries[] = [
  { model: 'anthropic/claude-sonnet-5-5', maxRetries: 1 },
  { model: 'anthropic/claude-opus-5-5', maxRetries: 0 },
]

export const STRUCTURING_MODELS: ModelWithRetries[] = [
  { model: 'anthropic/claude-haiku-5-5', maxRetries: 1 },
  { model: 'anthropic/claude-sonnet-5-5', maxRetries: 0 },
]
