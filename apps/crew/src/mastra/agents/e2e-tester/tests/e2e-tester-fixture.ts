import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  type Agent,
  assembleAgentFromFsEntry,
  type FsAgentConfig,
  type FsAgentEntry,
} from '@mastra/core/agent'

import parentConfig from '@/mastra/agents/e2e-tester/config'
import executorConfig from '@/mastra/agents/e2e-tester/subagents/executor/config'
import plannerConfig from '@/mastra/agents/e2e-tester/subagents/planner/config'
import { type ScriptedStep, ScriptedModel } from '@/tests/scripted-model'

type AgentModel = NonNullable<FsAgentConfig['model']>

type LoadE2eTesterAgentOptions = {
  model?: AgentModel
  modelsByAgent?: Record<string, AgentModel>
}

const AGENT_DIRECTORY = fileURLToPath(new URL('../', import.meta.url))

const SUBAGENT_CONFIGS: Record<string, FsAgentConfig> = {
  planner: plannerConfig,
  executor: executorConfig,
}

export class E2eTesterFixture {
  loadE2eTesterAgent({
    model,
    modelsByAgent = {},
  }: LoadE2eTesterAgentOptions = {}): Agent {
    const withModel = (agentName: string, config: FsAgentConfig): FsAgentConfig => {
      const replacement = modelsByAgent[agentName] ?? model

      return replacement ? { ...config, model: replacement } : config
    }

    const subagents: FsAgentEntry[] = Object.entries(SUBAGENT_CONFIGS).map(
      ([name, config]) => ({
        name,
        config: withModel(name, config),
        instructionsMd: this.readText(`subagents/${name}/instructions.md`),
        defaultWorkspaceBasePath: this.buildWorkspaceBasePath(`e2e-tester/${name}`),
      }),
    )

    return assembleAgentFromFsEntry({
      name: 'e2e-tester',
      config: withModel('e2e-tester', parentConfig),
      instructionsMd: this.readText('instructions.md'),
      subagents,
      defaultWorkspaceBasePath: this.buildWorkspaceBasePath('e2e-tester'),
    })
  }

  scriptedModel(steps: ScriptedStep[]): ScriptedModel {
    return new ScriptedModel(steps)
  }

  private buildWorkspaceBasePath(name: string): string {
    return join(tmpdir(), 'crew-test-workspace', name)
  }

  private readText(relativePath: string): string {
    return readFileSync(`${AGENT_DIRECTORY}${relativePath}`, 'utf8')
  }
}
