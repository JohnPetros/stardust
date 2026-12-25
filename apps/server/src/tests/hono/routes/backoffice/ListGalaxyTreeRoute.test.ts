import request from 'supertest'

import { HTTP_STATUS_CODE } from '@stardust/core/global/constants'
import type { GalaxyTreeDto } from '@stardust/core/space/entities/dtos'

import { ENV } from '@/constants'
import { DrizzleClient } from '@/database/drizzle/DrizzleClient'
import { AuthFixture } from '@/tests/fixtures/AuthFixture'
import { BackofficeFixture } from '@/tests/fixtures/BackofficeFixture'
import { HonoFixture } from '@/tests/fixtures/HonoFixture'
import { ProfileFixture } from '@/tests/fixtures/ProfileFixture'
import { type CreatedGalaxy, SpaceFixture } from '@/tests/fixtures/SpaceFixture'
import { SupabaseFixture } from '@/tests/fixtures/SupabaseFixture'

describe('[GET] /backoffice/galaxies', () => {
  const honoFixture = new HonoFixture()
  const supabaseFixture = new SupabaseFixture()
  const authFixture = new AuthFixture(supabaseFixture.supabase)
  const profileFixture = new ProfileFixture(supabaseFixture.supabase)
  const spaceFixture = new SpaceFixture(supabaseFixture.supabase)
  const backofficeFixture = new BackofficeFixture()
  const godAccountIds = ENV.godAccountIds
  const createdGalaxies: CreatedGalaxy[] = []

  const listGalaxies = (header: object = {}) =>
    request(honoFixture.server)
      .get('/backoffice/galaxies')
      .set(header as Record<string, string>)

  beforeAll(async () => {
    await honoFixture.setup()
  })

  beforeEach(async () => {
    await supabaseFixture.clearDatabase()
    await authFixture.createAccount()
    await profileFixture.createAccountUser(authFixture.getAccountId())
    ENV.godAccountIds = [authFixture.getAccountId()]
  })

  afterEach(async () => {
    await spaceFixture.cleanupCreatedGalaxies(createdGalaxies)
    createdGalaxies.length = 0
    await backofficeFixture.cleanup()
    ENV.godAccountIds = godAccountIds
  })

  afterAll(async () => {
    await DrizzleClient.close()
  })

  it('should return 401 without a session and 403 to a non administrator', async () => {
    const session = await backofficeFixture.openSession(authFixture.getAccountId())

    const anonymousResponse = await listGalaxies()
    ENV.godAccountIds = []
    const forbiddenResponse = await listGalaxies(session.header)

    expect(anonymousResponse.status).toBe(HTTP_STATUS_CODE.unauthorized)
    expect(forbiddenResponse.status).toBe(HTTP_STATUS_CODE.forbidden)
  })

  it('should list every galaxy in order, with its status, planets and stars', async () => {
    const position = 500_000 + Math.floor(Math.random() * 100_000)
    const unpublished = await spaceFixture.createGalaxy({
      position: position + 3,
      status: 'unpublished',
    })
    const published = await spaceFixture.createGalaxy({
      position: position + 1,
      status: 'published',
    })
    const announced = await spaceFixture.createGalaxy({
      position: position + 2,
      status: 'announced',
    })
    createdGalaxies.push(unpublished, published, announced)
    const secondPlanet = await spaceFixture.createPlanet(published.id, { position: 2 })
    const firstPlanet = await spaceFixture.createPlanet(published.id, { position: 1 })
    const secondStar = await spaceFixture.createStar(published.id, {
      planetId: firstPlanet.id,
      number: 2,
    })
    const firstStar = await spaceFixture.createStar(published.id, {
      planetId: firstPlanet.id,
      number: 1,
    })
    const session = await backofficeFixture.openSession(authFixture.getAccountId())

    const response = await listGalaxies(session.header)

    const galaxies: GalaxyTreeDto[] = response.body
    const positions = galaxies.map((galaxy) => galaxy.position)
    const createdBranches = galaxies.filter((galaxy) =>
      createdGalaxies.some((created) => created.id === galaxy.id),
    )
    expect(response.status).toBe(HTTP_STATUS_CODE.ok)
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    expect(createdBranches.map(({ id, status }) => [id, status])).toEqual([
      [published.id, 'published'],
      [announced.id, 'announced'],
      [unpublished.id, 'unpublished'],
    ])
    expect(createdBranches[0]?.planets.map((planet) => planet.id)).toEqual([
      firstPlanet.id,
      secondPlanet.id,
    ])
    expect(createdBranches[0]?.planets[0]?.stars).toEqual(
      [firstStar, secondStar].map(({ id, number, name, slug, isAvailable }) => ({
        id,
        number,
        name,
        slug,
        isAvailable,
      })),
    )
  })
})
