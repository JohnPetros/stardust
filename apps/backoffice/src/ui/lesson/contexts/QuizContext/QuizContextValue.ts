import type { QuestionType } from '@stardust/core/lesson/types'
import type { Question } from '@stardust/core/lesson/abstracts'

import type { SortableItem } from '@/ui/global/widgets/components/SortableList/types'

export type AddableQuestionType = Exclude<
  QuestionType,
  'block-assembly' | 'block-execution'
>

export type QuizContextValue = {
  questions: SortableItem<Question>[]
  selectedQuestion: SortableItem<Question> | null
  selectQuestion: (questionId: string) => void
  addQuestion: (questionType: AddableQuestionType) => void
  replaceSelectedQuestion: (question: Question) => void
  removeQuestion: (questionId: string) => void
  reorderQuestions: (
    questions: SortableItem<Question>[],
    originQuestionId: string,
    targetQuestionId: string,
  ) => void
}
