import { agentConfig } from '@mastra/core/agent'

import { EXECUTOR_MODELS } from '@/mastra/agents/e2e-tester/constants/e2e-tester-models'
import { EXECUTOR_PROVIDER_OPTIONS } from '@/mastra/agents/e2e-tester/constants/executor-provider-options'

export default agentConfig({
  description:
    'Executa um caso de teste E2E no navegador contra o staging e conclui com um veredito baseado em evidências.',
  model: EXECUTOR_MODELS,
  defaultOptions: { providerOptions: EXECUTOR_PROVIDER_OPTIONS },
  workspace: undefined,
})
