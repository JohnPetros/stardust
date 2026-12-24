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

describe('[POST] /lesson/attempts/star/:starId/approved-answers', () => {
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

  function sendRequest(
    body: object = { questionPosition: 3, answer: 'escreva' },
    auth = authFixture,
  ) {
    return request(honoFixture.server)
      .post(`/lesson/attempts/star/${star.id}/approved-answers`)
      .set(auth.getAuthorizationHeader())
      .send(body)
  }

  it('should return 401 when not authenticated', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await request(honoFixture.server)
      .post(`/lesson/attempts/star/${star.id}/approved-answers`)
      .send({ questionPosition: 3, answer: 'escreva' })

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return 400 when the star id is invalid', async () => {
    const response = await request(honoFixture.server)
      .post('/lesson/attempts/star/invalid-id/approved-answers')
      .set(authFixture.getAuthorizationHeader())
      .send({ questionPosition: 3, answer: 'escreva' })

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

  it.each([
    ['a text', 'escreva'],
    ['a list of texts', ['escreva', 'leia']],
    ['a list of original positions', [2, 0, 1]],
  ])('should save %s and move the continuation', async (_, answer) => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await sendRequest({ questionPosition: 3, answer })

    const savedAttempt = {
      ...attempt,
      continuationPosition: 4,
      approvedAnswers: [{ questionPosition: 3, answer }],
      version: 1,
    }
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(savedAttempt)
    expect(await findAttempt()).toEqual(savedAttempt)
  })

  it('should not change the attempt when the approval is repeated', async () => {
    await createAttempt({ continuationPosition: 3 })
    const firstResponse = await sendRequest()

    const response = await sendRequest()

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(firstResponse.body)
    expect(await findAttempt()).toEqual(firstResponse.body)
  })

  it('should return 409 when the question is not the current block', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await sendRequest({ questionPosition: 4, answer: 'escreva' })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptPositionConflictError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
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

  it.each([
    ['the answer is an object', { questionPosition: 3, answer: { value: 'escreva' } }],
    ['a text is too long', { questionPosition: 3, answer: 'a'.repeat(501) }],
    ['a text item is too long', { questionPosition: 3, answer: ['a'.repeat(501)] }],
    [
      'the list has too many items',
      { questionPosition: 3, answer: Array.from({ length: 51 }, () => 'a') },
    ],
    ['a position is negative', { questionPosition: 3, answer: [-1] }],
    ['the question position is missing', { answer: 'escreva' }],
    ['the answer is missing', { questionPosition: 3 }],
  ])('should return 400 when %s', async (_, body) => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await sendRequest(body)

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(await findAttempt()).toEqual(attempt)
  })

  const showText = (id: string, text = 'Oi') => ({
    id,
    type: 'show-text',
    fields: { text },
  })

  it('should keep only the assembly of a block answer', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })
    const assembly = { stacks: [[showText('show')]] }

    const response = await sendRequest({
      questionPosition: 3,
      answer: { assembly, outputs: ['Oi'], hasProgramError: false },
    })

    const savedAttempt = {
      ...attempt,
      continuationPosition: 4,
      approvedAnswers: [{ questionPosition: 3, answer: { assembly } }],
      version: 1,
    }
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(savedAttempt)
    expect(await findAttempt()).toEqual(savedAttempt)
  })

  it.each([
    [
      'more than 200 blocks',
      { stacks: [Array.from({ length: 201 }, (_, i) => showText(`show-${i}`))] },
    ],
    ['more than 64 KB', { stacks: [[showText('show', 'a'.repeat(64 * 1024))]] }],
  ])('should return 400 when the assembly has %s', async (_, assembly) => {
    const attempt = await createAttempt({ continuationPosition: 3 })

    const response = await sendRequest({ questionPosition: 3, answer: { assembly } })

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(await findAttempt()).toEqual(attempt)
  })
})
