import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError } from '@stardust/core/global/errors'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import {
  StoryAttemptNotFinishedError,
  StoryAttemptNotFoundError,
} from '@stardust/core/lesson/errors'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { LessonFixture } from '@/tests/fixtures/LessonFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SpaceFixture, type CreatedStar } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[POST] /lesson/attempts/star/:starId/completion', () => {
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

  function sendRequest(auth = authFixture) {
    return request(honoFixture.server)
      .post(`/lesson/attempts/star/${star.id}/completion`)
      .set(auth.getAuthorizationHeader())
  }

  it('should return 401 when not authenticated', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await request(honoFixture.server).post(
      `/lesson/attempts/star/${star.id}/completion`,
    )

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return 400 when the star id is invalid', async () => {
    const response = await request(honoFixture.server)
      .post('/lesson/attempts/star/invalid-id/completion')
      .set(authFixture.getAuthorizationHeader())

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
  })

  it('should return 404 and keep the attempt of another account untouched', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })
    const otherAuthFixture = new AuthFixture(supabaseFixture.supabase)
    await otherAuthFixture.createAccount()

    const response = await sendRequest(otherAuthFixture)

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptNotFoundError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return the counts and remove the attempt', async () => {
    await createAttempt({
      continuationPosition: 5,
      livesCount: 8,
      approvedAnswers: [
        { questionPosition: 3, answer: 'escreva' },
        { questionPosition: 4, answer: 'leia' },
      ],
      incorrectQuestionPositions: [3],
      blockDrafts: [
        {
          questionPosition: 3,
          assembly: {
            stacks: [[{ id: 'show', type: 'show-text', fields: { text: 'Oi' } }]],
          },
        },
      ],
    })

    const response = await sendRequest()

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual({ questionsCount: 2, incorrectAnswersCount: 1 })
    expect(await findAttempt()).toBeNull()

    await profileFixture.openPlanet(authFixture.getAccountId(), star.planetId)
    const nextResponse = await request(honoFixture.server)
      .get(`/lesson/attempts/star/${star.id}`)
      .set(authFixture.getAuthorizationHeader())

    expect(nextResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(nextResponse.body.blockDrafts).toEqual([])
  })

  it('should return 409 before the last block is passed', async () => {
    const attempt = await createAttempt({ continuationPosition: 4 })

    const response = await sendRequest()

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptNotFinishedError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return 404 when the account has no attempt', async () => {
    const response = await sendRequest()

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptNotFoundError() }),
    )
  })
})
