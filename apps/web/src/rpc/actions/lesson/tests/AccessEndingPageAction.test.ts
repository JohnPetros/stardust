import { mock, type Mock } from 'ts-jest-mocker'

import type { Call } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'
import { UsersFaker } from '@stardust/core/profile/entities/fakers'
import type { GalaxySummaryDto } from '@stardust/core/space/entities/dtos'
import type { SpaceService } from '@stardust/core/space/interfaces'

import { AccessEndingPageAction } from '../AccessEndingPageAction'

describe('Access Ending Page Action', () => {
  let call: Mock<Call>
  let service: Mock<SpaceService>

  function createGalaxy(overrides?: Partial<GalaxySummaryDto>): GalaxySummaryDto {
    return {
      id: 'galaxy-id',
      slug: 'galaxia-de-teste',
      name: 'Galáxia de teste',
      description: 'Descrição',
      animation: 'galaxy.json',
      position: 1,
      status: 'published',
      planetsCount: 10,
      completedPlanetsCount: 10,
      isCurrent: true,
      closingVideo: 'closing.mp4',
      ...overrides,
    }
  }

  function mockGalaxies(galaxies: GalaxySummaryDto[]) {
    service.fetchGalaxies.mockResolvedValue(new RestResponse({ body: galaxies }))
  }

  function mockUser(hasCompletedSpace: boolean) {
    call.getUser.mockResolvedValue(UsersFaker.fakeDto({ hasCompletedSpace }))
  }

  function handle() {
    return AccessEndingPageAction(service).handle(call)
  }

  beforeEach(() => {
    call = mock<Call>()
    service = mock<SpaceService>()

    call.notFound.mockImplementation(() => {
      throw new Error('Not found')
    })
    mockUser(true)
    mockGalaxies([createGalaxy()])
  })

  it('should respond not found without reading the catalog when the space is not completed', async () => {
    mockUser(false)

    await expect(handle()).rejects.toThrow('Not found')

    expect(call.notFound).toHaveBeenCalled()
    expect(service.fetchGalaxies).not.toHaveBeenCalled()
  })

  it('should return the closing video of the first published galaxy without reordering', async () => {
    mockGalaxies([
      createGalaxy({ status: 'announced', position: 0, closingVideo: null }),
      createGalaxy({ position: 2, closingVideo: 'first-listed.mp4' }),
      createGalaxy({ position: 1, closingVideo: 'second-listed.mp4' }),
    ])

    await expect(handle()).resolves.toEqual({ closingVideo: 'first-listed.mp4' })

    expect(call.notFound).not.toHaveBeenCalled()
  })

  it('should return no video when the catalog request fails', async () => {
    service.fetchGalaxies.mockResolvedValue(
      new RestResponse({ statusCode: 500, errorMessage: 'Erro interno.' }),
    )

    await expect(handle()).resolves.toEqual({ closingVideo: null })
  })

  it('should return no video when no galaxy is published', async () => {
    mockGalaxies([createGalaxy({ status: 'announced', closingVideo: null })])

    await expect(handle()).resolves.toEqual({ closingVideo: null })
  })

  it('should return no video when the published galaxy does not name one', async () => {
    mockGalaxies([createGalaxy({ closingVideo: undefined })])

    await expect(handle()).resolves.toEqual({ closingVideo: null })
  })
})
