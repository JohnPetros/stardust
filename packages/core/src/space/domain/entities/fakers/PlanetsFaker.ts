import { faker } from '@faker-js/faker'

import type { PlanetDto } from '../dtos'
import { Planet } from '../Planet'
import { StarsFaker } from './StarsFaker'

export class PlanetsFaker {
  static fake(baseDto?: Partial<PlanetDto>): Planet {
    return Planet.create(PlanetsFaker.fakeDto(baseDto))
  }

  static fakeDto(baseDto?: Partial<PlanetDto>): PlanetDto {
    return {
      id: faker.string.uuid(),
      name: faker.person.firstName(),
      galaxyId: faker.string.uuid(),
      position: faker.number.int({ min: 1, max: 20 }),
      image: `${faker.image.avatar()}.jpg`,
      stars: StarsFaker.fakeManyDto(faker.number.int({ min: 3, max: 10 })),
      completionCount: faker.number.int({ min: 0, max: 100 }),
      userCount: faker.number.int({ min: 0, max: 100 }),
      isAvailable: faker.datatype.boolean(),
      concept: faker.lorem.words(2),
      presentationVideo: `${faker.string.alphanumeric(8)}.mp4`,
      ...baseDto,
    }
  }

  static fakeMany(count?: number): Planet[] {
    return Array.from({ length: count ?? 10 }).map(() => PlanetsFaker.fake())
  }

  static fakeManyDto(count?: number): PlanetDto[] {
    return Array.from({ length: count ?? 10 }).map(() => PlanetsFaker.fake().dto)
  }
}
