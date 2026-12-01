import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { env } from '@/env'
import { E2eTesterRestFixture } from '@/mastra/agents/e2e-tester/controllers/tests/e2e-tester-rest-fixture'

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'

describe('E2eTesterGetArtifactController', () => {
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
      const response = await fixture.rawRequest(
        `/e2e-tester/v1/runs/${UNKNOWN_ID}/artifacts/${UNKNOWN_ID}`,
        {},
        { key },
      )

      expect(response.status).toBe(401)
    }
  })

  it('serves the binary with its headers', async () => {
    const { runId, artifactId, data } = await fixture.addRunWithArtifact()

    const response = await fixture.rawRequest(
      `/e2e-tester/v1/runs/${runId}/artifacts/${artifactId}`,
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/png')
    expect(response.headers.get('Content-Length')).toBe(String(data.byteLength))
    expect(response.headers.get('Content-Disposition')).toContain('attachment')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(Buffer.from(await response.arrayBuffer())).toEqual(data)
  })

  it('answers artifact_not_found for another run and for an unknown id', async () => {
    const { artifactId } = await fixture.addRunWithArtifact()
    const other = await fixture.createRun(E2eTesterRestFixture.buildInput(), 'key-other')
    await fixture.waitForRun(other.body.run_id)

    const anotherRun = await fixture.request(
      `/e2e-tester/v1/runs/${other.body.run_id}/artifacts/${artifactId}`,
    )
    const unknown = await fixture.request(
      `/e2e-tester/v1/runs/${other.body.run_id}/artifacts/${UNKNOWN_ID}`,
    )

    for (const response of [anotherRun, unknown]) {
      expect(response.status).toBe(404)
      expect(response.body.error.code).toBe('artifact_not_found')
    }
  })

  it('removes the artifacts together with their run', async () => {
    const { runId } = await fixture.addRunWithArtifact()

    expect(await fixture.countArtifactsOfRun(runId)).toBe(1)

    await fixture.removeRun(runId)

    expect(await fixture.countArtifactsOfRun(runId)).toBe(0)
  })
})
