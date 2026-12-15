import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError } from '@stardust/core/global/errors'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import {
  StoryAttemptEnergyDepletedError,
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

describe('[POST] /lesson/attempts/star/:starId/incorrect-answers', () => {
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

  function sendRequest(body: object = { questionPosition: 3 }, auth = authFixture) {
    return request(honoFixture.server)
      .post(`/lesson/attempts/star/${star.id}/incorrect-answers`)
      .set(auth.getAuthorizationHeader())
      .send(body)
  }

  it('should return 401 when not authenticated', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await request(honoFixture.server)
      .post(`/lesson/attempts/star/${star.id}/incorrect-answers`)
      .send({ questionPosition: 3 })

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return 400 when the star id is invalid', async () => {
    const response = await request(honoFixture.server)
      .post('/lesson/attempts/star/invalid-id/incorrect-answers')
      .set(authFixture.getAuthorizationHeader())
      .send({ questionPosition: 3 })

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

  it('should take one energy point for each incorrect answer and mark the question once', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const firstResponse = await sendRequest()
    const secondResponse = await sendRequest()

    expect(firstResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(firstResponse.body).toEqual({
      ...attempt,
      livesCount: 9,
      incorrectQuestionPositions: [3],
      version: 1,
    })
    expect(secondResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(secondResponse.body).toEqual({
      ...attempt,
      livesCount: 8,
      incorrectQuestionPositions: [3],
      version: 2,
    })
    expect(await findAttempt()).toEqual(secondResponse.body)
  })

  it('should return 409 when the energy is depleted', async () => {
    const attempt = await createAttempt({ continuationPosition: 3, livesCount: 0 })

    const response = await sendRequest()

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptEnergyDepletedError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return 409 when the question is not the current block', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await sendRequest({ questionPosition: 4 })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptPositionConflictError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it.each([{ questionPosition: -1 }, {}])(
    'should return 400 when the body is %o',
    async (body) => {
      const attempt = await createAttempt({ continuationPosition: 3 })

      const response = await sendRequest(body)

      expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
      expect(await findAttempt()).toEqual(attempt)
    },
  )

  it('should never restore or overdraw energy under parallel incorrect answers', async () => {
    const attempt = await createAttempt({ continuationPosition: 3, livesCount: 1 })

    const responses = await Promise.all([sendRequest(), sendRequest()])

    expect(responses.map((response) => response.status).sort()).toEqual([
      HTTP_STATUS_CODE.ok,
      HTTP_STATUS_CODE.conflict,
    ])
    const acceptedResponse = responses.find(
      (response) => response.status === HTTP_STATUS_CODE.ok,
    )
    const savedAttempt = {
      ...attempt,
      livesCount: 0,
      incorrectQuestionPositions: [3],
      version: 1,
    }
    expect(acceptedResponse?.body).toEqual(savedAttempt)
    expect(await findAttempt()).toEqual(savedAttempt)
  })
})
