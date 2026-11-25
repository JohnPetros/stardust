import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { env } from '@/env'
import { E2eTesterRestFixture } from '@/mastra/agents/e2e-tester/controllers/tests/e2e-tester-rest-fixture'

const UNKNOWN_RUN_ID = '00000000-0000-4000-8000-000000000000'

describe('E2eTesterGetRunController', () => {
  let fixture: E2eTesterRestFixture

  beforeAll(async () => {
    fixture = await E2eTesterRestFixture.start()
  })

  beforeEach(async () => {
    await fixture.reset()
  })

  afterAll(async () => {
    await fixture.close()
  })

  it('rejects a missing, wrong or other-agent API key', async () => {
    for (const key of [
      null,
      'wrong-key-with-at-least-32-characters-x',
      env.PR_REVIEWER_API_KEY,
    ]) {
      const { status } = await fixture.request(
        `/e2e-tester/v1/runs/${UNKNOWN_RUN_ID}`,
        {},
        { key },
      )

      expect(status).toBe(401)
    }
  })

  it('answers not found for an invalid id, an unknown run and a run of another agent', async () => {
    const invalid = await fixture.request('/e2e-tester/v1/runs/not-a-uuid')
    const unknown = await fixture.request(`/e2e-tester/v1/runs/${UNKNOWN_RUN_ID}`)

    expect(invalid.status).toBe(404)
    expect(invalid.body.error.code).toBe('run_not_found')
    expect(unknown.status).toBe(404)
    expect(unknown.body.error.code).toBe('run_not_found')

    const otherAgent = await fixture.crewDatabase.drizzle
      .insert((await import('@/database/models/agent-runs-model')).AgentRunsModel)
      .values({
        agent: 'pr-reviewer',
        idempotencyKey: 'other',
        inputHash: 'hash',
        input: {},
      })
      .returning({
        id: (await import('@/database/models/agent-runs-model')).AgentRunsModel.id,
      })
    const response = await fixture.request(`/e2e-tester/v1/runs/${otherAgent[0].id}`)

    expect(response.status).toBe(404)
    expect(response.body.error.code).toBe('run_not_found')
  })

  it('returns the output of a completed run', async () => {
    const accepted = await fixture.createRun(E2eTesterRestFixture.buildInput(), 'key-ok')
    await fixture.waitForRun(accepted.body.run_id)

    const { status, body } = await fixture.request(
      `/e2e-tester/v1/runs/${accepted.body.run_id}`,
    )

    expect(status).toBe(200)
    expect(body.status).toBe('completed')
    expect(body.output.status).toBe('não_aplicável')
    expect(body.error).toBeUndefined()
  })

  it('returns the error of a failed run and no output', async () => {
    fixture.workflowMode = 'fail'
    const accepted = await fixture.createRun(
      E2eTesterRestFixture.buildInput(),
      'key-fail',
    )
    await fixture.waitForRun(accepted.body.run_id)

    const { body } = await fixture.request(`/e2e-tester/v1/runs/${accepted.body.run_id}`)

    expect(body.status).toBe('failed')
    expect(body.error.code).toBe('invalid_plan')
    expect(body.error.message).toBe('O plano de testes gerado não passou na validação.')
    expect(body.output).toBeUndefined()
  })
})
