import type { UseCase } from '#global/interfaces/UseCase'
import type { GalaxyTreeDto } from '../domain/entities/dtos'
import type { Galaxy, Planet } from '../domain/entities'
import type { GalaxiesRepository, PlanetsRepository } from '../interfaces'

type Response = Promise<GalaxyTreeDto[]>

export class ListGalaxyTreeUseCase implements UseCase<void, Response> {
  constructor(
    private readonly galaxiesRepository: GalaxiesRepository,
    private readonly planetsRepository: PlanetsRepository,
  ) {}

  async execute(): Response {
    // One read of each, so the number of queries does not grow with the galaxies.
    const [galaxies, planets] = await Promise.all([
      this.galaxiesRepository.findAll(),
      this.planetsRepository.findAll(),
    ])

    return this.orderByPosition(galaxies).map((galaxy) =>
      this.createBranch(galaxy, planets),
    )
  }

  private createBranch(galaxy: Galaxy, allPlanets: Planet[]): GalaxyTreeDto {
    const planets = allPlanets.filter(
      (planet) => planet.galaxyId.value === galaxy.id.value,
    )

    return {
      id: galaxy.id.value,
      name: galaxy.name.value,
      slug: galaxy.slug.value,
      position: galaxy.position.value,
      status: galaxy.status.value,
      planets: this.orderByPosition(planets).map((planet) =>
        this.createPlanetBranch(planet),
      ),
    }
  }

  // The stars are already ordered by number: the planet sorts them when it is created.
  private createPlanetBranch(planet: Planet): GalaxyTreeDto['planets'][number] {
    return {
      id: planet.id.value,
      name: planet.name.value,
      position: planet.position.value,
      stars: planet.stars.map((star) => ({
        id: star.id.value,
        number: star.number.value,
        name: star.name.value,
        slug: star.slug.value,
        isAvailable: star.isAvailable.value,
      })),
    }
  }

  private orderByPosition<Item extends Galaxy | Planet>(items: Item[]): Item[] {
    return [...items].sort((a, b) => a.position.value - b.position.value)
  }
}
