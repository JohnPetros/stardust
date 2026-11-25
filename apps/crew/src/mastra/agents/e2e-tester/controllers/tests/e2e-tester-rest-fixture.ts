import { AppError } from '@/errors/app-error'
import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from '@testcontainers/postgresql'
import { Mastra } from '@mastra/core'
import { and, eq, inArray } from 'drizzle-orm'
import { Hono } from 'hono'

import { App } from '@/app'
import { CrewDatabase, resolveMigrationsFolder } from '@/database/drizzle'
import { AgentRunArtifactsModel } from '@/database/models/agent-run-artifacts-model'
import { AgentRunsModel } from '@/database/models/agent-runs-model'
import { DrizzleAgentRunArtifactsRepository } from '@/database/repositories/agent-run-artifacts-repository'
import { DrizzleAgentRunsRepository } from '@/database/repositories/agent-runs-repository'
import { env } from '@/env'
import { E2E_TESTER_AGENT } from '@/mastra/agents/e2e-tester/constants/e2e-tester-agent'
import { E2E_TESTER_FAILURES } from '@/mastra/agents/e2e-tester/constants/e2e-tester-failures'
import { E2eTesterCreateRunController } from '@/mastra/agents/e2e-tester/controllers/e2e-tester-create-run-controller'
import { E2eTesterGetArtifactController } from '@/mastra/agents/e2e-tester/controllers/e2e-tester-get-artifact-controller'
import { E2eTesterGetRunController } from '@/mastra/agents/e2e-tester/controllers/e2e-tester-get-run-controller'
import { E2eTesterStopRunController } from '@/mastra/agents/e2e-tester/controllers/e2e-tester-stop-run-controller'
import type { E2eTestInput } from '@/mastra/agents/e2e-tester/types/e2e-test-input'
import type { E2eTestOutput } from '@/mastra/agents/e2e-tester/types/e2e-test-output'

const POSTGRES_IMAGE = 'pgvector/pgvector:pg17'
const POLL_INTERVAL_MS = 50
const POLL_TIMEOUT_MS = 10_000
const SHUTDOWN_GRACE_MS = 1_000
const AGENT_KEY_HEADER = 'Authorization'

export type ApiResponse = { status: number; body: ApiBody }

export type ApiBody = {
  run_id: string
  status: string
  output: E2eTestOutput
  error: { code: string; message: string }
}

export type WorkflowMode = 'complete' | 'fail' | 'hang'

export class E2eTesterRestFixture {
  workflowMode: WorkflowMode = 'complete'

  private constructor(
    private readonly container: StartedPostgreSqlContainer,
    readonly crewDatabase: CrewDatabase,
    readonly app: App,
    readonly artifacts: DrizzleAgentRunArtifactsRepository,
    private readonly server: Hono,
  ) {}

  static async start(): Promise<E2eTesterRestFixture> {
    const container = await new PostgreSqlContainer(POSTGRES_IMAGE)
      .withDatabase('crew')
      .withUsername('crew')
      .withPassword('crew')
      .start()
    const crewDatabase = new CrewDatabase(container.getConnectionUri())

    try {
      await crewDatabase.migrate(resolveMigrationsFolder())

      return E2eTesterRestFixture.build(container, crewDatabase)
    } catch (error) {
      await crewDatabase.close()
      await container.stop()
      throw error
    }
  }

  private static build(
    container: StartedPostgreSqlContainer,
    crewDatabase: CrewDatabase,
  ) {
    let fixture: E2eTesterRestFixture | undefined
    const artifacts = new DrizzleAgentRunArtifactsRepository(crewDatabase.drizzle)

    const app = new App({
      agentRunsRepository: new DrizzleAgentRunsRepository(crewDatabase.drizzle),
      agentRunArtifactsRepository: artifacts,
      agentPolicies: {
        [E2E_TESTER_AGENT]: { timeoutMs: 60_000, failureMessages: E2E_TESTER_FAILURES },
      },
      logger: { info: () => {}, warn: () => {}, error: () => {} },
      runWorkflow: async (_workflowId, inputData) => {
        const mode = fixture?.workflowMode

        if (mode === 'fail') {
          throw new AppError('Invalid plan.', 'Invalid plan', { code: 'invalid_plan' })
        }

        if (mode === 'hang') return new Promise<never>(() => {})

        return E2eTesterRestFixture.buildOutput(inputData as E2eTestInput)
      },
    })

    const mastra = new Mastra({
      logger: false,
      server: {
        apiRoutes: [
          new E2eTesterCreateRunController(app).route(),
          new E2eTesterGetRunController(app).route(),
          new E2eTesterStopRunController(app).route(),
          new E2eTesterGetArtifactController(app).route(),
        ],
      },
    })

    const server = new Hono()

    for (const route of mastra.getServer()?.apiRoutes ?? []) {
      if (
        '_mastraSchemaRoute' in route ||
        !('handler' in route) ||
        route.method === 'ALL'
      )
        continue

      const middleware = [route.middleware ?? []].flat()

      server.on([route.method], [route.path], ...middleware, route.handler)
    }

    fixture = new E2eTesterRestFixture(container, crewDatabase, app, artifacts, server)

    return fixture
  }

  static buildInput(overrides: Partial<E2eTestInput> = {}): E2eTestInput {
    return {
      repository: 'JohnPetros/stardust',
      release_pull_number: 12,
      head_sha: 'a'.repeat(40),
      base_sha: 'b'.repeat(40),
      environment: 'staging',
      milestone: {
        number: 3,
        title: 'Milestone de teste',
        prd_path: 'documentation/prds/global/example-prd.md',
        prd_url:
          'https://github.com/JohnPetros/stardust/blob/' +
          `${'a'.repeat(40)}/documentation/prds/global/example-prd.md`,
      },
      affected_requirements: ['RP-01', 'RP-02'],
      prd_markdown: '# PRD',
      trusted_instructions: '# AGENTS',
      ...overrides,
    }
  }

  static buildOutput(input: E2eTestInput): E2eTestOutput {
    return {
      milestone: { number: input.milestone.number, title: input.milestone.title },
      prd_url: input.milestone.prd_url,
      head_sha: input.head_sha,
      environment: 'staging',
      status: 'não_aplicável',
      summary: 'Nenhum requisito aplicável ao staging.',
      limitations: [],
      requirements: input.affected_requirements.map((id) => ({
        id,
        status: 'não_aplicável' as const,
        expected: 'Comportamento esperado.',
        observed: 'Não aplicável ao staging.',
        evidence: [],
      })),
      cases: [],
    }
  }

  async reset() {
    this.workflowMode = 'complete'

    const unfinished = await this.crewDatabase.drizzle
      .select({ id: AgentRunsModel.id })
      .from(AgentRunsModel)
      .where(
        and(
          eq(AgentRunsModel.agent, E2E_TESTER_AGENT),
          inArray(AgentRunsModel.status, ['started', 'running', 'stopping']),
        ),
      )

    for (const { id } of unfinished) await this.app.stopRun(E2E_TESTER_AGENT, id)

    await this.waitUntilNothingIsUnfinished()
    await this.crewDatabase.drizzle.delete(AgentRunsModel)
  }

  async close() {
    await this.app.shutdown({ graceMs: SHUTDOWN_GRACE_MS })
    await this.crewDatabase.close()
    await this.container.stop()
  }

  async countArtifactsOfRun(runId: string): Promise<number> {
    const rows = await this.crewDatabase.drizzle
      .select({ id: AgentRunArtifactsModel.id })
      .from(AgentRunArtifactsModel)
      .where(eq(AgentRunArtifactsModel.runId, runId))

    return rows.length
  }

  async removeRun(runId: string) {
    await this.crewDatabase.drizzle
      .delete(AgentRunsModel)
      .where(eq(AgentRunsModel.id, runId))
  }

  async rawRequest(
    path: string,
    init: RequestInit = {},
    { key = env.E2E_TESTER_API_KEY as string | null } = {},
  ): Promise<Response> {
    const headers = new Headers(init.headers)

    if (key) headers.set(AGENT_KEY_HEADER, `Bearer ${key}`)

    return this.server.request(path, { ...init, headers })
  }

  async request(
    path: string,
    init: RequestInit = {},
    options: { key?: string | null } = {},
  ): Promise<ApiResponse> {
    const response = await this.rawRequest(path, init, options)

    return { status: response.status, body: (await response.json()) as ApiBody }
  }

  createRun(input: E2eTestInput, idempotencyKey: string) {
    return this.request('/e2e-tester/v1/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(input),
    })
  }

  stopRun(runId: string) {
    return this.request(`/e2e-tester/v1/runs/${runId}/stop`, { method: 'POST' })
  }

  async waitForRun(runId: string): Promise<ApiBody> {
    return this.waitFor(runId, (status) => status === 'completed' || status === 'failed')
  }

  async waitForStatus(runId: string, expected: string): Promise<ApiBody> {
    return this.waitFor(runId, (status) => status === expected)
  }

  async addRunWithArtifact(): Promise<{
    runId: string
    artifactId: string
    data: Buffer
  }> {
    const accepted = await this.createRun(
      E2eTesterRestFixture.buildInput(),
      `artifact-${crypto.randomUUID()}`,
    )
    await this.waitForRun(accepted.body.run_id)

    const data = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
    const { id } = await this.artifacts.add({
      runId: accepted.body.run_id,
      kind: 'screenshot',
      contentType: 'image/png',
      data,
    })

    return { runId: accepted.body.run_id, artifactId: id, data }
  }

  private async waitFor(
    runId: string,
    isDone: (status: string) => boolean,
  ): Promise<ApiBody> {
    const deadline = Date.now() + POLL_TIMEOUT_MS

    while (Date.now() < deadline) {
      const { body } = await this.request(`/e2e-tester/v1/runs/${runId}`)

      if (isDone(body.status)) return body

      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
    }

    throw new Error(`Run ${runId} did not reach the expected state in time.`)
  }

  private async waitUntilNothingIsUnfinished() {
    const deadline = Date.now() + POLL_TIMEOUT_MS

    while (Date.now() < deadline) {
      const rows = await this.crewDatabase.drizzle
        .select({ id: AgentRunsModel.id })
        .from(AgentRunsModel)
        .where(inArray(AgentRunsModel.status, ['started', 'running', 'stopping']))

      if (rows.length === 0) return

      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
    }
  }
}
