import { faker } from '@faker-js/faker'

import { BlockExecutionQuestion } from '../BlockExecutionQuestion'
import type { BlockExecutionQuestionDto } from '../dtos'
import { BlockAssemblyQuestionsFaker } from './BlockAssemblyQuestionsFaker'

export class BlockExecutionQuestionsFaker {
  static fake(baseDto?: Partial<BlockExecutionQuestionDto>): BlockExecutionQuestion {
    return BlockExecutionQuestion.create(BlockExecutionQuestionsFaker.fakeDto(baseDto))
  }

  static fakeDto(
    baseDto?: Partial<BlockExecutionQuestionDto>,
  ): BlockExecutionQuestionDto {
    const { id, stem, picture, activity, feedback } =
      BlockAssemblyQuestionsFaker.fakeDto()

    return {
      id,
      type: 'block-execution',
      stem,
      picture,
      activity,
      inputs: [],
      acceptedOutputs: [['10']],
      feedback: { ...feedback, programError: faker.lorem.sentence() },
      ...baseDto,
    }
  }
}
