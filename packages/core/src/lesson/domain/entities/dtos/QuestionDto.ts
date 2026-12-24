import type { OpenQuestionDto } from './OpenQuestionDto'
import type { DragAndDropListQuestionDto } from './DragAndDropListQuestionDto'
import type { DragAndDropQuestionDto } from './DragAndDropQuestionDto'
import type { SelectionQuestionDto } from './SelectionQuestionDto'
import type { CheckboxQuestionDto } from './CheckboxQuestionDto'
import type { BlockAssemblyQuestionDto } from './BlockAssemblyQuestionDto'
import type { BlockExecutionQuestionDto } from './BlockExecutionQuestionDto'

export type QuestionDto =
  | SelectionQuestionDto
  | CheckboxQuestionDto
  | OpenQuestionDto
  | DragAndDropListQuestionDto
  | DragAndDropQuestionDto
  | BlockAssemblyQuestionDto
  | BlockExecutionQuestionDto
