'use client'

import type { Question } from '@stardust/core/lesson/abstracts'

import { StoryQuestionView } from '../StoryQuestionView'
import { useStoryQuestion } from '../useStoryQuestion'

export const CurrentQuestion = ({ question }: { question: Question }) => {
  const { Widget, code } = useStoryQuestion({ question })

  return <StoryQuestionView question={question} code={code} Widget={Widget} />
}
