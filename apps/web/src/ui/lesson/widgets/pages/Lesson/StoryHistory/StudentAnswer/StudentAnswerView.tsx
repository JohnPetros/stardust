import type { UserAnswer } from '@stardust/core/global/structures'
import type { Question } from '@stardust/core/lesson/abstracts'

import { CodeSnippet } from '@/ui/global/widgets/components/CodeSnippet'
import { Mdx } from '@/ui/global/widgets/components/Mdx'
import { UserAvatar } from '@/ui/global/widgets/components/UserAvatar'
import { StoryBlock } from '../../StoryBlock'
import { getQuestionContent } from '../../StoryQuestion/useStoryQuestion'

const STEM_STYLES =
  'min-w-0 text-theme-story-student-muted [&_.prose]:max-w-none [&_.prose]:text-sm [&_.prose]:leading-normal [&_.prose]:text-inherit [&_.prose_p]:my-0'

type Props = {
  question: Question
  answer: UserAnswer
  student?: { name: string; image: string } | null
}

export const StudentAnswerView = ({ question, answer, student }: Props) => {
  const { Widget, code } = getQuestionContent(question)

  // A block answer is consulted as the stem followed by the approved assembly.
  if (question.type.startsWith('block-')) {
    return (
      <div className='flex w-full flex-col gap-4 lg:gap-6'>
        <StoryBlock question={question} />
        <Widget question={question} isReadOnly answer={answer} />
      </div>
    )
  }

  return (
    <article className='flex w-full items-start gap-4'>
      {student ? (
        <UserAvatar avatarName={student.name} avatarImage={student.image} size={64} />
      ) : (
        <span aria-hidden='true' className='size-16 flex-none' />
      )}

      <div className='flex min-w-0 flex-1 flex-col gap-3 rounded-theme border border-theme-story-student-border bg-theme-story-student-background p-[15px]'>
        <p className='flex items-center gap-2 text-xs font-semibold text-theme-story-student-emphasis'>
          <svg
            aria-hidden='true'
            viewBox='0 0 24 24'
            className='size-4 fill-none stroke-current stroke-2'
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <path d='M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.5l3 3 5-6' />
          </svg>
          Você respondeu
        </p>
        <div className={STEM_STYLES}>
          <Mdx>{question.stem.value}</Mdx>
        </div>
        {code && (
          <CodeSnippet
            code={code}
            isRunnable={false}
            lessonCodeExplanation={{ source: 'quiz' }}
          />
        )}
        <Widget question={question} isReadOnly answer={answer} />
      </div>
    </article>
  )
}
