import { useQuizContext } from '@/ui/global/hooks/useQuizContext'
import { BlockQuestionSummaryView } from './BlockQuestionSummaryView'

export const BlockQuestionSummary = () => {
  const { selectedQuestion } = useQuizContext()
  const question = selectedQuestion?.data.dto

  if (question?.type !== 'block-assembly' && question?.type !== 'block-execution') {
    return null
  }

  return <BlockQuestionSummaryView question={question} />
}
