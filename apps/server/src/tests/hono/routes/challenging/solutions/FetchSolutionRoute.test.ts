import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError, NotFoundError } from '@stardust/core/global/errors'

import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { ForumFixture } from '@/tests/fixtures/ForumFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[GET] /challenging/solutions/:solutionSlug', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const forumFixture = new ForumFixture(supabaseFixture.supabase)

  beforeAll(async () => {
    await honoFixture.setup()
  })

  beforeEach(async () => {
    await supabaseFixture.clearDatabase()
    await authFixture.createAccount()
    await profileFixture.createAccountUser(authFixture.getAccountId())
  })

  it('should return 401 when not authenticated', async () => {
    const response = await request(honoFixture.server).get(
      '/challenging/solutions/dois-ponteiros',
    )

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
  })

  it('should return 404 when the solution does not exist', async () => {
    const response = await request(honoFixture.server)
      .get('/challenging/solutions/solucao-inexistente')
      .set(authFixture.getAuthorizationHeader())

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new NotFoundError('Solução não encontrada') }),
    )
  })

  it('should return the persisted solution with its author', async () => {
    const solution = await forumFixture.createSolution(authFixture.getAccountId(), {
      title: 'Dois ponteiros',
      slug: 'dois-ponteiros',
      content: 'Percorra o vetor pelas duas extremidades.',
      viewsCount: 7,
    })

    const response = await request(honoFixture.server)
      .get('/challenging/solutions/dois-ponteiros')
      .set(authFixture.getAuthorizationHeader())

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual({
      id: solution.id,
      title: 'Dois ponteiros',
      slug: 'dois-ponteiros',
      content: 'Percorra o vetor pelas duas extremidades.',
      challengeId: solution.challengeId,
      viewsCount: 7,
      upvotesCount: 0,
      commentsCount: 0,
      postedAt: expect.any(String),
      author: {
        id: authFixture.getAccountId(),
        entity: {
          id: authFixture.getAccountId(),
          name: expect.stringMatching(/^Test User /),
          slug: expect.stringMatching(/^user-/),
          avatar: {
            name: expect.stringMatching(/^Avatar /),
            image: expect.stringContaining('/test/avatar-'),
          },
        },
      },
    })
  })
})
