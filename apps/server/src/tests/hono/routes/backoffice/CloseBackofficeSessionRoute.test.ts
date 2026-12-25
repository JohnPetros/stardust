import request from 'supertest'

import {
  BackofficeAccessDeniedError,
  BackofficeSessionInvalidError,
} from '@stardust/core/auth/errors'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { BackofficeFixture } from '@/tests/fixtures/BackofficeFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[DELETE] /backoffice/sessions/current', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const backofficeFixture = new BackofficeFixture()
  const godAccountIds = ENV.godAccountIds

  const closeSession = (header: object = {}) =>
    request(honoFixture.server)
      .delete('/backoffice/sessions/current')
      .set(header as Record<string, string>)

  beforeAll(async () => {
    await honoFixture.setup()
  })

  beforeEach(async () => {
    await supabaseFixture.clearDatabase()
    await authFixture.createAccount()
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

  it('should revoke only the current session and refuse it afterwards', async () => {
    const session = await backofficeFixture.openSession(authFixture.getAccountId())
    const otherSession = await backofficeFixture.openSession(authFixture.getAccountId())

    const response = await closeSession(session.header)

    const nextResponse = await closeSession(session.header)
    const otherRow = await backofficeFixture.findSessionByCode(otherSession.code)
    expect(response.status).toBe(HTTP_STATUS_CODE.noContent)
    expect(response.text).toBe('')
    expect(
      (await backofficeFixture.findSessionByCode(session.code))?.revokedAt,
    ).toBeInstanceOf(Date)
    expect(otherRow?.revokedAt).toBeNull()
    expect(nextResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
  })

  it('should return 401 without a session or with an unknown one', async () => {
    const missingResponse = await closeSession()
    const unknownResponse = await closeSession(
      backofficeFixture.getSessionHeader('unknown-code'),
    )
    const webResponse = await closeSession(authFixture.getAuthorizationHeader())

    for (const response of [missingResponse, unknownResponse, webResponse]) {
      expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
      expect(response.body.message).toBe(new BackofficeSessionInvalidError().message)
    }
  })

  it('should return 401 to an expired session and to a revoked one', async () => {
    const expired = await backofficeFixture.openSession(authFixture.getAccountId())
    const revoked = await backofficeFixture.openSession(authFixture.getAccountId())
    await backofficeFixture.changeSessionExpiration(expired.sessionId, new Date())
    await backofficeFixture.revokeSession(revoked.sessionId)

    const expiredResponse = await closeSession(expired.header)
    const revokedResponse = await closeSession(revoked.header)

    expect(expiredResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(revokedResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
  })

  it('should return 403 on the next request of an account removed from the list', async () => {
    const session = await backofficeFixture.openSession(authFixture.getAccountId())
    ENV.godAccountIds = []

    const response = await closeSession(session.header)

    expect(response.status).toBe(HTTP_STATUS_CODE.forbidden)
    expect(response.body.message).toBe(new BackofficeAccessDeniedError().message)
    expect(
      (await backofficeFixture.findSessionByCode(session.code))?.revokedAt,
    ).toBeNull()
  })
})
