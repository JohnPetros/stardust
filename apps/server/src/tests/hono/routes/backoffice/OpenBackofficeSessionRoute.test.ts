import { inspect } from 'node:util'
import request from 'supertest'

import {
  BackofficeAccessDeniedError,
  InvalidCredentialsError,
} from '@stardust/core/auth/errors'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { ValidationError } from '@stardust/core/global/errors'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { BackofficeFixture } from '@/tests/fixtures/BackofficeFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

const PASSWORD = 'backoffice-secret-password'
const SEVEN_DAYS_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000

describe('[POST] /backoffice/sessions', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const backofficeFixture = new BackofficeFixture()
  const godAccountIds = ENV.godAccountIds

  const openSession = (body: object) =>
    request(honoFixture.server).post('/backoffice/sessions').send(body)

  const getCredentials = () => ({
    email: authFixture.getAccount().email,
    password: PASSWORD,
  })

  beforeAll(async () => {
    await honoFixture.setup()
  })

  beforeEach(async () => {
    await supabaseFixture.clearDatabase()
    await authFixture.createAccount({ password: PASSWORD })
    await profileFixture.createAccountUser(authFixture.getAccountId())
    ENV.godAccountIds = [authFixture.getAccountId()]
  })

  afterEach(async () => {
    await backofficeFixture.cleanup()
    ENV.godAccountIds = godAccountIds
  })

  afterAll(async () => {
    await DrizzleClient.close()
  })

  it('should return the code once and keep only its hash for 7 days', async () => {
    const accountId = authFixture.getAccountId()

    const response = await openSession(getCredentials())

    const sessions = await backofficeFixture.findSessions(accountId)
    expect(response.status).toBe(HTTP_STATUS_CODE.created)
    expect(response.body).toEqual({
      code: expect.stringMatching(/^[0-9a-f]{64}$/),
      accountId,
      expiresAt: sessions[0]?.expiresAt.toISOString(),
    })
    expect(response.headers['set-cookie']).toBeUndefined()
    expect(sessions).toHaveLength(1)
    expect(sessions[0]).toEqual(
      expect.objectContaining({
        codeHash: backofficeFixture.hashCode(response.body.code),
        userId: accountId,
        revokedAt: null,
      }),
    )
    expect(JSON.stringify(sessions)).not.toContain(response.body.code)
    expect(
      (sessions[0]?.expiresAt.getTime() ?? 0) - (sessions[0]?.createdAt.getTime() ?? 0),
    ).toBe(SEVEN_DAYS_IN_MILLISECONDS)
  })

  it('should return 401 and open no session when the password is wrong', async () => {
    const response = await openSession({
      ...getCredentials(),
      password: 'wrong-password',
    })

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body.message).toBe(new InvalidCredentialsError().message)
    expect(await backofficeFixture.findSessions(authFixture.getAccountId())).toHaveLength(
      0,
    )
  })

  it('should return 403 to a right password of an account outside the list', async () => {
    ENV.godAccountIds = []

    const response = await openSession(getCredentials())
    const wrongPasswordResponse = await openSession({
      ...getCredentials(),
      password: 'wrong-password',
    })

    expect(response.status).toBe(HTTP_STATUS_CODE.forbidden)
    expect(response.body.message).toBe(new BackofficeAccessDeniedError().message)
    expect(wrongPasswordResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(await backofficeFixture.findSessions(authFixture.getAccountId())).toHaveLength(
      0,
    )
  })

  it('should return 400 when the body is invalid', async () => {
    const response = await openSession({ email: 'not-an-email', password: 'short' })

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(response.body).toEqual(
      expect.objectContaining({
        ...new ValidationError([
          { name: 'email', messages: ['Informe um e-mail válido'] },
          {
            name: 'password',
            messages: ['Sua senha deve conter pelo menos 6 caracteres'],
          },
        ]),
      }),
    )
  })

  it('should keep the Web session and open no lasting Supabase access', async () => {
    const accountId = authFixture.getAccountId()
    const accesses = await backofficeFixture.countSupabaseAccesses(accountId)

    const response = await openSession(getCredentials())

    const webResponse = await request(honoFixture.server)
      .get('/profile/achievements')
      .set(authFixture.getAuthorizationHeader())
    const refreshResponse = await supabaseFixture.supabase.auth.refreshSession({
      refresh_token: authFixture.getSession().refreshToken,
    })
    expect(response.status).toBe(HTTP_STATUS_CODE.created)
    expect(webResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(refreshResponse.error).toBeNull()
    expect(await backofficeFixture.countSupabaseAccesses(accountId)).toBe(accesses)
  })

  it('should write neither the password nor the code on the console', async () => {
    const methods = ['log', 'info', 'warn', 'error', 'debug'] as const
    const spies = methods.map((method) =>
      jest.spyOn(console, method).mockImplementation(() => undefined),
    )

    const response = await openSession(getCredentials())
    const wrongResponse = await openSession({
      ...getCredentials(),
      password: `${PASSWORD}-wrong`,
    })
    const invalidResponse = await openSession({
      email: 'not-an-email',
      password: PASSWORD,
    })

    const output = inspect(
      spies.map((spy) => spy.mock.calls),
      { depth: null, breakLength: Number.POSITIVE_INFINITY },
    )
    for (const spy of spies) spy.mockRestore()

    expect([response.status, wrongResponse.status, invalidResponse.status]).toEqual([
      HTTP_STATUS_CODE.created,
      HTTP_STATUS_CODE.unauthorized,
      HTTP_STATUS_CODE.badRequest,
    ])
    expect(output).toContain('Validation error')
    expect(output).not.toContain(PASSWORD)
    expect(output).not.toContain(response.body.code)
  })
})
