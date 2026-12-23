import { eq } from 'drizzle-orm'
import request from 'supertest'
import { StoryAttempt } from '@stardust/core/lesson/entities'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError } from '@stardust/core/global/errors'
import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import type {
  BlockAssemblyQuestionDto,
  StoryAttemptDto,
} from '@stardust/core/lesson/entities/dtos'
import {
  SelectionQuestionsFaker,
  TextBlocksFaker,
} from '@stardust/core/lesson/entities/fakers'
import {
  StoryAttemptNotFoundError,
  StoryAttemptPositionConflictError,
} from '@stardust/core/lesson/errors'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { starModel } from '@/database/drizzle/schema'
import { DrizzleStoryAttemptsRepository } from '@/database/drizzle/repositories/lesson'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { LessonFixture } from '@/tests/fixtures/LessonFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SpaceFixture, type CreatedStar } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[PUT] /lesson/attempts/star/:starId/block-drafts/:questionPosition', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const spaceFixture = new SpaceFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const lessonFixture = new LessonFixture()
  const createdStars: CreatedStar[] = []
  let star: CreatedStar

  const showText = (id: string, text: string) => ({
    id,
    type: 'show-text',
    fields: { text },
  })
  const assembly: BlockAssemblyDto = { stacks: [[showText('show', 'Oi')]] }
  const otherAssembly: BlockAssemblyDto = { stacks: [[showText('show', 'Olá')]] }

  const blockQuestion: BlockAssemblyQuestionDto = {
    type: 'block-assembly',
    stem: 'Mostre uma mensagem',
    picture: 'panda.jpg',
    activity: {
      allowedBlocks: [{ type: 'show-text' }],
      initialAssembly: { stacks: [] },
    },
    acceptedAssemblies: [assembly],
    feedback: { approved: 'Certo', incorrect: 'Errado' },
  }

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
    // Positions: 0 and 1 are texts, 2 is a block question and 3 a selection question.
    await supabaseFixture.database
      .update(starModel)
      .set({
        texts: TextBlocksFaker.fakeManyDto(2, { type: 'default' }),
        questions: [blockQuestion, SelectionQuestionsFaker.fakeDto()],
      })
      .where(eq(starModel.id, star.id))
    await profileFixture.openPlanet(authFixture.getAccountId(), star.planetId)
  })

  afterEach(async () => {
    await lessonFixture.removeStoryAttempts(createdStars.map((created) => created.id))
    await spaceFixture.cleanupCreatedStars(createdStars)
  })

  async function createAttempt(
    overrides: Partial<StoryAttemptDto> = {},
    auth = authFixture,
  ) {
    return await lessonFixture.createStoryAttempt({
      userId: auth.getAccountId(),
      starId: star.id,
      continuationPosition: 2,
      ...overrides,
    })
  }

  async function findAttempt(auth = authFixture) {
    return await lessonFixture.findStoryAttempt(auth.getAccountId(), star.id)
  }

  function sendRequest(
    position: number | string = 2,
    body: object = { assembly },
    auth = authFixture,
  ) {
    return request(honoFixture.server)
      .put(`/lesson/attempts/star/${star.id}/block-drafts/${position}`)
      .set(auth.getAuthorizationHeader())
      .send(body)
  }

  it('should return 401 when not authenticated', async () => {
    const attempt = await createAttempt()

    const response = await request(honoFixture.server)
      .put(`/lesson/attempts/star/${star.id}/block-drafts/2`)
      .send({ assembly })

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should save only the key of the question without changing the version', async () => {
    const attempt = await createAttempt({
      version: 3,
      blockDrafts: [{ questionPosition: 0, assembly: otherAssembly }],
    })

    await sendRequest(2, { assembly: otherAssembly })
    const response = await sendRequest()

    const savedAttempt = {
      ...attempt,
      blockDrafts: [
        { questionPosition: 0, assembly: otherAssembly },
        { questionPosition: 2, assembly },
      ],
    }
    expect(response.status).toBe(HTTP_STATUS_CODE.noContent)
    expect(await findAttempt()).toEqual(savedAttempt)

    const nextResponse = await request(honoFixture.server)
      .get(`/lesson/attempts/star/${star.id}`)
      .set(authFixture.getAuthorizationHeader())

    expect(nextResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(nextResponse.body).toEqual(savedAttempt)
  })

  it('should keep the draft of another account untouched', async () => {
    const attempt = await createAttempt({
      blockDrafts: [{ questionPosition: 2, assembly }],
    })
    const otherAuthFixture = new AuthFixture(supabaseFixture.supabase)
    await otherAuthFixture.createAccount()
    await profileFixture.createAccountUser(otherAuthFixture.getAccountId())
    const otherAttempt = await createAttempt({}, otherAuthFixture)

    const response = await sendRequest(2, { assembly: otherAssembly }, otherAuthFixture)

    expect(response.status).toBe(HTTP_STATUS_CODE.noContent)
    expect(await findAttempt()).toEqual(attempt)
    expect(await findAttempt(otherAuthFixture)).toEqual({
      ...otherAttempt,
      blockDrafts: [{ questionPosition: 2, assembly: otherAssembly }],
    })
  })

  it('should not disturb an approved answer written at the same time', async () => {
    const attempt = await createAttempt()

    const [draftResponse, answerResponse] = await Promise.all([
      sendRequest(),
      request(honoFixture.server)
        .post(`/lesson/attempts/star/${star.id}/approved-answers`)
        .set(authFixture.getAuthorizationHeader())
        .send({ questionPosition: 2, answer: { assembly } }),
    ])

    expect(answerResponse.status).toBe(HTTP_STATUS_CODE.ok)
    // The draft is refused only when it arrives after the approval.
    expect([HTTP_STATUS_CODE.noContent, HTTP_STATUS_CODE.conflict]).toContain(
      draftResponse.status,
    )
    expect(await findAttempt()).toEqual({
      ...attempt,
      continuationPosition: 3,
      approvedAnswers: [{ questionPosition: 2, answer: { assembly } }],
      blockDrafts:
        draftResponse.status === HTTP_STATUS_CODE.noContent
          ? [{ questionPosition: 2, assembly }]
          : [],
      version: 1,
    })
  })

  it('should refuse a draft when the question is approved after the attempt is read', async () => {
    const attempt = await createAttempt({ continuationPosition: 3 })
    const readAttempt = jest
      .spyOn(DrizzleStoryAttemptsRepository.prototype, 'findByUserAndStar')
      .mockResolvedValueOnce(StoryAttempt.create({ ...attempt, continuationPosition: 2 }))

    const response = await sendRequest()
    readAttempt.mockRestore()

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should keep the draft when a later write replaces the attempt', async () => {
    const attempt = await createAttempt()
    await sendRequest()

    const response = await request(honoFixture.server)
      .post(`/lesson/attempts/star/${star.id}/incorrect-answers`)
      .set(authFixture.getAuthorizationHeader())
      .send({ questionPosition: 2 })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(await findAttempt()).toEqual({
      ...attempt,
      livesCount: attempt.livesCount - 1,
      incorrectQuestionPositions: [2],
      blockDrafts: [{ questionPosition: 2, assembly }],
      version: 1,
    })
  })

  it.each([
    ['the position is not the current one', 2, { continuationPosition: 3 }],
    ['the question is not a block question', 3, { continuationPosition: 3 }],
    ['the position is a text block', 1, { continuationPosition: 1 }],
    [
      'the question is already approved',
      2,
      { approvedAnswers: [{ questionPosition: 2, answer: { assembly } }] },
    ],
  ])('should return 409 when %s', async (_, position, overrides) => {
    const attempt = await createAttempt(overrides)

    const response = await sendRequest(position)

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptPositionConflictError() }),
    )
    expect(await findAttempt()).toEqual(attempt)
  })

  it('should return 404 when the account has no attempt', async () => {
    const response = await sendRequest()

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new StoryAttemptNotFoundError() }),
    )
    expect(await lessonFixture.findStarStoryAttempts(star.id)).toEqual([])
  })

  it.each([
    ['the position is negative', -1, { assembly }],
    ['the position is not a number', 'two', { assembly }],
    ['the assembly is missing', 2, {}],
    [
      'the block type is unknown',
      2,
      { assembly: { stacks: [[{ id: 'a', type: 'unknown' }]] } },
    ],
    [
      'there are more than 200 blocks',
      2,
      {
        assembly: {
          stacks: [Array.from({ length: 201 }, (_, i) => showText(`show-${i}`, 'Oi'))],
        },
      },
    ],
    [
      'the assembly is larger than 64 KB',
      2,
      { assembly: { stacks: [[showText('show', 'a'.repeat(64 * 1024))]] } },
    ],
  ])('should return 400 when %s', async (_, position, body) => {
    const attempt = await createAttempt()

    const response = await sendRequest(position, body)

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(await findAttempt()).toEqual(attempt)
  })
})
