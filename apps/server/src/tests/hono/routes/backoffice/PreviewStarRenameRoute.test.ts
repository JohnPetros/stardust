import { randomUUID } from 'node:crypto'
import request from 'supertest'

import { AppliedPlanNotFoundError } from '@stardust/core/backoffice/errors'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { ValidationError } from '@stardust/core/global/errors'
import {
  StarLinkInUseError,
  StarNameUnchangedError,
  StarNotFoundError,
} from '@stardust/core/space/errors'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { BackofficeFixture } from '@/tests/fixtures/BackofficeFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { type CreatedStar, SpaceFixture } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[POST] /backoffice/star-renames/preview', () => {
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

  const preview = (body: object) =>
    request(honoFixture.server)
      .post('/backoffice/star-renames/preview')
      .set(header)
      .send(body)

  async function createStar() {
    const star = await spaceFixture.createStar()
    createdStars.push(star)
    return star
  }

  async function applyRename(starId: string, name: string) {
    const planId = backofficeFixture.createPlanId()
    const { body } = await preview({ starId, name })
    const response = await request(honoFixture.server)
      .post(`/backoffice/plans/${planId}/apply`)
      .set(header)
      .send({ operation: body.operation })
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    return planId
  }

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
    const anonymousResponse = await request(honoFixture.server)
      .post('/backoffice/star-renames/preview')
      .send({ starId: randomUUID(), name: 'Any name' })
    ENV.godAccountIds = []
    const forbiddenResponse = await preview({ starId: randomUUID(), name: 'Any name' })

    expect(anonymousResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(forbiddenResponse.status).toBe(HTTP_STATUS_CODE.forbidden)
  })

  it('should return the current and the next label without changing anything', async () => {
    const star = await createStar()
    const suffix = randomUUID().slice(0, 8)

    const response = await preview({ starId: star.id, name: `  Lógica ${suffix}  ` })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual({
      operation: {
        type: 'star-rename',
        starId: star.id,
        current: { name: star.name, slug: star.slug },
        next: { name: `Lógica ${suffix}`, slug: `logica-${suffix}` },
      },
      isPasswordRequired: false,
    })
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual({
      name: star.name,
      slug: star.slug,
    })
  })

  it('should tell that the password is required under production rules', async () => {
    const star = await createStar()
    ENV.environment = 'production'

    const response = await preview({ starId: star.id, name: 'Production name' })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body.isPasswordRequired).toBe(true)
  })

  it('should return 400 when the name is too short, too long or has no letters', async () => {
    const star = await createStar()

    const shortResponse = await preview({ starId: star.id, name: ' ab ' })
    const longResponse = await preview({ starId: star.id, name: 'a'.repeat(101) })
    const symbolsResponse = await preview({ starId: star.id, name: '!!!' })

    expect(shortResponse.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(shortResponse.body).toEqual(
      expect.objectContaining({
        ...new ValidationError([
          { name: 'name', messages: ['Nome deve conter pelo menos 3 caracteres'] },
        ]),
      }),
    )
    expect(longResponse.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(symbolsResponse.status).toBe(HTTP_STATUS_CODE.badRequest)
  })

  it('should return 400 when the body does not have exactly one destination', async () => {
    const starId = randomUUID()

    const responses = [
      await preview({ starId }),
      await preview({ starId, name: 'Any name', restoredPlanId: randomUUID() }),
      await preview({ starId: 'invalid-id', name: 'Any name' }),
    ]

    expect(responses.map(({ status }) => status)).toEqual([
      HTTP_STATUS_CODE.badRequest,
      HTTP_STATUS_CODE.badRequest,
      HTTP_STATUS_CODE.badRequest,
    ])
  })

  it('should return 409 to the same name and to a link in use', async () => {
    const star = await createStar()
    const otherStar = await createStar()
    const suffix = randomUUID().slice(0, 8)
    await backofficeFixture.changeStarLabel(otherStar.id, { slug: `taken-${suffix}` })

    const sameNameResponse = await preview({ starId: star.id, name: star.name })
    const takenLinkResponse = await preview({ starId: star.id, name: `Taken ${suffix}` })

    expect(sameNameResponse.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(sameNameResponse.body.message).toBe(new StarNameUnchangedError().message)
    expect(takenLinkResponse.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(takenLinkResponse.body.message).toBe(new StarLinkInUseError().message)
  })

  it('should return 404 when the star does not exist', async () => {
    const response = await preview({ starId: randomUUID(), name: 'Any name' })

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body.message).toBe(new StarNotFoundError().message)
  })

  it('should prepare the exact previous label of an applied plan', async () => {
    const star = await createStar()
    const previous = { name: star.name, slug: `${star.slug}-trilha-anterior` }
    await backofficeFixture.changeStarLabel(star.id, previous)
    const planId = await applyRename(star.id, `Renamed ${randomUUID().slice(0, 8)}`)
    const current = await backofficeFixture.findStarLabel(star.id)

    const response = await preview({ starId: star.id, restoredPlanId: planId })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body.operation).toEqual({
      type: 'star-rename',
      starId: star.id,
      current,
      next: previous,
      restoredPlanId: planId,
    })
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual(current)
  })

  it('should refuse a restore of an unknown plan, of another star or already done', async () => {
    const star = await createStar()
    const otherStar = await createStar()
    const planId = await applyRename(star.id, `Renamed ${randomUUID().slice(0, 8)}`)
    await backofficeFixture.changeStarLabel(star.id, {
      name: star.name,
      slug: star.slug,
    })

    const unknownResponse = await preview({
      starId: star.id,
      restoredPlanId: randomUUID(),
    })
    const otherStarResponse = await preview({
      starId: otherStar.id,
      restoredPlanId: planId,
    })
    const doneResponse = await preview({ starId: star.id, restoredPlanId: planId })

    expect(unknownResponse.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(unknownResponse.body.message).toBe(new AppliedPlanNotFoundError().message)
    expect(otherStarResponse.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(doneResponse.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(doneResponse.body.message).toBe(new StarNameUnchangedError().message)
  })
})
