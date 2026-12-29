import { randomUUID } from 'node:crypto'
import { inspect } from 'node:util'
import { eq } from 'drizzle-orm'
import request from 'supertest'

import { AdminPasswordDeniedError } from '@stardust/core/auth/errors'
import {
  PlanAlreadyAppliedError,
  PlanMismatchError,
} from '@stardust/core/backoffice/errors'
import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'
import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import {
  StarChangedError,
  StarLinkInUseError,
  StarNotFoundError,
} from '@stardust/core/space/errors'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { userModel } from '@/database/drizzle/schema'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { BackofficeFixture } from '@/tests/fixtures/BackofficeFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { type CreatedStar, SpaceFixture } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

const PASSWORD = 'backoffice-secret-password'

describe('[POST] /backoffice/plans/:planId/apply', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const spaceFixture = new SpaceFixture(supabaseFixture.supabase)
  const backofficeFixture = new BackofficeFixture()
  const godAccountIds = ENV.godAccountIds
  const environment = ENV.environment
  const createdStars: CreatedStar[] = []
  let header: Record<string, string>

  const apply = (planId: string, body: object) =>
    request(honoFixture.server)
      .post(`/backoffice/plans/${planId}/apply`)
      .set(header)
      .send(body)

  const getCredentials = () => ({
    email: authFixture.getAccount().email,
    password: PASSWORD,
  })

  async function createStar() {
    const star = await spaceFixture.createStar()
    createdStars.push(star)
    return star
  }

  async function prepare(
    body: { starId: string } & ({ name: string } | { restoredPlanId: string }),
  ): Promise<StarRenameOperationDto> {
    const response = await request(honoFixture.server)
      .post('/backoffice/star-renames/preview')
      .set(header)
      .send(body)
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    return response.body.operation
  }

  async function prepareRename(name = `Renamed ${randomUUID().slice(0, 8)}`) {
    const star = await createStar()
    const operation = await prepare({ starId: star.id, name })
    return { star, operation, planId: backofficeFixture.createPlanId() }
  }

  async function expectNothingChanged(star: CreatedStar, planId: string) {
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual({
      name: star.name,
      slug: star.slug,
    })
    expect(await backofficeFixture.findAppliedPlan(planId)).toBeUndefined()
  }

  beforeAll(async () => {
    await honoFixture.setup()
  })

  beforeEach(async () => {
    await supabaseFixture.clearDatabase()
    await authFixture.createAccount({ password: PASSWORD })
    await profileFixture.createAccountUser(authFixture.getAccountId())
    ENV.godAccountIds = [authFixture.getAccountId()]
    ENV.environment = 'staging'
    header = (await backofficeFixture.openSession(authFixture.getAccountId())).header
  })

  afterEach(async () => {
    await spaceFixture.cleanupCreatedStars(createdStars)
    createdStars.length = 0
    await backofficeFixture.cleanup()
    ENV.godAccountIds = godAccountIds
    ENV.environment = environment
  })

  afterAll(async () => {
    await DrizzleClient.close()
  })

  it('should change the name and the link and record who applied what', async () => {
    const { star, operation, planId } = await prepareRename()

    const response = await apply(planId, { operation })

    const plan = await backofficeFixture.findAppliedPlan(planId)
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(response.body).toEqual({
      id: planId,
      operation,
      appliedAt: plan?.appliedAt.toISOString(),
    })
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual(operation.next)
    expect(plan).toEqual({
      id: planId,
      accountId: authFixture.getAccountId(),
      operation,
      appliedAt: expect.any(Date),
    })
  })

  it('should keep the record after the account is deleted', async () => {
    const accountId = authFixture.getAccountId()
    const { operation, planId } = await prepareRename()
    await apply(planId, { operation })

    await DrizzleClient.getInstance().delete(userModel).where(eq(userModel.id, accountId))

    expect(await backofficeFixture.findSessions(accountId)).toHaveLength(0)
    expect((await backofficeFixture.findAppliedPlan(planId))?.accountId).toBe(accountId)
  })

  it.each([
    ['too short', () => 'ab'],
    ['too long', () => 'a'.repeat(101)],
    ['padded with spaces', () => ` Renamed ${randomUUID().slice(0, 8)} `],
  ])('should return 400 for a new name that is %s', async (_, createName) => {
    const { star, operation, planId } = await prepareRename()
    const name = createName()
    const slug = name.trim().toLowerCase().replaceAll(' ', '-')

    const response = await apply(planId, {
      operation: { ...operation, next: { name, slug } },
    })

    expect(response.status).toBe(HTTP_STATUS_CODE.badRequest)
    await expectNothingChanged(star, planId)
  })

  it('should return 401 without a session and 403 to a non administrator', async () => {
    const { star, operation, planId } = await prepareRename()

    const anonymousResponse = await request(honoFixture.server)
      .post(`/backoffice/plans/${planId}/apply`)
      .send({ operation })
    ENV.godAccountIds = []
    const forbiddenResponse = await apply(planId, { operation })

    expect(anonymousResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(forbiddenResponse.status).toBe(HTTP_STATUS_CODE.forbidden)
    await expectNothingChanged(star, planId)
  })

  it('should return 400 when the plan ID or the body is invalid', async () => {
    const { star, operation, planId } = await prepareRename()

    const idResponse = await apply('invalid-id', { operation })
    const bodyResponse = await apply(planId, {
      operation: { ...operation, type: 'planet-rename' },
    })

    expect(idResponse.status).toBe(HTTP_STATUS_CODE.badRequest)
    expect(bodyResponse.status).toBe(HTTP_STATUS_CODE.badRequest)
    await expectNothingChanged(star, planId)
  })

  it('should ask for the password of the same account under production rules', async () => {
    const otherAuthFixture = new AuthFixture(supabaseFixture.supabase)
    await otherAuthFixture.createAccount({ password: PASSWORD })
    const { star, operation, planId } = await prepareRename()
    ENV.environment = 'production'
    ENV.godAccountIds.push(otherAuthFixture.getAccountId())

    const refusals = [
      await apply(planId, { operation }),
      await apply(planId, {
        operation,
        credentials: { ...getCredentials(), password: 'wrong-password' },
      }),
      await apply(planId, {
        operation,
        credentials: {
          email: otherAuthFixture.getAccount().email,
          password: PASSWORD,
        },
      }),
    ]

    for (const refusal of refusals) {
      expect(refusal.status).toBe(HTTP_STATUS_CODE.forbidden)
      expect(refusal.body.message).toBe(new AdminPasswordDeniedError().message)
    }
    await expectNothingChanged(star, planId)

    const response = await apply(planId, { operation, credentials: getCredentials() })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual(operation.next)
  })

  it('should accept the password only for the request that carries it', async () => {
    const first = await prepareRename()
    const second = await prepareRename()
    ENV.environment = 'production'

    const firstResponse = await apply(first.planId, {
      operation: first.operation,
      credentials: getCredentials(),
    })
    const secondResponse = await apply(second.planId, { operation: second.operation })

    expect(firstResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(secondResponse.status).toBe(HTTP_STATUS_CODE.forbidden)
    await expectNothingChanged(second.star, second.planId)
  })

  it('should keep the Web session after applying with the password', async () => {
    const accountId = authFixture.getAccountId()
    const { operation, planId } = await prepareRename()
    ENV.environment = 'production'
    const accesses = await backofficeFixture.countSupabaseAccesses(accountId)

    const response = await apply(planId, { operation, credentials: getCredentials() })

    const webResponse = await request(honoFixture.server)
      .get('/profile/achievements')
      .set(authFixture.getAuthorizationHeader())
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(webResponse.status).toBe(HTTP_STATUS_CODE.ok)
    expect(await backofficeFixture.countSupabaseAccesses(accountId)).toBe(accesses)
  })

  it('should return 409 to a plan already applied', async () => {
    const { star, operation, planId } = await prepareRename()
    await apply(planId, { operation })

    const response = await apply(planId, { operation })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body.message).toBe(new PlanAlreadyAppliedError().message)
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual(operation.next)
  })

  it('should apply once when the same plan is sent twice at once', async () => {
    const { star, operation, planId } = await prepareRename()

    const responses = await Promise.all([
      apply(planId, { operation }),
      apply(planId, { operation }),
    ])

    expect(responses.map(({ status }) => status).sort()).toEqual([
      HTTP_STATUS_CODE.ok,
      HTTP_STATUS_CODE.conflict,
    ])
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual(operation.next)
  })

  it('should return 404 when the star no longer exists', async () => {
    const { operation, planId } = await prepareRename()

    const response = await apply(planId, {
      operation: { ...operation, starId: randomUUID() },
    })

    expect(response.status).toBe(HTTP_STATUS_CODE.notFound)
    expect(response.body.message).toBe(new StarNotFoundError().message)
    expect(await backofficeFixture.findAppliedPlan(planId)).toBeUndefined()
  })

  it('should return 409 when the star changed after the preparation', async () => {
    const { star, operation, planId } = await prepareRename()
    await backofficeFixture.changeStarLabel(star.id, { name: 'Changed elsewhere' })

    const response = await apply(planId, { operation })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body.message).toBe(new StarChangedError().message)
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual({
      name: 'Changed elsewhere',
      slug: star.slug,
    })
    expect(await backofficeFixture.findAppliedPlan(planId)).toBeUndefined()
  })

  it('should not write over a change made between its read and its write', async () => {
    const { star, operation, planId } = await prepareRename()

    const response = await backofficeFixture.changeWhileStarWritesAreHeld(
      () => apply(planId, { operation }),
      (transaction) =>
        backofficeFixture.changeStarLabel(
          star.id,
          { name: 'Changed meanwhile' },
          transaction,
        ),
    )

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body.message).toBe(new StarChangedError().message)
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual({
      name: 'Changed meanwhile',
      slug: star.slug,
    })
    expect(await backofficeFixture.findAppliedPlan(planId)).toBeUndefined()
  })

  it('should return 409 when another star took the link after the preparation', async () => {
    const { star, operation, planId } = await prepareRename()
    const otherStar = await createStar()
    await backofficeFixture.changeStarLabel(otherStar.id, { slug: operation.next.slug })

    const response = await apply(planId, { operation })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body.message).toBe(new StarLinkInUseError().message)
    await expectNothingChanged(star, planId)
  })

  it('should not repeat a link taken between its check and its write', async () => {
    const { star, operation, planId } = await prepareRename()
    const otherStar = await createStar()

    const response = await backofficeFixture.changeWhileStarWritesAreHeld(
      () => apply(planId, { operation }),
      (transaction) =>
        backofficeFixture.changeStarLabel(
          otherStar.id,
          { slug: operation.next.slug },
          transaction,
        ),
    )

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    await expectNothingChanged(star, planId)
  })

  it('should return 409 when the link is taken by a change it cannot yet see', async () => {
    const { star, operation, planId } = await prepareRename()
    const otherStar = await createStar()

    const response = await backofficeFixture.commitWhileStarWriteWaits(
      () => apply(planId, { operation }),
      (transaction) =>
        backofficeFixture.changeStarLabel(
          otherStar.id,
          { slug: operation.next.slug },
          transaction,
        ),
    )

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body.message).toBe(new StarLinkInUseError().message)
    await expectNothingChanged(star, planId)
  })

  it('should give a disputed link to only one of two simultaneous plans', async () => {
    const name = `Disputed ${randomUUID().slice(0, 8)}`
    const first = await prepareRename(name)
    const second = await prepareRename(name)

    const responses = await Promise.all([
      apply(first.planId, { operation: first.operation }),
      apply(second.planId, { operation: second.operation }),
    ])

    const labels = [
      await backofficeFixture.findStarLabel(first.star.id),
      await backofficeFixture.findStarLabel(second.star.id),
    ]
    expect(responses.map(({ status }) => status).sort()).toEqual([
      HTTP_STATUS_CODE.ok,
      HTTP_STATUS_CODE.conflict,
    ])
    expect(labels.filter((label) => label?.name === name)).toHaveLength(1)
  })

  it('should return 409 when the link sent does not match the name', async () => {
    const { star, operation, planId } = await prepareRename()

    const response = await apply(planId, {
      operation: {
        ...operation,
        next: { name: operation.next.name, slug: `tampered-${randomUUID()}` },
      },
    })

    expect(response.status).toBe(HTTP_STATUS_CODE.conflict)
    expect(response.body.message).toBe(new PlanMismatchError().message)
    await expectNothingChanged(star, planId)
  })

  it('should restore the exact previous label, even one not derived from the name', async () => {
    const star = await createStar()
    const previous = { name: star.name, slug: `${star.slug}-trilha-anterior` }
    await backofficeFixture.changeStarLabel(star.id, previous)
    const operation = await prepare({
      starId: star.id,
      name: `Renamed ${randomUUID().slice(0, 8)}`,
    })
    const planId = backofficeFixture.createPlanId()
    await apply(planId, { operation })
    const restore = await prepare({ starId: star.id, restoredPlanId: planId })

    const response = await apply(backofficeFixture.createPlanId(), {
      operation: restore,
    })

    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(await backofficeFixture.findStarLabel(star.id)).toEqual(previous)
  })

  it('should write neither the password nor the code on the console', async () => {
    const { operation, planId } = await prepareRename()
    ENV.environment = 'production'
    const methods = ['log', 'info', 'warn', 'error', 'debug'] as const
    const spies = methods.map((method) =>
      jest.spyOn(console, method).mockImplementation(() => undefined),
    )

    const invalidResponse = await apply(planId, {
      operation: { ...operation, starId: 'invalid-id' },
      credentials: getCredentials(),
    })
    const wrongResponse = await apply(planId, {
      operation,
      credentials: { ...getCredentials(), password: `${PASSWORD}-wrong` },
    })
    const response = await apply(planId, { operation, credentials: getCredentials() })

    const output = inspect(
      spies.map((spy) => spy.mock.calls),
      { depth: null, breakLength: Number.POSITIVE_INFINITY },
    )
    for (const spy of spies) spy.mockRestore()

    expect([invalidResponse.status, wrongResponse.status, response.status]).toEqual([
      HTTP_STATUS_CODE.badRequest,
      HTTP_STATUS_CODE.forbidden,
      HTTP_STATUS_CODE.ok,
    ])
    expect(output).toContain('Validation error')
    expect(output).not.toContain(PASSWORD)
    expect(output).not.toContain(Object.values(header)[0])
  })
})
