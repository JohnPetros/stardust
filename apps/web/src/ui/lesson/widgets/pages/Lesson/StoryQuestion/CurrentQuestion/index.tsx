'use client'

import { StoryQuestionView } from '../StoryQuestionView'
import { type QuestionWidgetProps, useStoryQuestion } from '../useStoryQuestion'

type Props = Pick<QuestionWidgetProps, 'question' | 'onVerify' | 'onAttemptConflict'>

export const CurrentQuestion = ({ question, ...handlers }: Props) => {
  const { Widget, code } = useStoryQuestion({ question })

  return (
    <StoryQuestionView {...handlers} question={question} code={code} Widget={Widget} />
  )
}
