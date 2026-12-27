import { faker } from '@faker-js/faker'

import { Datetime } from '#global/libs/index'
import { BackofficeSession } from '../BackofficeSession'
import type { BackofficeSessionDto } from '../dtos'

export class BackofficeSessionsFaker {
  static fake(baseDto?: Partial<BackofficeSessionDto>): BackofficeSession {
    return BackofficeSession.create(BackofficeSessionsFaker.fakeDto(baseDto))
  }

  static fakeDto(baseDto?: Partial<BackofficeSessionDto>): BackofficeSessionDto {
    const createdAt = faker.date.recent()
    const durationInHours = BackofficeSession.DURATION_IN_DAYS * 24

    return {
      id: faker.string.uuid(),
      codeHash: faker.string.hexadecimal({ length: 64, prefix: '' }),
      accountId: faker.string.uuid(),
      createdAt,
      expiresAt: new Datetime(createdAt).addHours(durationInHours),
      revokedAt: undefined,
      ...baseDto,
    }
  }
}
