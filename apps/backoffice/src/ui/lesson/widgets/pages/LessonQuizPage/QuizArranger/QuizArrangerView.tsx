import type { QuestionType } from '@stardust/core/lesson/types'
import type { Question } from '@stardust/core/lesson/abstracts'

import { Icon } from '@/ui/global/widgets/components/Icon'
import { SortableList } from '@/ui/global/widgets/components/SortableList'
import { Button } from '@/ui/shadcn/components/button'
import { cn } from '@/ui/shadcn/utils'
import { ConfirmDialog } from '@/ui/global/widgets/components/ConfirmDialog'
import type { SortableItem } from '@/ui/global/widgets/components/SortableList/types'

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  selection: 'Seleção',
  open: 'Aberta',
  checkbox: 'Checkbox',
  'drag-and-drop-list': 'Ordenação',
  'drag-and-drop': 'Arrastar e soltar',
  'block-assembly': 'Montagem com blocos',
  'block-execution': 'Execução com blocos',
}

type Props = {
  questions: SortableItem<Question>[]
  selectedQuestionId: string
  onSelectQuestion: (questionId: string) => void
  onRemoveQuestion: (questionId: string) => void
  onDragEnd: (
    questions: SortableItem<Question>[],
    originQuestionId: string,
    targetQuestionId: string,
  ) => void
}

export const QuizArrangerView = ({
  questions,
  selectedQuestionId,
  onSelectQuestion,
  onRemoveQuestion,
  onDragEnd,
}: Props) => {
  return (
    <div className='space-y-2'>
      <p className='text-zinc-100'>
        Clique no tipo de questão para editá-lo ou defina a ordem em que as questões
        aparecem.
      </p>

      <SortableList.Container
        key={questions.map((question) => question.id).join()}
        items={questions}
        onDragEnd={onDragEnd}
      >
        {(items) =>
          items.map((item, position) => {
            const questionId = item.id
            const isSelected = questionId === selectedQuestionId
            const questionType = item.data.type
            return (
              <SortableList.Item key={item.id} id={item.id}>
                <ConfirmDialog
                  title='Remover questão'
                  description='Tem certeza que deseja remover a questão?'
                  onConfirm={() => onRemoveQuestion(questionId)}
                >
                  <Button
                    variant='ghost'
                    size='icon'
                    className={cn(
                      'opacity-0 pointer-events-none absolute right-6',
                      isSelected && 'opacity-100 pointer-events-auto',
                    )}
                  >
                    <Icon name='trash' />
                  </Button>
                </ConfirmDialog>
                <button
                  type='button'
                  onClick={() => onSelectQuestion(questionId)}
                  className={cn(
                    'flex h-10 w-full items-center rounded-md px-3 border border-zinc-700 bg-zinc-800',
                    'text-zinc-100',
                    isSelected && 'border-primary',
                  )}
                >
                  <span className='w-full'>{QUESTION_TYPE_LABELS[questionType]}</span>
                  <div className='flex items-center'>
                    <span>{position + 1}</span>
                  </div>
                </button>
              </SortableList.Item>
            )
          })
        }
      </SortableList.Container>
    </div>
  )
}
