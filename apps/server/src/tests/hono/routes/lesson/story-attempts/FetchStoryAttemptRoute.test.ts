import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError } from '@stardust/core/global/errors'
import { Id } from '@stardust/core/global/structures'
import type { StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'
import { StarLockedError, StarNotFoundError } from '@stardust/core/space/errors'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { LessonFixture } from '@/tests/fixtures/LessonFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SpaceFixture, type CreatedStar } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[GET] /lesson/attempts/star/:starId', () => {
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
    await profileFixture.openPlanet(authFixture.getAccountId(), star.planetId)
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

  function fetchAttempt(starId: string = star.id, auth = authFixture) {
    return request(honoFixture.server)
      .get(`/lesson/attempts/star/${starId}`)
      .set(auth.getAuthorizationHeader())
  }

  function newAttempt(userId: string) {
    return {
      id: expect.any(String),
      userId,
      starId: star.id,
      continuationPosition: 0,
      livesCount: 10,
      approvedAnswers: [],
      incorrectQuestionPositions: [],
      blockDrafts: [],
      version: 0,
    }
  }

  it('should return 401 when not authenticated', async () => {
    const response = await request(honoFixture.server).get(
      `/lesson/attempts/star/${star.id}`,
    )

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
    expect(await lessonFixture.findStarStoryAttempts(star.id)).toEqual([])
  })

  it('should return 400 when the star id is invalid', async () => {
    const response = await fetchAttempt('invalid-id')

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(await lessonFixture.findStarStoryAttempts(star.id)).toEqual([])
  })

  it('should return 404 when the star does not exist', async () => {
    const starId = Id.create().value

    const response = await fetchAttempt(starId)

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body).toEqual(expect.objectContaining({ ...new StarNotFoundError() }))
    expect(await lessonFixture.findStarStoryAttempts(starId)).toEqual([])
  })

  it('should return 403 when the star is locked in the account trail', async () => {
    const lockedStar = await spaceFixture.createStar()
    createdStars.push(lockedStar)

    const response = await fetchAttempt(lockedStar.id)

    expect(response.status).toBe(HTTP_STATUS_CODE.forbidden)
    expect(response.body).toEqual(expect.objectContaining({ ...new StarLockedError() }))
    expect(await lessonFixture.findStarStoryAttempts(lockedStar.id)).toEqual([])
  })

  it('should create the attempt once and return the same one afterwards', async () => {
    const firstResponse = await fetchAttempt()
    const secondResponse = await fetchAttempt()

    expect(firstResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(secondResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(firstResponse.body).toEqual(newAttempt(authFixture.getAccountId()))
    expect(secondResponse.body).toEqual(firstResponse.body)
    expect(await lessonFixture.findStarStoryAttempts(star.id)).toEqual([
      firstResponse.body,
    ])
  })

  it('should create a separate attempt for another account', async () => {
    const attempt = await createAttempt({ continuationPosition: 2, livesCount: 4 })
    const otherAuthFixture = new AuthFixture(supabaseFixture.supabase)
    await otherAuthFixture.createAccount()
    await profileFixture.createAccountUser(otherAuthFixture.getAccountId())
    await profileFixture.openPlanet(otherAuthFixture.getAccountId(), star.planetId)

    const response = await fetchAttempt(star.id, otherAuthFixture)

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(newAttempt(otherAuthFixture.getAccountId()))
    expect(response.body.id).not.toBe(attempt.id)
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return the drafts saved for the attempt', async () => {
    const assembly = {
      stacks: [[{ id: 'show', type: 'show-text', fields: { text: 'Oi' } }]],
    }
    const attempt = await createAttempt({ continuationPosition: 3 })
    await lessonFixture.saveBlockDraft(attempt, 3, assembly)

    const response = await fetchAttempt()

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual({
      ...attempt,
      blockDrafts: [{ questionPosition: 3, assembly }],
    })
  })

  it.each([
    ['the continuation passed the end of the content', { continuationPosition: 7 }],
    [
      'an approved position is no longer a question',
      {
        continuationPosition: 2,
        approvedAnswers: [{ questionPosition: 1, answer: 'escreva' }],
      },
    ],
  ])('should recreate the attempt when %s', async (_, overrides) => {
    const staleAttempt = await createAttempt({ ...overrides, livesCount: 3 })

    const response = await fetchAttempt()

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(newAttempt(authFixture.getAccountId()))
    expect(response.body.id).not.toBe(staleAttempt.id)
    expect(await lessonFixture.findStarStoryAttempts(star.id)).toEqual([response.body])
  })
})
