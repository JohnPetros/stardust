import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'

import type { BlockActivityDto } from '../../structures/dtos/BlockActivityDto'
import type { BlockSceneDto } from '../../structures/dtos/BlockSceneDto'

export type BlockQuestionFeedbackDto = {
  approved: string
  incorrect: string
}

export type BlockAssemblyQuestionDto = {
  id?: string
  type: 'block-assembly'
  stem: string
  picture: string
  activity: BlockActivityDto
  acceptedAssemblies: BlockAssemblyDto[]
  scene?: BlockSceneDto
  feedback: BlockQuestionFeedbackDto
}

export type BlockAssemblyAnswerDto = {
  assembly: BlockAssemblyDto
}
