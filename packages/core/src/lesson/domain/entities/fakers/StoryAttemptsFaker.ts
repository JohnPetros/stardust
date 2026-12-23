import { faker } from '@faker-js/faker'

import { StoryAttempt } from '../StoryAttempt'
import type { StoryAttemptDto } from '../dtos'

export class StoryAttemptsFaker {
  static fake(baseDto?: Partial<StoryAttemptDto>): StoryAttempt {
    return StoryAttempt.create(StoryAttemptsFaker.fakeDto(baseDto))
  }

  static fakeDto(baseDto?: Partial<StoryAttemptDto>): StoryAttemptDto {
    return {
      id: faker.string.uuid(),
      userId: faker.string.uuid(),
      starId: faker.string.uuid(),
      continuationPosition: 0,
      livesCount: StoryAttempt.INITIAL_LIVES_COUNT,
      approvedAnswers: [],
      incorrectQuestionPositions: [],
      blockDrafts: [],
      version: 0,
      ...baseDto,
    }
  }

  static fakeMany(count = 10, baseDto?: Partial<StoryAttemptDto>): StoryAttempt[] {
    return Array.from({ length: count }, () => StoryAttemptsFaker.fake(baseDto))
  }
}
