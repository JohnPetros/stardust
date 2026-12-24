import { asc, eq } from 'drizzle-orm'
import request from 'supertest'
import type { TextBlockDto } from '@stardust/core/global/entities/dtos'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import {
  AuthError,
  NotGodAccountError,
  ValidationError,
} from '@stardust/core/global/errors'
import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { starModel } from '@/database/drizzle/schema'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { SpaceFixture, type CreatedStar } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'
describe('[PUT] /lesson/text-blocks/star/:starId', () => {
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
  const blocks: TextBlockDto[] = [
    {
      type: 'default',
      content: 'First narration',
      title: 'First title',
      picture: 'first.jpg',
      isRunnable: false,
    },
    {
      type: 'quote',
      content: 'Second narration',
      title: 'Second title',
      isRunnable: false,
    },
    { type: 'code', content: 'escreva(1)', isRunnable: true },
  ]
  it('should reject anonymous requests', async () => {
    const response = await request(hono.server).put(
      `/lesson/text-blocks/star/${stars[0].id}`,
    )
    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual({ ...new AuthError('Conta não autorizada') })
  })

  it('should deny ordinary writes unchanged and persist the God block replacement', async () => {
    await database
      .update(starModel)
      .set({ texts: blocks })
      .where(eq(starModel.id, stars[0].id))
    const before = await database.select().from(starModel).orderBy(asc(starModel.id))
    const replacement: TextBlockDto[] = [
      { type: 'default', content: 'New narration', title: 'New title' },
      { type: 'code', content: 'escreva(2)', isRunnable: true },
    ]
    const denied = await request(hono.server)
      .put(`/lesson/text-blocks/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ textBlocks: replacement })
    expect(denied.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(denied.body).toEqual({ ...new NotGodAccountError() })
    expect(await database.select().from(starModel).orderBy(asc(starModel.id))).toEqual(
      before,
    )
    ENV.godAccountIds = [auth.getAccountId()]
    const response = await request(hono.server)
      .put(`/lesson/text-blocks/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ textBlocks: replacement })
    const expected = replacement.map((block) => ({
      ...block,
      isRunnable: block.isRunnable ?? false,
    }))
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(expected)
    expect(await database.select().from(starModel).orderBy(asc(starModel.id))).toEqual(
      before.map((row) => (row.id === stars[0].id ? { ...row, texts: expected } : row)),
    )
  })

  const lottieBlock: TextBlockDto = {
    type: 'lottie',
    content: 'A nave parada no hangar',
    lottie: {
      fileName: 'provisional-hangar.json',
      caption: 'Hangar da nave',
      highlightedBlocksCount: 2,
    },
  }

  it.each([
    ['with', lottieBlock],
    [
      'without',
      {
        ...lottieBlock,
        lottie: { fileName: 'provisional-hangar.json', highlightedBlocksCount: 0 },
      },
    ],
  ])('should persist a lottie block %s caption', async (_, block) => {
    ENV.godAccountIds = [auth.getAccountId()]

    const response = await request(hono.server)
      .put(`/lesson/text-blocks/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ textBlocks: [block] })

    const expected = [{ ...block, isRunnable: false }]
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual(expected)
    const [star] = await database
      .select({ texts: starModel.texts })
      .from(starModel)
      .where(eq(starModel.id, stars[0].id))
    expect(star.texts).toEqual(expected)
  })

  const { lottie, ...blockWithoutLottie } = lottieBlock

  it.each([
    [
      'lottie block without lottie data',
      blockWithoutLottie,
      'lottie',
      'lottie é obrigatório em blocos lottie',
    ],
    [
      'blank description',
      { ...lottieBlock, content: '   ' },
      'content',
      'Descrição do Lottie não pode ser vazia',
    ],
    [
      'lottie data on another block type',
      { ...lottieBlock, type: 'default' },
      'lottie',
      'lottie só pode ser usado em blocos lottie',
    ],
    [
      'invalid file name',
      { ...lottieBlock, lottie: { ...lottie, fileName: '../Hangar.json' } },
      'fileName',
      'Arquivo do Lottie deve ser um nome de arquivo .json válido',
    ],
    [
      'negative highlighted blocks count',
      { ...lottieBlock, lottie: { ...lottie, highlightedBlocksCount: -1 } },
      'highlightedBlocksCount',
      'Blocos acompanhados não pode ser negativo',
    ],
    [
      'decimal highlighted blocks count',
      { ...lottieBlock, lottie: { ...lottie, highlightedBlocksCount: 1.5 } },
      'highlightedBlocksCount',
      'Blocos acompanhados deve ser um número inteiro',
    ],
    [
      'blank caption',
      { ...lottieBlock, lottie: { ...lottie, caption: '   ' } },
      'caption',
      'Legenda do Lottie não pode ser vazia',
    ],
    [
      'picture on a lottie block',
      { ...lottieBlock, picture: 'first.jpg' },
      'picture',
      'picture só pode ser usada em blocos default, alert, quote e image',
    ],
    [
      'isRunnable on a lottie block',
      { ...lottieBlock, isRunnable: false },
      'isRunnable',
      'isRunnable só pode ser usado em blocos code',
    ],
  ])('should reject %s and keep the content', async (_, block, name, message) => {
    ENV.godAccountIds = [auth.getAccountId()]
    await database
      .update(starModel)
      .set({ texts: blocks })
      .where(eq(starModel.id, stars[0].id))
    const before = await database.select().from(starModel).orderBy(asc(starModel.id))

    const response = await request(hono.server)
      .put(`/lesson/text-blocks/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ textBlocks: [block] })

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(response.body).toEqual(
      expect.objectContaining({
        ...new ValidationError([{ name, messages: [message] }]),
      }),
    )
    expect(await database.select().from(starModel).orderBy(asc(starModel.id))).toEqual(
      before,
    )
  })

  const assembly = {
    stacks: [[{ id: 'show', type: 'show-text', fields: { text: 'Oi' } }]],
  }
  const blocksBlock: TextBlockDto = {
    type: 'blocks',
    content: 'Um programa que cumprimenta',
    blocks: { assembly, isRunnable: true, inputs: ['Ana'] },
  }

  it('should persist a blocks block', async () => {
    ENV.godAccountIds = [auth.getAccountId()]

    const response = await request(hono.server)
      .put(`/lesson/text-blocks/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ textBlocks: [blocksBlock] })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual([blocksBlock])
    const [star] = await database
      .select({ texts: starModel.texts })
      .from(starModel)
      .where(eq(starModel.id, stars[0].id))
    expect(star.texts).toEqual([blocksBlock])
  })

  const { blocks: blocksData, ...blockWithoutBlocks } = blocksBlock

  it.each([
    ['without blocks data', blockWithoutBlocks],
    ['with a blank description', { ...blocksBlock, content: '   ' }],
    ['with a picture', { ...blocksBlock, picture: 'first.jpg' }],
    ['with a top level isRunnable', { ...blocksBlock, isRunnable: false }],
    [
      'with an audio',
      {
        ...blocksBlock,
        audio: { fileName: 'audio.mp3', voice: 'panda', status: 'completed' },
      },
    ],
    [
      'with a lottie',
      { ...blocksBlock, lottie: { fileName: 'a.json', highlightedBlocksCount: 0 } },
    ],
    ['with blocks data on another type', { ...blocksBlock, type: 'default' }],
    [
      'with an invalid assembly',
      {
        ...blocksBlock,
        blocks: {
          isRunnable: false,
          assembly: { stacks: [[{ id: 'a', type: 'unknown' }]] },
        },
      },
    ],
    [
      'with loose blocks',
      {
        ...blocksBlock,
        blocks: {
          isRunnable: false,
          assembly: {
            stacks: [
              assembly.stacks[0],
              [{ id: 'other', type: 'show-text', fields: { text: 'Oi' } }],
            ],
          },
        },
      },
    ],
  ])('should reject a blocks block %s and keep the content', async (_, block) => {
    ENV.godAccountIds = [auth.getAccountId()]
    await database
      .update(starModel)
      .set({ texts: blocks })
      .where(eq(starModel.id, stars[0].id))
    const before = await database.select().from(starModel).orderBy(asc(starModel.id))

    const response = await request(hono.server)
      .put(`/lesson/text-blocks/star/${stars[0].id}`)
      .set(auth.getAuthorizationHeader())
      .send({ textBlocks: [block] })

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(await database.select().from(starModel).orderBy(asc(starModel.id))).toEqual(
      before,
    )
  })
})
