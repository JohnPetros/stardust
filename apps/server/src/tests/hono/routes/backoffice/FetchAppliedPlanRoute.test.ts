import { randomUUID } from 'node:crypto'
import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { BackofficeFixture } from '@/tests/fixtures/BackofficeFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { type CreatedStar, SpaceFixture } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[GET] /backoffice/plans/:planId', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const spaceFixture = new SpaceFixture(supabaseFixture.supabase)
  const backofficeFixture = new BackofficeFixture()
  const godAccountIds = ENV.godAccountIds
  const environment = ENV.environment
  const createdStars: CreatedStar[] = []
  let header: Record<string, string>

  const fetchPlan = (planId: string) =>
    request(honoFixture.server).get(`/backoffice/plans/${planId}`).set(header)

  beforeAll(async () => {
    await honoFixture.setup()
  })

  beforeEach(async () => {
    await supabaseFixture.clearDatabase()
    await authFixture.createAccount()
    await profileFixture.createAccountUser(authFixture.getAccountId())
    ENV.godAccountIds = [authFixture.getAccountId()]
    ENV.environment = 'staging'
    header = (await backofficeFixture.openSession(authFixture.getAccountId())).header
  })

  afterEach(async () => {
    await spaceFixture.cleanupCreatedStars(createdStars)
    createdStars.length = 0
    await backofficeFixture.cleanup()
    ENV.godAccountIds = godAccountIds
    ENV.environment = environment
  })

  afterAll(async () => {
    await DrizzleClient.close()
  })

  it('should return 401 without a session and 403 to a non administrator', async () => {
    const anonymousResponse = await request(honoFixture.server).get(
      `/backoffice/plans/${randomUUID()}`,
    )
    ENV.godAccountIds = []
    const forbiddenResponse = await fetchPlan(randomUUID())

    expect(anonymousResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(forbiddenResponse.status).toBe(HTTP_STATUS_CODE.forbidden)
  })

  it('should return 400 when the plan ID is invalid', async () => {
    const response = await fetchPlan('invalid-id')

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
  })

  it('should tell that an unknown plan was not applied', async () => {
    const response = await fetchPlan(randomUUID())

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual({ isApplied: false, appliedAt: null })
  })

  it('should tell when a plan was applied', async () => {
    const star = await spaceFixture.createStar()
    createdStars.push(star)
    const planId = backofficeFixture.createPlanId()
    const preview = await request(honoFixture.server)
      .post('/backoffice/star-renames/preview')
      .set(header)
      .send({ starId: star.id, name: `Renamed ${randomUUID().slice(0, 8)}` })
    const application = await request(honoFixture.server)
      .post(`/backoffice/plans/${planId}/apply`)
      .set(header)
      .send({ operation: preview.body.operation })

    const response = await fetchPlan(planId)

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual({
      isApplied: true,
      appliedAt: application.body.appliedAt,
    })
  })
})
