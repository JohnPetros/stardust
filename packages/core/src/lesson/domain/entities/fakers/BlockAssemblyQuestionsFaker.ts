import { faker } from '@faker-js/faker'

import { BlockAssemblyQuestion } from '../BlockAssemblyQuestion'
import type { BlockAssemblyQuestionDto } from '../dtos'
import { BlockAssembliesFaker } from './BlockAssembliesFaker'

export class BlockAssemblyQuestionsFaker {
  static fake(baseDto?: Partial<BlockAssemblyQuestionDto>): BlockAssemblyQuestion {
    return BlockAssemblyQuestion.create(BlockAssemblyQuestionsFaker.fakeDto(baseDto))
  }

  static fakeDto(baseDto?: Partial<BlockAssemblyQuestionDto>): BlockAssemblyQuestionDto {
    return {
      id: faker.string.uuid(),
      type: 'block-assembly',
      stem: faker.lorem.sentence(),
      picture: 'panda.jpg',
      activity: {
        allowedBlocks: [
          { type: 'create-variable' },
          { type: 'show-value' },
          { type: 'number' },
          { type: 'get-variable' },
        ],
        initialAssembly: { stacks: [] },
      },
      acceptedAssemblies: [BlockAssembliesFaker.fakeDto()],
      feedback: { approved: faker.lorem.sentence(), incorrect: faker.lorem.sentence() },
      ...baseDto,
    }
  }
}
