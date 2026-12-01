import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { strFromU8, unzipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { TraceSanitizer } from '@/mastra/agents/e2e-tester/browser/trace-sanitizer'
import { EXPLORER_EMAIL } from '@/mastra/agents/e2e-tester/constants/staging-target'

const PASSWORD = 'explorer-password-123'
const SESSION_COOKIE = 'session-cookie-value-0123456789abcdef'
const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.c2lnbmF0dXJlLWJ5dGVz'

type TraceEvent = Record<string, unknown>

function contextEvent(options: Record<string, unknown> = {}): TraceEvent {
  return {
    type: 'context-options',
    browserName: 'chromium',
    options: {
      viewport: { width: 1280, height: 720 },
      extraHTTPHeaders: { 'X-Token': 'abc' },
      httpCredentials: { username: 'u', password: 'p' },
      storageState: { cookies: [{ name: 's', value: SESSION_COOKIE }] },
      ...options,
    },
  }
}

const actionEvent: TraceEvent = {
  type: 'before',
  callId: 'call@1',
  method: 'click',
  params: { selector: 'button' },
}
const screencastEvent: TraceEvent = {
  type: 'screencast-frame',
  sha1: 'page@1.jpeg',
  width: 1280,
  height: 720,
}
const snapshotEvent: TraceEvent = {
  type: 'frame-snapshot',
  snapshot: {
    html: ['HTML', {}, ['BODY', {}, 'Galáxia']],
    resourceOverrides: [{ url: 'x', sha1: 'style@1.css' }],
  },
}

describe('TraceSanitizer', () => {
  let directory: string
  const sanitizer = new TraceSanitizer({ password: PASSWORD, email: EXPLORER_EMAIL })

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'trace-sanitizer-test-'))
    await mkdir(join(directory, 'resources'))
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  async function writeTrace(events: Array<TraceEvent | string>, name = 'trace') {
    const lines = events.map((event) =>
      typeof event === 'string' ? event : JSON.stringify(event),
    )

    await writeFile(join(directory, `${name}.trace`), `${lines.join('\n')}\n`)
  }

  async function sanitize(secretValues: string[] = [SESSION_COOKIE]) {
    return sanitizer.sanitize({ traceDirectory: directory, secretValues })
  }

  async function expectSanitized() {
    const result = await sanitize()

    expect(result.status).toBe('sanitized')
    if (result.status !== 'sanitized') throw new Error('unreachable')

    return unzipSync(new Uint8Array(result.zip))
  }

  it('produces a zip with only the trace and the referenced resources', async () => {
    await writeTrace([contextEvent(), actionEvent, screencastEvent, snapshotEvent])
    await writeFile(join(directory, 'trace.network'), '{"type":"resource-snapshot"}\n')
    await writeFile(join(directory, 'resources', 'page@1.jpeg'), Buffer.from([1, 2, 3]))
    await writeFile(join(directory, 'resources', 'style@1.css'), 'body { color: red }')
    await writeFile(join(directory, 'resources', 'orphan@1.json'), '{"unused":true}')

    const files = await expectSanitized()

    expect(Object.keys(files).sort()).toEqual([
      'resources/page@1.jpeg',
      'resources/style@1.css',
      'trace.trace',
    ])
    expect(Object.keys(files).some((name) => name.endsWith('.network'))).toBe(false)
  })

  it('removes context authentication options, headers and cookies from the trace events', async () => {
    await writeTrace([
      contextEvent(),
      {
        type: 'event',
        method: 'response',
        params: { headers: [{ name: 'x-a', value: 'b' }], cookies: [{ name: 'c' }] },
      },
      actionEvent,
    ])

    const files = await expectSanitized()
    const text = strFromU8(files['trace.trace'])

    expect(text).not.toContain('extraHTTPHeaders')
    expect(text).not.toContain('httpCredentials')
    expect(text).not.toContain('storageState')
    expect(text).not.toContain('cookies')
    expect(text).not.toContain('headers')
    expect(text).not.toContain(SESSION_COOKIE)
    expect(text).toContain('"viewport"')
    expect(text).toContain('"method":"click"')
  })

  it('keeps one trace file per recorded context', async () => {
    await writeTrace([contextEvent(), actionEvent], 'trace')
    await writeTrace([contextEvent(), actionEvent], 'second')

    const files = await expectSanitized()

    expect(Object.keys(files).sort()).toEqual(['second.trace', 'trace.trace'])
  })

  it('rejects a trace that contains a secret value after stripping', async () => {
    await writeTrace([
      contextEvent(),
      { type: 'log', message: `token ${SESSION_COOKIE}` },
    ])

    expect(await sanitize()).toEqual({ status: 'rejected', reason: 'secret_detected' })
  })

  it('rejects a secret value written with JSON escaping', async () => {
    const secret = 'quote"and\\slash-secret-value-9999'
    await writeTrace([contextEvent(), { type: 'log', message: `value ${secret}` }])

    const result = await sanitize([secret])

    expect(result).toEqual({ status: 'rejected', reason: 'secret_detected' })
  })

  it('rejects a trace that contains the password', async () => {
    await writeTrace([contextEvent(), { type: 'log', message: `typed ${PASSWORD}` }])

    expect((await sanitize([])).status).toBe('rejected')
  })

  it('rejects a trace that contains the Explorer email', async () => {
    await writeTrace([contextEvent(), { type: 'log', message: `user ${EXPLORER_EMAIL}` }])

    expect((await sanitize([])).status).toBe('rejected')
  })

  it('rejects a trace that contains a JWT', async () => {
    await writeTrace([contextEvent(), { type: 'log', message: `Bearer ${JWT}` }])

    expect((await sanitize([])).status).toBe('rejected')
  })

  it.each(['Authorization: Bearer abc', 'cookie: a=b', 'Set-Cookie: sid=1; HttpOnly'])(
    'rejects a trace that contains the header line "%s"',
    async (line) => {
      await writeTrace([contextEvent(), { type: 'log', message: `GET /\n${line}` }])

      expect((await sanitize([])).status).toBe('rejected')
    },
  )

  it('rejects a secret that only appears inside a kept resource', async () => {
    await writeTrace([contextEvent(), snapshotEvent])
    await writeFile(
      join(directory, 'resources', 'style@1.css'),
      `/* ${SESSION_COOKIE} */`,
    )

    expect((await sanitize()).status).toBe('rejected')
  })

  it('does not scan image resources and ignores secrets in unreferenced resources', async () => {
    await writeTrace([contextEvent(), screencastEvent])
    await writeFile(
      join(directory, 'resources', 'page@1.jpeg'),
      Buffer.from(SESSION_COOKIE),
    )
    await writeFile(join(directory, 'resources', 'orphan@1.json'), SESSION_COOKIE)

    const files = await expectSanitized()

    expect(Object.keys(files).sort()).toEqual(['resources/page@1.jpeg', 'trace.trace'])
  })

  it('rejects a corrupted trace without throwing', async () => {
    await writeTrace([contextEvent(), '{"type":"before"', actionEvent])

    expect(await sanitize()).toEqual({ status: 'rejected', reason: 'trace_corrupted' })
  })

  it('rejects when the directory has no trace file', async () => {
    expect(await sanitize()).toEqual({ status: 'rejected', reason: 'trace_missing' })
  })

  it('rejects without throwing when the directory does not exist', async () => {
    const result = await sanitizer.sanitize({
      traceDirectory: join(directory, 'missing'),
      secretValues: [],
    })

    expect(result).toEqual({ status: 'rejected', reason: 'sanitization_failed' })
  })

  it('never echoes the secret value in the rejection reason', async () => {
    await writeTrace([contextEvent(), { type: 'log', message: SESSION_COOKIE }])

    const result = await sanitize()

    expect(JSON.stringify(result)).not.toContain(SESSION_COOKIE)
  })
})
