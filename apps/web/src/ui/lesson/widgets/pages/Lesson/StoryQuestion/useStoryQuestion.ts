import type { ComponentType } from 'react'

import type { UserAnswer } from '@stardust/core/global/structures'
import type { Question } from '@stardust/core/lesson/abstracts'

import { BlockQuestion } from '../QuizStage/BlockQuestion'
import { CheckboxQuestion } from '../QuizStage/CheckboxQuestion'
import { DragAndDropListQuestion } from '../QuizStage/DragAndDropListQuestion'
import { DragAndDropQuestion } from '../QuizStage/DragAndDropQuestion'
import { OpenQuestion } from '../QuizStage/OpenQuestion'
import { SelectionQuestion } from '../QuizStage/SelectionQuestion'

export type QuestionWidgetProps = {
  question: Question
  isReadOnly?: boolean
  answer?: UserAnswer
  /** Only the block questions verify from the activity itself. */
  onVerify?: () => void
  onAttemptConflict?: () => Promise<void>
}

// Each widget takes the entity of its own type, which the question type guarantees.
const WIDGETS = {
  selection: SelectionQuestion,
  checkbox: CheckboxQuestion,
  open: OpenQuestion,
  'drag-and-drop': DragAndDropQuestion,
  'drag-and-drop-list': DragAndDropListQuestion,
  'block-assembly': BlockQuestion,
  'block-execution': BlockQuestion,
} as Record<Question['type'], ComponentType<QuestionWidgetProps>>

/** What the composer of a question renders: the answer widget and the code, if any. */
export function getQuestionContent(question: Question) {
  const code = 'code' in question ? (question.code as string | undefined) : undefined

  return {
    Widget: WIDGETS[question.type],
    code: code || null,
  }
}

export function useStoryQuestion({ question }: { question: Question }) {
  return getQuestionContent(question)
}
