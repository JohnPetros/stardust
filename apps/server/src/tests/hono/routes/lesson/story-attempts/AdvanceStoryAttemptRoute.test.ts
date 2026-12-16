import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError } from '@stardust/core/global/errors'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import {
  StoryAttemptNotFoundError,
  StoryAttemptPositionConflictError,
} from '@stardust/core/lesson/errors'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { LessonFixture } from '@/tests/fixtures/LessonFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SpaceFixture, type CreatedStar } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[PATCH] /lesson/attempts/star/:starId/continuation', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const spaceFixture = new SpaceFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const lessonFixture = new LessonFixture()
  const createdStars: CreatedStar[] = []
  let star: CreatedStar

  beforeAll(async () => {
    await honoFixture.setup()
  })

  afterAll(async () => {
    await DrizzleClient.close()
  })

  beforeEach(async () => {
    ENV.godAccountIds = []
    await supabaseFixture.clearDatabase()
    createdStars.length = 0
    await authFixture.createAccount()
    await profileFixture.createAccountUser(authFixture.getAccountId())
    star = await spaceFixture.createStar()
    createdStars.push(star)
    await lessonFixture.createStarContent(star.id)
  })

  afterEach(async () => {
    await lessonFixture.removeStoryAttempts(createdStars.map((created) => created.id))
    await spaceFixture.cleanupCreatedStars(createdStars)
  })

  async function createAttempt(overrides: Partial<StoryAttemptDto> = {}) {
    return await lessonFixture.createStoryAttempt({
      userId: authFixture.getAccountId(),
      starId: star.id,
      ...overrides,
    })
  }

  async function findAttempt() {
    return await lessonFixture.findStoryAttempt(authFixture.getAccountId(), star.id)
  }

  function sendRequest(body: object = { position: 3 }, auth = authFixture) {
    return request(honoFixture.server)
      .patch(`/lesson/attempts/star/${star.id}/continuation`)
      .set(auth.getAuthorizationHeader())
      .send(body)
  }

  it('should return 401 when not authenticated', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await request(honoFixture.server)
      .patch(`/lesson/attempts/star/${star.id}/continuation`)
      .send({ position: 3 })

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return 400 when the star id is invalid', async () => {
    const response = await request(honoFixture.server)
      .patch('/lesson/attempts/star/invalid-id/continuation')
      .set(authFixture.getAuthorizationHeader())
      .send({ position: 3 })

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
  })

  it('should return 404 and keep the attempt of another account untouched', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })
    const otherAuthFixture = new AuthFixture(supabaseFixture.supabase)
    await otherAuthFixture.createAccount()

    const response = await sendRequest(undefined, otherAuthFixture)

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptNotFoundError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should save the position when only text blocks are passed', async () => {
    const attempt = await createAttempt()

    const response = await sendRequest({ position: 3 })

    const savedAttempt = { ...attempt, continuationPosition: 3, version: 1 }
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(savedAttempt)
    expect(await findAttempt()).toEqual(savedAttempt)
  })

  it('should not change the attempt when the position is already passed', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await sendRequest({ position: 2 })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(attempt)
    expect(await findAttempt()).toEqual(attempt)
  })

  it.each([
    ['passes a question that was not approved', 4],
    ['is greater than the blocks count', 6],
  ])('should return 409 when the position %s', async (_, position) => {
    const attempt = await createAttempt()

    const response = await sendRequest({ position })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptPositionConflictError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it.each([{ position: 0 }, { position: 1.5 }, {}])(
    'should return 400 when the body is %o',
    async (body) => {
      const attempt = await createAttempt()

      const response = await sendRequest(body)

      expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
      expect(await findAttempt()).toEqual(attempt)
    },
  )
})
