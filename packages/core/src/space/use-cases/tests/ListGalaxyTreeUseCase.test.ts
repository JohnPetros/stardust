import { mock, type Mock } from 'ts-jest-mocker'

import { GalaxiesFaker } from '../../domain/entities/fakers/GalaxiesFaker'
import { PlanetsFaker } from '../../domain/entities/fakers/PlanetsFaker'
import { StarsFaker } from '../../domain/entities/fakers/StarsFaker'
import type { GalaxiesRepository, PlanetsRepository } from '../../interfaces'
import { ListGalaxyTreeUseCase } from '../ListGalaxyTreeUseCase'

describe('List Galaxy Tree Use Case', () => {
  let galaxiesRepository: Mock<GalaxiesRepository>
  let planetsRepository: Mock<PlanetsRepository>
  let useCase: ListGalaxyTreeUseCase

  beforeEach(() => {
    galaxiesRepository = mock<GalaxiesRepository>()
    planetsRepository = mock<PlanetsRepository>()
    galaxiesRepository.findAll.mockImplementation()
    planetsRepository.findAllByGalaxy.mockImplementation()
    useCase = new ListGalaxyTreeUseCase(galaxiesRepository, planetsRepository)
  })

  it('should list every galaxy, with its status, ordered by position', async () => {
    const published = GalaxiesFaker.fake({ position: 1, status: 'published' })
    const announced = GalaxiesFaker.fake({ position: 2, status: 'announced' })
    const unpublished = GalaxiesFaker.fake({ position: 3, status: 'unpublished' })
    const galaxies = [announced, unpublished, published]
    galaxiesRepository.findAll.mockResolvedValue(galaxies)
    planetsRepository.findAllByGalaxy.mockResolvedValue([])

    const response = await useCase.execute()

    expect(response.map((galaxy) => [galaxy.id, galaxy.status])).toEqual([
      [published.id.value, 'published'],
      [announced.id.value, 'announced'],
      [unpublished.id.value, 'unpublished'],
    ])
    expect(galaxies).toEqual([announced, unpublished, published])
  })

  it('should return the planets of each galaxy by position and the stars by number', async () => {
    const first = GalaxiesFaker.fake({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Lógica',
      slug: 'logica',
      position: 1,
      status: 'published',
    })
    const second = GalaxiesFaker.fake({ position: 2, status: 'unpublished' })
    const secondStar = StarsFaker.fakeDto({
      id: '33333333-3333-4333-8333-333333333333',
      number: 2,
      name: 'Laços',
      slug: 'lacos',
      isAvailable: false,
    })
    const firstStar = StarsFaker.fakeDto({
      id: '22222222-2222-4222-8222-222222222222',
      number: 1,
      name: 'Variáveis',
      slug: 'variaveis',
      isAvailable: true,
    })
    const laterPlanet = PlanetsFaker.fake({ position: 2, stars: [] })
    const earlierPlanet = PlanetsFaker.fake({
      id: '44444444-4444-4444-8444-444444444444',
      name: 'Terra',
      position: 1,
      stars: [secondStar, firstStar],
    })
    galaxiesRepository.findAll.mockResolvedValue([first, second])
    planetsRepository.findAllByGalaxy.mockImplementation(async (galaxyId) =>
      galaxyId.value === first.id.value ? [laterPlanet, earlierPlanet] : [],
    )

    const response = await useCase.execute()

    expect(response[0]).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Lógica',
      slug: 'logica',
      position: 1,
      status: 'published',
      planets: [
        {
          id: '44444444-4444-4444-8444-444444444444',
          name: 'Terra',
          position: 1,
          stars: [
            {
              id: '22222222-2222-4222-8222-222222222222',
              number: 1,
              name: 'Variáveis',
              slug: 'variaveis',
              isAvailable: true,
            },
            {
              id: '33333333-3333-4333-8333-333333333333',
              number: 2,
              name: 'Laços',
              slug: 'lacos',
              isAvailable: false,
            },
          ],
        },
        {
          id: laterPlanet.id.value,
          name: laterPlanet.name.value,
          position: 2,
          stars: [],
        },
      ],
    })
  })

  it('should keep a galaxy without planets', async () => {
    const galaxy = GalaxiesFaker.fake({ position: 1 })
    galaxiesRepository.findAll.mockResolvedValue([galaxy])
    planetsRepository.findAllByGalaxy.mockResolvedValue([])

    const response = await useCase.execute()

    expect(response).toHaveLength(1)
    expect(response[0].planets).toEqual([])
    expect(planetsRepository.findAllByGalaxy).toHaveBeenCalledWith(galaxy.id)
  })
})
