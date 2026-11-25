import { agentConfig } from '@mastra/core/agent'

import { PLANNER_MODELS } from '@/mastra/agents/e2e-tester/constants/e2e-tester-models'
import { EXECUTOR_PROVIDER_OPTIONS } from '@/mastra/agents/e2e-tester/constants/executor-provider-options'

export default agentConfig({
  description:
    'Planeja os casos de teste E2E de um milestone a partir do PRD e dos requisitos afetados.',
  model: PLANNER_MODELS,
  defaultOptions: { providerOptions: EXECUTOR_PROVIDER_OPTIONS },
  workspace: undefined,
})
