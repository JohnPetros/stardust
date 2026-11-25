import { randomUUID } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { unzipSync } from 'fflate'
import { chromium } from 'playwright-core'

import type {
  AgentRunArtifactsRepository,
  NewAgentRunArtifact,
} from '@/database/repositories/agent-run-artifacts-repository'
import { AppError } from '@/errors/app-error'
import { MODEL_PRICES } from '@/mastra/agents/e2e-tester/constants/model-prices'
import { STAGING_WEB_URL } from '@/mastra/agents/e2e-tester/constants/staging-target'
import { evalCaseSchema } from '@/mastra/agents/e2e-tester/schemas/eval-case-schema'
import type { E2eEvalUsage } from '@/mastra/agents/e2e-tester/types/e2e-eval-ground-truth'
import type { E2eTestInput } from '@/mastra/agents/e2e-tester/types/e2e-test-input'
import type { EvalCase } from '@/mastra/agents/e2e-tester/types/eval-case'

const DATASETS_DIRECTORY = fileURLToPath(new URL('../datasets/', import.meta.url))
const REPOSITORY_ROOT = new URL('../../../../../../../../', import.meta.url)
const CASE_FILE_SUFFIX = '-case.json'
const MISSING_API_KEY_PLACEHOLDER = 'test-anthropic-key'
const TEST_VALUE_PREFIX = 'test-'
const TOKENS_PER_PRICE_UNIT = 1_000_000
const HEALTH_TIMEOUT_MS = 15_000

type E2eEvalHelperDependencies = {
  directory?: string
  fetchStaging?: (url: string, init: { signal: AbortSignal }) => Promise<{ ok: boolean }>
}

export class InMemoryArtifactsRepository implements AgentRunArtifactsRepository {
  readonly added: NewAgentRunArtifact[] = []

  async add(artifact: NewAgentRunArtifact) {
    this.added.push(artifact)

    return { id: randomUUID(), bytes: artifact.data.byteLength }
  }

  async findByRunAndId() {
    return null
  }

  async removeCreatedBefore() {
    return 0
  }
}

export class E2eEvalHelper {
  private readonly directory: string
  private readonly fetchStaging: NonNullable<E2eEvalHelperDependencies['fetchStaging']>
  private readonly totals = new Map<string, E2eEvalUsage[]>()

  constructor({
    directory = DATASETS_DIRECTORY,
    fetchStaging = (url, init) => fetch(url, init),
  }: E2eEvalHelperDependencies = {}) {
    this.directory = directory
    this.fetchStaging = fetchStaging
  }

  load(): EvalCase[] {
    let fileNames: string[]

    try {
      fileNames = readdirSync(this.directory)
        .filter((fileName) => fileName.endsWith(CASE_FILE_SUFFIX))
        .sort()
    } catch {
      return []
    }

    return fileNames.map((fileName) => this.readCase(fileName))
  }

  async assertPrerequisites(
    datasets: EvalCase[],
    apiKey = process.env.ANTHROPIC_API_KEY,
    explorerPassword = process.env.CREW_E2E_EXPLORER_PASSWORD,
  ) {
    if (datasets.length === 0) {
      throw this.setupError(
        'No eval datasets found. Add <id>-case.json files to src/mastra/agents/e2e-tester/evals/datasets/.',
        'eval_datasets_missing',
      )
    }

    if (!apiKey || apiKey === MISSING_API_KEY_PLACEHOLDER) {
      throw this.setupError(
        'ANTHROPIC_API_KEY is required to run the e2e-tester evals.',
        'eval_api_key_missing',
      )
    }

    if (!explorerPassword || explorerPassword.startsWith(TEST_VALUE_PREFIX)) {
      throw this.setupError(
        'CREW_E2E_EXPLORER_PASSWORD (the staging Explorer password) is required to run the e2e-tester evals.',
        'eval_explorer_password_missing',
      )
    }

    if (!existsSync(chromium.executablePath())) {
      throw this.setupError(
        'The pinned Chromium is not installed. Run `pnpm --filter @stardust/crew exec playwright-core install chromium`.',
        'eval_browser_missing',
      )
    }

    await this.assertStagingHealthy()
  }

  buildInput(evalCase: EvalCase): E2eTestInput {
    const { prd_markdown: inlinePrd, ...rest } = evalCase.input

    return {
      ...rest,
      prd_markdown:
        inlinePrd ??
        readFileSync(new URL(rest.milestone.prd_path, REPOSITORY_ROOT), 'utf8'),
      trusted_instructions: readFileSync(new URL('AGENTS.md', REPOSITORY_ROOT), 'utf8'),
    }
  }

  createUsageRecorder(scenario: string): {
    usages: E2eEvalUsage[]
    record: (usage: E2eEvalUsage) => void
  } {
    const usages: E2eEvalUsage[] = []

    this.totals.set(scenario, usages)

    return { usages, record: (usage) => usages.push(usage) }
  }

  estimateCost(usages: E2eEvalUsage[]): number | undefined {
    let total = 0

    for (const usage of usages) {
      const priceKey = Object.keys(MODEL_PRICES).find((key) =>
        usage.modelId?.includes(key),
      )

      if (!priceKey) return undefined

      const price = MODEL_PRICES[priceKey as keyof typeof MODEL_PRICES]
      const uncached = Math.max(usage.inputTokens - usage.cachedInputTokens, 0)

      total +=
        (uncached * price.input +
          usage.cachedInputTokens * price.cachedInput +
          usage.outputTokens * price.output) /
        TOKENS_PER_PRICE_UNIT
    }

    return total
  }

  readTraceTexts(data: Buffer): string[] {
    try {
      return Object.values(unzipSync(new Uint8Array(data))).map((file) =>
        Buffer.from(file).toString('utf8'),
      )
    } catch {
      return [data.toString('latin1')]
    }
  }

  report(): string {
    const lines = [...this.totals.entries()].map(([scenario, usages]) => {
      const cost = this.estimateCost(usages)

      return `  ${scenario}: ${usages.length} model calls, ${cost === undefined ? 'cost n/a (unpriced model)' : `~$${cost.toFixed(4)}`}`
    })

    return [
      'Token usage and estimated cost (USD, from fixed price constants, not billed amounts)',
      ...lines,
    ].join('\n')
  }

  private async assertStagingHealthy() {
    try {
      const response = await this.fetchStaging(STAGING_WEB_URL, {
        signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      })

      if (response.ok) return
    } catch {
      // Falls through to the setup error below.
    }

    throw this.setupError(
      `The staging Web App (${STAGING_WEB_URL}) is not healthy.`,
      'eval_staging_unhealthy',
    )
  }

  private setupError(message: string, code: string): AppError {
    return new AppError(message, 'Eval setup', { code })
  }

  private readCase(fileName: string): EvalCase {
    const parsed = evalCaseSchema.safeParse(
      JSON.parse(readFileSync(`${this.directory}${fileName}`, 'utf8')),
    )

    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => issue.path.join('.'))

      throw new AppError(
        `Invalid dataset ${fileName}: ${fields.join(', ')}`,
        'Invalid dataset',
        { code: 'invalid_eval_dataset' },
      )
    }

    if (`${parsed.data.id}${CASE_FILE_SUFFIX}` !== fileName) {
      throw new AppError(
        `Dataset ${fileName} must have id "${fileName.slice(0, -CASE_FILE_SUFFIX.length)}".`,
        'Invalid dataset',
        { code: 'invalid_eval_dataset' },
      )
    }

    return parsed.data
  }
}
