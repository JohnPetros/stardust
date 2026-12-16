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
  highlight: { textBlock: TextBlock; audioFile?: string } | null
  feedbackMessage: string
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

// The history loses its title beside a highlight, so the column draws the top fade.
const HIGHLIGHT_FADE_STYLES =
  'pointer-events-none sticky top-0 z-10 -mb-14 h-14 flex-none bg-gradient-to-b from-theme-background to-transparent lg:-mb-28 lg:h-28'

export const LessonPageView = ({
  starName,
  starNumber,
  planet,
  audioFiles,
  highlight,
  feedbackMessage,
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
                textBlock={highlight.textBlock}
                audioFile={highlight.audioFile}
              />
            )}
            <div
              className={`flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden ${highlight ? 'lg:w-[578px] lg:flex-none lg:pr-3' : ''}`}
            >
              {highlight && <div aria-hidden='true' className={HIGHLIGHT_FADE_STYLES} />}
              <StoryHistory
                hasHeading={!highlight}
                starName={starName}
                starNumber={starNumber}
                audioFiles={audioFiles}
              />
              {isQuestionCurrent && (
                <div className='min-h-full flex-none lg:min-h-[calc(100%-6rem)]'>
                  <StoryQuestion />
                </div>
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
