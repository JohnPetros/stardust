export const E2E_USAGE_RECORDER_KEY = 'e2eUsageRecorder'

export type E2eUsageRecorder = (usage: {
  modelId?: string
  inputTokens: number
  cachedInputTokens: number
  outputTokens: number
}) => void
