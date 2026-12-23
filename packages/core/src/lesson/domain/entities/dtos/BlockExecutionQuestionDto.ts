import type { BlockActivityDto } from '../../structures/dtos/BlockActivityDto'
import type { BlockSceneDto } from '../../structures/dtos/BlockSceneDto'
import type {
  BlockAssemblyAnswerDto,
  BlockQuestionFeedbackDto,
} from './BlockAssemblyQuestionDto'

export type BlockExecutionQuestionDto = {
  id?: string
  type: 'block-execution'
  stem: string
  picture: string
  activity: BlockActivityDto
  inputs: string[]
  acceptedOutputs: string[][]
  scene?: BlockSceneDto
  feedback: BlockQuestionFeedbackDto & { programError: string }
}

export type BlockExecutionAnswerValue = BlockAssemblyAnswerDto & {
  outputs: string[]
  hasProgramError: boolean
}
