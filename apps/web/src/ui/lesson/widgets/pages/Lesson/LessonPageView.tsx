import type { TextBlock } from '@stardust/core/lesson/structures'

import { PageTransitionAnimation } from '@/ui/global/widgets/components/PageTransitionAnimation'
import { EnergyDepletedDialog } from './EnergyDepletedDialog'
import { LessonHeader } from './LessonHeader'
import { StoryFooter } from './StoryFooter'
import { StoryHeading } from './StoryHeading'
import { StoryHighlight } from './StoryHighlight'
import { StoryHistory } from './StoryHistory'
import { StoryQuestion } from './StoryQuestion'

type Props = {
  starName: string
  starNumber: number
  planet: { name: string; image: string; concept: string | null } | null
  audioFiles: Record<string, boolean>
  highlight: { key: string; transitionName: string; textBlock: TextBlock } | null
  feedbackMessage: string
  feedbackDetail?: string | null
  handleAttemptConflict?: () => Promise<void>
  isQuestionCurrent: boolean
  isTransitionVisible: boolean
  isEnergyDialogOpen: boolean
  isRestarting: boolean
  isCompleting: boolean
  onContinue: () => void
  onVerify: () => void
  onRetry: () => void
  onRestart: () => void
  onLeave: () => void
}

const STAGE_STYLES =
  'flex min-h-0 flex-1 flex-col bg-[linear-gradient(180deg,var(--theme-background),color-mix(in_srgb,var(--theme-surface)_45%,var(--theme-background)))]'

type QuestionSlotProps = {
  onVerify: () => void
  onConflict?: () => Promise<void>
}

const QuestionSlot = ({ onVerify, onConflict }: QuestionSlotProps) => (
  <div className='min-h-full flex-none lg:min-h-[calc(100%-6rem)]'>
    <StoryQuestion onVerify={onVerify} onAttemptConflict={onConflict} />
  </div>
)

export const LessonPageView = ({
  starName,
  starNumber,
  planet,
  audioFiles,
  highlight,
  feedbackMessage,
  feedbackDetail,
  handleAttemptConflict,
  isQuestionCurrent,
  isTransitionVisible,
  isEnergyDialogOpen,
  isRestarting,
  isCompleting,
  onContinue,
  onVerify,
  onRetry,
  onRestart,
  onLeave,
}: Props) => {
  return (
    <>
      <PageTransitionAnimation isVisible={isTransitionVisible} />
      <div className='flex h-dvh flex-col overflow-hidden bg-theme-background'>
        <LessonHeader
          planet={planet}
          isBusy={isRestarting || isCompleting}
          onLeave={onLeave}
          onRestart={onRestart}
        />

        <main tabIndex={-1} className={STAGE_STYLES}>
          {/* The highlight splits the stage, so the title spans both columns. */}
          {highlight && (
            <StoryHeading
              starName={starName}
              starNumber={starNumber}
              className='max-lg:sr-only'
            />
          )}
          <div
            className={`flex min-h-0 flex-1 flex-col ${highlight ? 'lg:flex-row-reverse lg:justify-end lg:gap-[30px] lg:px-10' : ''}`}
          >
            {highlight && (
              <StoryHighlight
                key={highlight.key}
                textBlock={highlight.textBlock}
                transitionName={highlight.transitionName}
              />
            )}
            <div
              className={`flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden ${highlight ? 'lg:w-[578px] lg:flex-none lg:pr-3' : ''}`}
            >
              <StoryHistory
                hasHeading={!highlight}
                starName={starName}
                starNumber={starNumber}
                audioFiles={audioFiles}
              />
              {isQuestionCurrent && (
                <QuestionSlot onVerify={onVerify} onConflict={handleAttemptConflict} />
              )}
            </div>
          </div>
        </main>

        <p role='status' aria-live='polite' className='sr-only'>
          {feedbackMessage}
        </p>
        <StoryFooter
          onContinue={onContinue}
          onVerify={onVerify}
          onRetry={onRetry}
          isBusy={isCompleting}
          feedbackDetail={feedbackDetail}
        />
      </div>
      <EnergyDepletedDialog
        isOpen={isEnergyDialogOpen}
        isRestarting={isRestarting}
        onRestart={onRestart}
        onLeave={onLeave}
      />
    </>
  )
}
