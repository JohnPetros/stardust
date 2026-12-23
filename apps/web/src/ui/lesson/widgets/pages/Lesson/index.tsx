'use client'

import type { TextBlockDto } from '@stardust/core/global/entities/dtos'
import type { QuestionDto, StoryAttemptDto } from '@stardust/core/lesson/entities/dtos'

import { useToastContext } from '@/ui/global/contexts/ToastContext'
import { useCookieActions } from '@/ui/global/hooks/useCookieActions'
import { useNavigationProvider } from '@/ui/global/hooks/useNavigationProvider'
import { useRestContext } from '@/ui/global/hooks/useRestContext'
import { LessonPageView } from './LessonPageView'
import { useLessonPage } from './useLessonPage'

type LessonPageProps = {
  starId: string
  starName: string
  starNumber: number
  planet: { name: string; image: string; concept: string | null } | null
  questionsDto: QuestionDto[]
  textsBlocksDto: TextBlockDto[]
  storyAttemptDto: StoryAttemptDto
}

export const LessonPage = ({
  starId,
  starName,
  starNumber,
  planet,
  questionsDto,
  textsBlocksDto,
  storyAttemptDto,
}: LessonPageProps) => {
  const { lessonService, storageService } = useRestContext()
  const toast = useToastContext()
  const { goTo } = useNavigationProvider()
  const { setCookieAndRedirect } = useCookieActions()
  const lesson = useLessonPage({
    starId,
    questionsDto,
    textsBlocksDto,
    storyAttemptDto,
    lessonService,
    storageService,
    toast,
    goTo,
    setCookieAndRedirect,
  })

  return (
    <LessonPageView
      starName={starName}
      starNumber={starNumber}
      planet={planet}
      audioFiles={lesson.audioFiles}
      highlight={lesson.highlight}
      feedbackMessage={lesson.feedbackMessage}
      feedbackDetail={lesson.feedbackDetail}
      handleAttemptConflict={lesson.handleAttemptConflict}
      isQuestionCurrent={Boolean(lesson.currentItem?.question)}
      isTransitionVisible={lesson.isTransitionVisible}
      isEnergyDialogOpen={lesson.isEnergyDialogOpen}
      isRestarting={lesson.isRestarting}
      isCompleting={lesson.isCompleting}
      onContinue={lesson.handleContinue}
      onVerify={lesson.handleVerify}
      onRetry={lesson.handleRetry}
      onRestart={lesson.handleRestart}
      onLeave={lesson.handleLeave}
    />
  )
}
