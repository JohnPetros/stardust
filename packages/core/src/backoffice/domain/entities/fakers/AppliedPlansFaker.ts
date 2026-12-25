import { faker } from '@faker-js/faker'

import { AppliedPlan } from '../AppliedPlan'
import type { AppliedPlanDto } from '../dtos'

export class AppliedPlansFaker {
  static fake(baseDto?: Partial<AppliedPlanDto>): AppliedPlan {
    return AppliedPlan.create(AppliedPlansFaker.fakeDto(baseDto))
  }

  static fakeDto(baseDto?: Partial<AppliedPlanDto>): AppliedPlanDto {
    const currentSlug = faker.lorem.slug()
    const nextSlug = faker.lorem.slug()

    return {
      id: faker.string.uuid(),
      accountId: faker.string.uuid(),
      operation: {
        type: 'star-rename',
        starId: faker.string.uuid(),
        current: { name: currentSlug.replaceAll('-', ' '), slug: currentSlug },
        next: { name: nextSlug.replaceAll('-', ' '), slug: nextSlug },
      },
      appliedAt: faker.date.recent(),
      ...baseDto,
    }
  }
}
