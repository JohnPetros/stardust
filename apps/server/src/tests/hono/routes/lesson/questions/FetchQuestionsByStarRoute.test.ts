import { asc, eq } from 'drizzle-orm'
import request from 'supertest'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError } from '@stardust/core/global/errors'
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
describe('[GET] /lesson/questions/star/:starId', () => {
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
    const response = await request(hono.server).get(
      `/lesson/questions/star/${stars[0].id}`,
    )
    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual({ ...new AuthError('Conta não autorizada') })
  })
  it('should return persisted questions for an ordinary authenticated actor without mutation', async () => {
    await database
      .update(starModel)
      .set({ questions: questions })
      .where(eq(starModel.id, stars[0].id))
    const before = await database.select().from(starModel).orderBy(asc(starModel.id))
    const response = await request(hono.server)
      .get(`/lesson/questions/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(questions)
    expect(await database.select().from(starModel).orderBy(asc(starModel.id))).toEqual(
      before,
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

  it('should read both block question types', async () => {
    await database
      .update(starModel)
      .set({ questions: blockQuestions })
      .where(eq(starModel.id, stars[0].id))

    const response = await request(hono.server)
      .get(`/lesson/questions/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(blockQuestions)
  })
})
