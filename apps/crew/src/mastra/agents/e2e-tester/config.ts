import { agentConfig } from '@mastra/core/agent'

import { PLANNER_MODELS } from '@/mastra/agents/e2e-tester/constants/e2e-tester-models'

export default agentConfig({
  description:
    'Testa no staging os requisitos afetados de cada milestone de uma release do StarDust, com um planejador e um executor de casos de teste E2E.',
  model: PLANNER_MODELS,
  workspace: undefined,
})
