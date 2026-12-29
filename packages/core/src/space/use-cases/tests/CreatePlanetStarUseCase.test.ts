import { mock } from 'ts-jest-mocker'
import { faker } from '@faker-js/faker'

import { CreatePlanetStarUseCase } from '../CreatePlanetStarUseCase'
import type { PlanetsRepository, StarsRepository } from '../../interfaces'
import { PlanetsFaker } from '../../domain/entities/tests/fakers'
import { PlanetNotFoundError } from '../../domain/errors'
import { StarsFaker } from '../../domain/entities/fakers/StarsFaker'

describe('Create Planet Star Use Case', () => {
  let useCase: CreatePlanetStarUseCase
  let planetsRepository: jest.Mocked<PlanetsRepository>
  let starsRepository: jest.Mocked<StarsRepository>

  beforeEach(() => {
    planetsRepository = mock<PlanetsRepository>()
    starsRepository = mock<StarsRepository>()
    starsRepository.findBySlug.mockResolvedValue(null)
    starsRepository.add.mockResolvedValue()
    useCase = new CreatePlanetStarUseCase(planetsRepository, starsRepository)
  })

  it('should create a new star for a planet', async () => {
    const planet = PlanetsFaker.fake()
    planetsRepository.findById.mockResolvedValue(planet)
    const result = await useCase.execute({ planetId: planet.id.value })

    expect(planetsRepository.findById).toHaveBeenCalledWith(planet.id)
    expect(starsRepository.add).toHaveBeenCalledWith(planet.lastStar, planet.id)
    expect(result).toEqual(planet.lastStar.dto)
  })

  it('should number the new star when another planet already uses its link', async () => {
    const planet = PlanetsFaker.fake({ stars: [] })
    planetsRepository.findById.mockResolvedValue(planet)
    starsRepository.findBySlug.mockImplementation(async (slug) =>
      ['nova-estrela', 'nova-estrela1'].includes(slug.value) ? StarsFaker.fake() : null,
    )

    const result = await useCase.execute({ planetId: planet.id.value })

    expect(result.name).toBe('Nova estrela(2)')
    expect(result.slug).toBe(planet.lastStar.name.slug.value)
    expect(starsRepository.add).toHaveBeenCalledWith(planet.lastStar, planet.id)
  })

  it('should throw an error if the planet is not found', async () => {
    planetsRepository.findById.mockResolvedValue(null)

    await expect(useCase.execute({ planetId: faker.string.uuid() })).rejects.toThrow(
      PlanetNotFoundError,
    )
  })
})
