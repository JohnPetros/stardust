import type { ComponentType } from 'react'

import type { Question } from '@stardust/core/lesson/abstracts'

import { CodeSnippet } from '@/ui/global/widgets/components/CodeSnippet'
import { StoryBlock } from '../StoryBlock'
import type { QuestionWidgetProps } from './useStoryQuestion'

type Props = {
  question: Question
  code: string | null
  Widget: ComponentType<QuestionWidgetProps>
}

export const StoryQuestionView = ({ question, code, Widget }: Props) => {
  return (
    <section
      aria-label='Questão'
      className='mx-auto flex w-full max-w-[720px] flex-col gap-5 px-4 pb-4 lg:px-0 lg:pb-6'
    >
      <StoryBlock question={question} />
      {code && (
        <CodeSnippet
          code={code}
          isRunnable={false}
          lessonCodeExplanation={{ source: 'quiz' }}
        />
      )}
      <Widget question={question} />
    </section>
  )
}
