import request from 'supertest'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import IORedis from 'ioredis'
import { createHash } from 'node:crypto'

import { HTTP_HEADERS, HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type {
  RateLimitDecision,
  RateLimitInput,
  RateLimiterProvider,
  TelemetryProvider,
} from '@stardust/core/global/interfaces'

import { ENV } from '@/constants'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { BackofficeFixture } from '@/tests/fixtures/BackofficeFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'
import { IORedisRateLimiterProvider } from '@/provision/rate-limiter'

class CountingRateLimiter implements RateLimiterProvider {
  readonly calls: RateLimitInput[] = []
  private readonly counts = new Map<string, number>()

  async consume(input: RateLimitInput): Promise<RateLimitDecision> {
    this.calls.push(input)
    const count = (this.counts.get(input.key) ?? 0) + 1
    this.counts.set(input.key, count)
    return {
      isAllowed: count <= input.limit,
      retryAfterInSeconds: 7,
    }
  }
}

class AccountDenyingRateLimiter implements RateLimiterProvider {
  readonly calls: RateLimitInput[] = []

  async consume(input: RateLimitInput): Promise<RateLimitDecision> {
    this.calls.push(input)
    return {
      isAllowed: !input.key.includes(':account:'),
      retryAfterInSeconds: 1,
    }
  }
}

class FailingRateLimiter implements RateLimiterProvider {
  calls = 0

  async consume(_input: RateLimitInput): Promise<RateLimitDecision> {
    this.calls += 1
    throw new Error('redis unavailable')
  }
}

const createTelemetry = (): TelemetryProvider => ({ trackError: jest.fn() })

describe('global rate limiter HTTP contract', () => {
  afterAll(async () => {
    await DrizzleClient.close()
  })
  it('enforces the general 100-request window through HonoApp', async () => {
    const provider = new CountingRateLimiter()
    const fixture = new HonoFixture(provider, createTelemetry())
    await fixture.setup()
    fixture.hono.get('/rate-limit-general', (context) => context.text('handler'))

    const responses = []
    for (let index = 0; index < 101; index += 1) {
      responses.push(
        await request(fixture.server)
          .get('/rate-limit-general')
          .set('X-Forwarded-For', '198.51.100.10'),
      )
    }

    expect(responses.slice(0, 100).every(({ status }) => status === 200)).toBe(true)
    expect(responses[100]?.status).toBe(HTTP_STATUS_CODE.tooManyRequests)
    expect(responses[100]?.headers[HTTP_HEADERS.retryAfter.toLowerCase()]).toBe('7')
    expect(responses[100]?.body).toEqual({
      title: 'Limite de requisições excedido',
      message: 'Muitas requisições. Tente novamente mais tarde.',
    })
    expect(provider.calls).toHaveLength(101)
  })

  it('applies the sensitive policy independently from the general policy', async () => {
    const provider = new CountingRateLimiter()
    const fixture = new HonoFixture(provider, createTelemetry())
    await fixture.setup()
    fixture.hono.post('/auth/rate-limit-test', (context) => context.text('handler'))

    const responses = []
    for (let index = 0; index < 61; index += 1) {
      responses.push(
        await request(fixture.server)
          .post('/auth/rate-limit-test')
          .set('X-Forwarded-For', '203.0.113.10'),
      )
    }

    expect(responses.slice(0, 60).every(({ status }) => status === 200)).toBe(true)
    expect(responses[60]?.status).toBe(HTTP_STATUS_CODE.tooManyRequests)
    expect(provider.calls.every(({ limit }) => limit === 60)).toBe(true)
  })

  it.each([
    ['/backoffice/sessions', 400],
    ['/backoffice/%73essions', 400],
    ['/backoffice/plans/0b8f5b4e-2f1a-4c58-9d5e-2f7f8a1c9e10/apply', 401],
  ])(
    'limits POST %s by the sensitive policy without spending the general one',
    async (path, refusalStatus) => {
      const provider = new CountingRateLimiter()
      const fixture = new HonoFixture(provider, createTelemetry())
      await fixture.setup()

      const responses = []
      for (let index = 0; index < 61; index += 1) {
        responses.push(
          await request(fixture.server)
            .post(path)
            .set('X-Forwarded-For', '203.0.113.30')
            .send({}),
        )
      }

      expect(responses.slice(0, 60).every(({ status }) => status === refusalStatus)).toBe(
        true,
      )
      expect(responses[60]?.status).toBe(HTTP_STATUS_CODE.tooManyRequests)
      expect(provider.calls).toHaveLength(61)
      expect(provider.calls.every(({ key }) => key.includes(':sensitive:ip:'))).toBe(true)
    },
  )

  it('keeps operational paths, supported Inngest methods and CORS preflight excluded', async () => {
    const provider = new CountingRateLimiter()
    const fixture = new HonoFixture(provider, createTelemetry())
    await fixture.setup()

    await request(fixture.server).get('/live')
    await request(fixture.server).get('/health')
    await request(fixture.server).get('/inngest')
    await request(fixture.server).put('/inngest').send({})
    await request(fixture.server).post('/inngest').send({})
    await request(fixture.server)
      .options('/auth/sign-in')
      .set('Origin', 'https://example.test')
      .set('Access-Control-Request-Method', 'POST')

    expect(provider.calls).toHaveLength(0)
  })

  it('uses the general policy for unsupported Inngest methods and normalizes proxy identity', async () => {
    const provider = new CountingRateLimiter()
    const fixture = new HonoFixture(provider, createTelemetry())
    await fixture.setup()

    await request(fixture.server)
      .patch('/inngest')
      .set('X-Forwarded-For', '198.51.100.10, 203.0.113.20')

    expect(provider.calls[0]).toEqual(
      expect.objectContaining({
        limit: 100,
        key: `rate-limit:general:ip:${createHash('sha256').update('203.0.113.20').digest('hex')}`,
      }),
    )
  })

  it('uses the same identity for IPv4 and IPv4-mapped IPv6 spellings', async () => {
    const provider = new CountingRateLimiter()
    const fixture = new HonoFixture(provider, createTelemetry())
    await fixture.setup()
    fixture.hono.get('/rate-limit-ipv4-mapped', (context) => context.text('handler'))

    for (const address of [
      '192.0.2.1',
      '::ffff:192.0.2.1',
      '::ffff:c000:201',
      '0:0:0:0:0:ffff:c000:0201',
    ]) {
      await request(fixture.server)
        .get('/rate-limit-ipv4-mapped')
        .set('X-Forwarded-For', address)
    }

    const keys = provider.calls.map(({ key }) => key)
    expect(new Set(keys).size).toBe(1)
    expect(keys[0]).toBe(
      `rate-limit:general:ip:${createHash('sha256').update('192.0.2.1').digest('hex')}`,
    )
  })

  it('ignores a forwarded address received from an untrusted connection', async () => {
    const provider = new CountingRateLimiter()
    const fixture = new HonoFixture(provider, createTelemetry(), undefined, [
      '192.0.2.0/24',
    ])
    await fixture.setup()
    fixture.hono.get('/rate-limit-untrusted-forwarded-for', (context) =>
      context.text('handler'),
    )

    await request(fixture.server)
      .get('/rate-limit-untrusted-forwarded-for')
      .set('X-Forwarded-For', '198.51.100.10')
    await request(fixture.server)
      .get('/rate-limit-untrusted-forwarded-for')
      .set('X-Forwarded-For', '198.51.100.11')

    expect(provider.calls[0]?.key).toBe(provider.calls[1]?.key)
  })

  it('fails open, reports one telemetry event per outage and probes recovery', async () => {
    const provider = new FailingRateLimiter()
    const telemetry = createTelemetry()
    let now = 0
    const fixture = new HonoFixture(provider, telemetry, () => now)
    await fixture.setup()
    fixture.hono.get('/rate-limit-breaker', (context) => context.text('handler'))

    expect((await request(fixture.server).get('/rate-limit-breaker')).status).toBe(200)
    expect((await request(fixture.server).get('/rate-limit-breaker')).status).toBe(200)
    expect(provider.calls).toBe(1)
    expect(telemetry.trackError).toHaveBeenCalledTimes(1)

    now = 30_000
    expect((await request(fixture.server).get('/rate-limit-breaker')).status).toBe(200)
    expect(provider.calls).toBe(2)
    expect(telemetry.trackError).toHaveBeenCalledTimes(1)
  })

  it('uses the real Redis adapter atomically with an isolated key', async () => {
    const key = `rate-limit:test:provider:${Date.now()}`
    const provider = new IORedisRateLimiterProvider(ENV.redisUrl)
    const cleanup = new IORedis(ENV.redisUrl)

    try {
      const decisions = await Promise.all(
        Array.from({ length: 4 }, () =>
          provider.consume({ key, limit: 3, windowInSeconds: 60 }),
        ),
      )

      expect(decisions.filter(({ isAllowed }) => isAllowed)).toHaveLength(3)
      expect(decisions.filter(({ isAllowed }) => !isAllowed)).toHaveLength(1)
      expect(decisions.every(({ retryAfterInSeconds }) => retryAfterInSeconds > 0)).toBe(
        true,
      )
      expect(await cleanup.ttl(key)).toBeGreaterThan(0)
    } finally {
      await cleanup.del(key)
      await cleanup.quit()
      await provider.shutdown()
    }
  })

  describe('account limiting on an authenticated route [GET /profile/achievements]', () => {
    const supabaseFixture = new SupabaseFixture()
    const authFixture = new AuthFixture(supabaseFixture.supabase)

    beforeEach(async () => {
      await supabaseFixture.clearDatabase()
      await authFixture.createAccount()
    })

    it('runs IP limiting before verified authentication and account limiting after it', async () => {
      const provider = new AccountDenyingRateLimiter()
      const fixture = new HonoFixture(provider, createTelemetry())
      await fixture.setup()

      const response = await request(fixture.server)
        .get('/profile/achievements')
        .set(authFixture.getAuthorizationHeader())
        .set('X-Forwarded-For', '198.51.100.30')

      expect(response.status).toBe(HTTP_STATUS_CODE.tooManyRequests)
      expect(provider.calls).toHaveLength(2)
      expect(provider.calls[0]?.key).toContain(':ip:')
      const accountDigest = createHash('sha256')
        .update(authFixture.getAccountId())
        .digest('hex')
      expect(provider.calls[1]?.key).toBe(`rate-limit:general:account:${accountDigest}`)
    })

    it('limits a Backoffice session by account, with the policy of the route', async () => {
      const backofficeFixture = new BackofficeFixture()
      const profileFixture = new ProfileFixture(supabaseFixture.supabase)
      const provider = new AccountDenyingRateLimiter()
      const fixture = new HonoFixture(provider, createTelemetry())
      await fixture.setup()
      const accountId = authFixture.getAccountId()
      await profileFixture.createAccountUser(accountId)
      const godAccountIds = ENV.godAccountIds
      ENV.godAccountIds = [accountId]
      const session = await backofficeFixture.openSession(accountId)

      const readResponse = await request(fixture.server)
        .get('/backoffice/galaxies')
        .set(session.header)
      const applyResponse = await request(fixture.server)
        .post('/backoffice/plans/0b8f5b4e-2f1a-4c58-9d5e-2f7f8a1c9e10/apply')
        .set(session.header)
        .send({})

      ENV.godAccountIds = godAccountIds
      await backofficeFixture.cleanup()
      const accountDigest = createHash('sha256').update(accountId).digest('hex')
      expect(readResponse.status).toBe(HTTP_STATUS_CODE.tooManyRequests)
      expect(applyResponse.status).toBe(HTTP_STATUS_CODE.tooManyRequests)
      expect(provider.calls.map(({ key }) => key)).toEqual(
        expect.arrayContaining([
          `rate-limit:general:account:${accountDigest}`,
          `rate-limit:sensitive:account:${accountDigest}`,
        ]),
      )
    })
  })
})
