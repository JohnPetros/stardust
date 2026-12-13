import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import { AuthError } from '@stardust/core/global/errors'
import {
  ChallengeNotFoundError,
  SolutionTitleAlreadyInUseError,
} from '@stardust/core/challenging/errors'
import { Id } from '@stardust/core/global/structures'

import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { ForumFixture } from '@/tests/fixtures/ForumFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[POST] /challenging/solutions', () => {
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
    const response = await request(honoFixture.server)
      .post('/challenging/solutions')
      .send({})

    expect(response.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new AuthError('Conta não autorizada') }),
    )
  })

  it('should return 400 when the challenge id is invalid', async () => {
    const response = await request(honoFixture.server)
      .post('/challenging/solutions')
      .set(authFixture.getAuthorizationHeader())
      .send({
        solutionTitle: 'Dois ponteiros',
        solutionContent: 'Percorra o vetor pelas duas extremidades.',
        challengeId: 'invalid-id',
      })

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(response.body.error.issues).toEqual([
      expect.objectContaining({ path: ['challengeId'], message: 'Invalid uuid' }),
    ])
  })

  it('should return 404 when the challenge does not exist', async () => {
    const response = await request(honoFixture.server)
      .post('/challenging/solutions')
      .set(authFixture.getAuthorizationHeader())
      .send({
        solutionTitle: 'Dois ponteiros',
        solutionContent: 'Percorra o vetor pelas duas extremidades.',
        challengeId: Id.create().value,
      })

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new ChallengeNotFoundError() }),
    )
  })

  it('should return 409 when the title is already in use', async () => {
    const solution = await forumFixture.createSolution(authFixture.getAccountId(), {
      title: 'Dois ponteiros',
      slug: 'dois-ponteiros',
      content: 'Percorra o vetor pelas duas extremidades.',
    })

    const response = await request(honoFixture.server)
      .post('/challenging/solutions')
      .set(authFixture.getAuthorizationHeader())
      .send({
        solutionTitle: 'Dois ponteiros',
        solutionContent: 'Outra explicação.',
        challengeId: solution.challengeId,
      })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body).toEqual(
      expect.objectContaining({ ...new SolutionTitleAlreadyInUseError() }),
    )
  })

  it('should persist the posted solution', async () => {
    const challenge = await forumFixture.createChallenge(authFixture.getAccountId())

    const response = await request(honoFixture.server)
      .post('/challenging/solutions')
      .set(authFixture.getAuthorizationHeader())
      .send({
        solutionTitle: 'Dois ponteiros',
        solutionContent: 'Percorra o vetor pelas duas extremidades.',
        challengeId: challenge.id,
      })
    const persisted = await request(honoFixture.server)
      .get('/challenging/solutions/dois-ponteiros')
      .set(authFixture.getAuthorizationHeader())

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(persisted.status).toBe(HTTP_STATUS_CODE.ok)
    expect(persisted.body).toEqual(
      expect.objectContaining({
        id: response.body.id,
        title: 'Dois ponteiros',
        slug: 'dois-ponteiros',
        content: 'Percorra o vetor pelas duas extremidades.',
        challengeId: challenge.id,
        viewsCount: 0,
        postedAt: response.body.postedAt,
        author: expect.objectContaining({ id: authFixture.getAccountId() }),
      }),
    )
  })
})
