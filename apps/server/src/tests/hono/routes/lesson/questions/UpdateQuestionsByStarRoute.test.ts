import { asc, eq } from 'drizzle-orm'
import request from 'supertest'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError, NotGodAccountError } from '@stardust/core/global/errors'
import { Id } from '@stardust/core/global/structures'
import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'
import { starModel } from '@/database/drizzle/schema'
import { SpaceFixture, type CreatedStar } from '@/tests/fixtures/SpaceFixture'
import type {
  BlockAssemblyQuestionDto,
  BlockExecutionQuestionDto,
  OpenQuestionDto,
} from '@stardust/core/lesson/entities/dtos'
describe('[PUT] /lesson/questions/star/:starId', () => {
  const hono = new HonoFixture()
  const fixture = new SupabaseFixture()
  const auth = new AuthFixture(fixture.supabase)
  const space = new SpaceFixture(fixture.supabase)
  const database = fixture.database
  const stars: CreatedStar[] = []
  beforeAll(async () => {
    await hono.setup()
  })
  afterAll(async () => {
    await DrizzleClient.close()
  })
  beforeEach(async () => {
    ENV.godAccountIds = []
    await fixture.clearDatabase()
    stars.length = 0
    await auth.createAccount()
    stars.push(await space.createStar())
  })
  afterEach(async () => {
    await space.cleanupCreatedStars(stars)
  })
  const questions: OpenQuestionDto[] = [
    {
      id: Id.create().value,
      type: 'open',
      stem: 'Complete output command',
      picture: 'question.jpg',
      answers: ['escreva'],
      lines: [{ number: 1, texts: ['input-1', '(1)'], indentation: 0 }],
    },
  ]
  it('should reject anonymous requests', async () => {
    const response = await request(hono.server).put(
      `/lesson/questions/star/${stars[0].id}`,
    )
    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual({ ...new AuthError('Conta não autorizada') })
  })
  it('should reject ordinary writes unchanged and persist the God update', async () => {
    const before = await database.select().from(starModel).orderBy(asc(starModel.id))
    const denied = await request(hono.server)
      .put(`/lesson/questions/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ questions })
    expect(denied.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(denied.body).toEqual({ ...new NotGodAccountError() })
    expect(await database.select().from(starModel).orderBy(asc(starModel.id))).toEqual(
      before,
    )
    ENV.godAccountIds = [auth.getAccountId()]
    const response = await request(hono.server)
      .put(`/lesson/questions/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ questions })
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(questions)
    expect(await database.select().from(starModel).orderBy(asc(starModel.id))).toEqual(
      before.map((row) =>
        row.id === stars[0].id
          ? {
              ...row,
              questions: questions,
            }
          : row,
      ),
    )
  })

  const assembly = {
    stacks: [[{ id: 'show', type: 'show-text', fields: { text: 'Oi' } }]],
  }
  const activity = {
    allowedBlocks: [{ type: 'show-text', maxCount: 1 }],
    initialAssembly: { stacks: [] },
  }
  const blockQuestions: (BlockAssemblyQuestionDto | BlockExecutionQuestionDto)[] = [
    {
      id: Id.create().value,
      type: 'block-assembly',
      stem: 'Mostre uma mensagem',
      picture: 'question.jpg',
      activity,
      acceptedAssemblies: [assembly],
      feedback: { approved: 'Certo', incorrect: 'Errado' },
    },
    {
      id: Id.create().value,
      type: 'block-execution',
      stem: 'Mostre Oi',
      picture: 'question.jpg',
      activity,
      inputs: [],
      acceptedOutputs: [['Oi']],
      feedback: { approved: 'Certo', incorrect: 'Errado', programError: 'Erro' },
    },
  ]

  async function findQuestions() {
    const [star] = await database
      .select({ questions: starModel.questions })
      .from(starModel)
      .where(eq(starModel.id, stars[0].id))
    return star.questions
  }

  function updateQuestions(body: object[]) {
    return request(hono.server)
      .put(`/lesson/questions/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ questions: body })
  }

  it('should persist the block questions and read them back', async () => {
    ENV.godAccountIds = [auth.getAccountId()]

    const response = await updateQuestions(blockQuestions)
    const nextResponse = await request(hono.server)
      .get(`/lesson/questions/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(blockQuestions)
    expect(await findQuestions()).toEqual(blockQuestions)
    expect(nextResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(nextResponse.body).toEqual(blockQuestions)
  })

  const [assemblyQuestion, executionQuestion] = blockQuestions

  it.each([
    ['no accepted assembly', { ...assemblyQuestion, acceptedAssemblies: [] }],
    ['an empty feedback', { ...assemblyQuestion, feedback: { approved: '' } }],
    ['no accepted output', { ...executionQuestion, acceptedOutputs: [] }],
    [
      'a block outside the bank',
      {
        ...assemblyQuestion,
        activity: { ...activity, allowedBlocks: [{ type: 'number' }] },
      },
    ],
  ])('should reject a block question with %s and keep the content', async (_, dto) => {
    ENV.godAccountIds = [auth.getAccountId()]
    await updateQuestions(questions)

    const response = await updateQuestions([dto])

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(await findQuestions()).toEqual(questions)
  })
})
