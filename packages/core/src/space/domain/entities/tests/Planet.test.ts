import { Id } from '#global/domain/structures/Id'
import { StarNotFoundError } from '../../errors'
import { Planet } from '../Planet'
import { PlanetsFaker, StarsFaker } from './fakers'

describe('Planet Entity', () => {
  it('should keep the galaxy id when converting back to a dto', () => {
    const galaxyId = Id.create().value
    const planet = PlanetsFaker.fake({ galaxyId })

    expect(planet.galaxyId.value).toBe(galaxyId)
    expect(planet.dto.galaxyId).toBe(galaxyId)
    expect(Planet.create(planet.dto).galaxyId.value).toBe(galaxyId)
  })

  it('should expose the concept when present', () => {
    const planet = PlanetsFaker.fake({ concept: 'Variáveis' })

    expect(planet.concept?.value).toBe('Variáveis')
    expect(planet.dto.concept).toBe('Variáveis')
  })

  it('should have a null concept when it is absent or null', () => {
    expect(PlanetsFaker.fake({ concept: null }).concept).toBeNull()
    const { concept: _concept, ...dtoWithoutConcept } = PlanetsFaker.fakeDto()
    expect(Planet.create(dtoWithoutConcept).dto.concept).toBeNull()
  })

  it('should expose the presentation video and keep it in the dto', () => {
    const planet = PlanetsFaker.fake({ presentationVideo: 'aurora.mp4' })

    expect(planet.presentationVideo?.value).toBe('aurora.mp4')
    expect(planet.dto.presentationVideo).toBe('aurora.mp4')
    expect(Planet.create(planet.dto).presentationVideo?.value).toBe('aurora.mp4')
  })

  it('should have a null presentation video when it is absent or null', () => {
    const nullVideo = PlanetsFaker.fake({ presentationVideo: null })
    const { presentationVideo: _video, ...dtoWithoutVideo } = PlanetsFaker.fakeDto()

    expect(nullVideo.presentationVideo).toBeNull()
    expect(nullVideo.dto.presentationVideo).toBeNull()
    expect(Planet.create(dtoWithoutVideo).presentationVideo).toBeNull()
    expect(Planet.create(dtoWithoutVideo).dto.presentationVideo).toBeNull()
  })

  it('should get the next star based on the given current star', () => {
    const currentStar = StarsFaker.fake({ number: 1 })
    const nextStar = StarsFaker.fake({ number: 2 })
    const planet = PlanetsFaker.fake({ stars: [currentStar.dto, nextStar.dto] })

    expect(planet.getNextStar(currentStar)).toEqual(nextStar)
    expect(planet.getNextStar(nextStar)).toBe(null)
  })

  it('should get the first star', () => {
    const firstStar = StarsFaker.fake({ number: 1 })
    const secondStar = StarsFaker.fake({ number: 2 })
    const planet = PlanetsFaker.fake({ stars: [firstStar.dto, secondStar.dto] })

    expect(planet.firstStar).toEqual(firstStar)
  })

  it('should add a new star', () => {
    const planet = PlanetsFaker.fake({ stars: [] })
    planet.addStar()
    expect(planet.starsCount.value).toBe(1)
    expect(planet.lastStar.number.value).toBe(1)
  })

  it('should remove a star', () => {
    const star1 = StarsFaker.fake({ number: 1 })
    const star2 = StarsFaker.fake({ number: 2 })
    const planet = PlanetsFaker.fake({ stars: [star1.dto, star2.dto] })

    planet.removeStar(star1.id)

    expect(planet.starsCount.value).toBe(1)
    expect(planet.firstStar.id.value).toBe(star2.id.value)
    expect(planet.lastStar.id.value).toBe(star2.id.value)
    expect(planet.firstStar.number.value).toBe(1)
  })

  it('should throw an error when trying to remove a star that does not exist', () => {
    const planet = PlanetsFaker.fake({ stars: [] })
    expect(() => planet.removeStar(Id.create())).toThrow(StarNotFoundError)
  })

  it('should reorder stars', () => {
    const star1 = StarsFaker.fake({ number: 1 })
    const star2 = StarsFaker.fake({ number: 2 })
    const planet = PlanetsFaker.fake({ stars: [star1.dto, star2.dto] })

    planet.reorderStars([star2.id, star1.id])

    expect(planet.firstStar.id.value).toBe(star2.id.value)
    expect(planet.lastStar.id.value).toBe(star1.id.value)
    expect(planet.firstStar.number.value).toBe(1)
    expect(planet.lastStar.number.value).toBe(2)
  })

  it('should throw an error when trying to reorder stars with an invalid id', () => {
    const planet = PlanetsFaker.fake({ stars: [] })
    expect(() => planet.reorderStars([Id.create()])).toThrow(StarNotFoundError)
  })
})
