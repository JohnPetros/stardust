import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { env } from '@/env'
import { E2eTesterRestFixture } from '@/mastra/agents/e2e-tester/controllers/tests/e2e-tester-rest-fixture'

const UNKNOWN_RUN_ID = '00000000-0000-4000-8000-000000000000'

describe('E2eTesterStopRunController', () => {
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
        `/e2e-tester/v1/runs/${UNKNOWN_RUN_ID}/stop`,
        { method: 'POST' },
        { key },
      )

      expect(status).toBe(401)
    }
  })

  it('answers not found for an invalid id and an unknown run', async () => {
    const invalid = await fixture.stopRun('not-a-uuid')
    const unknown = await fixture.stopRun(UNKNOWN_RUN_ID)

    expect(invalid.status).toBe(404)
    expect(invalid.body.error.code).toBe('run_not_found')
    expect(unknown.status).toBe(404)
    expect(unknown.body.error.code).toBe('run_not_found')
  })

  it('stops a run in flight, then ends it as failed/cancelled', async () => {
    fixture.workflowMode = 'hang'
    const accepted = await fixture.createRun(
      E2eTesterRestFixture.buildInput(),
      'key-hang',
    )
    await fixture.waitForStatus(accepted.body.run_id, 'running')

    const stopped = await fixture.stopRun(accepted.body.run_id)

    expect(stopped.status).toBe(202)
    expect(stopped.body).toEqual({ run_id: accepted.body.run_id, status: 'stopping' })

    const finished = await fixture.waitForRun(accepted.body.run_id)

    expect(finished.status).toBe('failed')
    expect(finished.error.code).toBe('cancelled')
  })

  it('answers 200 without changes for a finished run, and repeated stops are harmless', async () => {
    const accepted = await fixture.createRun(
      E2eTesterRestFixture.buildInput(),
      'key-done',
    )
    await fixture.waitForRun(accepted.body.run_id)

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const stopped = await fixture.stopRun(accepted.body.run_id)

      expect(stopped.status).toBe(200)
      expect(stopped.body.status).toBe('completed')
    }
  })
})
