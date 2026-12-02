import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { env } from '@/env'
import { E2eTesterRestFixture } from '@/mastra/agents/e2e-tester/controllers/tests/e2e-tester-rest-fixture'

describe('E2eTesterCreateRunController', () => {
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
      const { status, body } = await fixture.request(
        '/e2e-tester/v1/runs',
        { method: 'POST', body: '{}' },
        { key },
      )

      expect(status).toBe(401)
      expect(body).toEqual({ error: { code: 'unauthorized' } })
    }
  })

  it('requires the Idempotency-Key header', async () => {
    const { status, body } = await fixture.request('/e2e-tester/v1/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(E2eTesterRestFixture.buildInput()),
    })

    expect(status).toBe(400)
    expect(body.error.code).toBe('missing_idempotency_key')
  })

  it('rejects an invalid input and names the invalid fields', async () => {
    const { status, body } = await fixture.createRun(
      E2eTesterRestFixture.buildInput({ head_sha: 'nope', affected_requirements: [] }),
      'key-invalid',
    )

    expect(status).toBe(400)
    expect(body.error.code).toBe('invalid_input')
    expect(body.error.message).toContain('head_sha')
    expect(body.error.message).toContain('affected_requirements')
  })

  it('accepts a valid input, replays it and rejects a different body with the same key', async () => {
    const input = E2eTesterRestFixture.buildInput()
    const first = await fixture.createRun(input, 'key-1')

    expect(first.status).toBe(202)
    expect(first.body.run_id).toEqual(expect.any(String))
    expect(['started', 'running', 'completed']).toContain(first.body.status)

    const finished = await fixture.waitForRun(first.body.run_id)
    expect(finished.status).toBe('completed')
    expect(finished.output).toMatchObject({
      head_sha: input.head_sha,
      status: 'não_aplicável',
    })

    const replay = await fixture.createRun(input, 'key-1')
    expect(replay.status).toBe(202)
    expect(replay.body.run_id).toBe(first.body.run_id)

    const conflict = await fixture.createRun(
      E2eTesterRestFixture.buildInput({ release_pull_number: 99 }),
      'key-1',
    )
    expect(conflict.status).toBe(409)
    expect(conflict.body.error.code).toBe('idempotency_conflict')
  })
})
