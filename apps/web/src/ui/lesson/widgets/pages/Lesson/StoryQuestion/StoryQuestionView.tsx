import type { ComponentType } from 'react'

import type { Question } from '@stardust/core/lesson/abstracts'

import { CodeSnippet } from '@/ui/global/widgets/components/CodeSnippet'
import { StoryBlock } from '../StoryBlock'
import type { QuestionWidgetProps } from './useStoryQuestion'

type Props = Pick<QuestionWidgetProps, 'onVerify' | 'onAttemptConflict'> & {
  question: Question
  code: string | null
  Widget: ComponentType<QuestionWidgetProps>
}

export const StoryQuestionView = ({
  question,
  code,
  Widget,
  onVerify,
  onAttemptConflict,
}: Props) => {
  // A block activity takes the whole stage; the other questions keep the reading width.
  const widthStyles = question.type.startsWith('block-')
    ? 'max-w-[1440px] lg:px-10'
    : 'max-w-[720px] lg:px-0'

  return (
    <section
      aria-label='Questão'
      className={`mx-auto flex w-full flex-col gap-5 px-4 pb-4 lg:pb-6 ${widthStyles}`}
    >
      <StoryBlock question={question} />
      {code && (
        <CodeSnippet
          code={code}
          isRunnable={false}
          lessonCodeExplanation={{ source: 'quiz' }}
        />
      )}
      <Widget
        question={question}
        onVerify={onVerify}
        onAttemptConflict={onAttemptConflict}
      />
    </section>
  )
}
