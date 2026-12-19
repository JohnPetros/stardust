import type { RefObject } from 'react'

import { UserAnswer } from '@stardust/core/global/structures'
import type { TextBlock } from '@stardust/core/lesson/structures'

import { StoryBlock } from '../StoryBlock'
import { StoryHeading } from '../StoryHeading'
import { StoryLottie } from '../StoryLottie'
import { getSceneTransitionName } from '../useStoryViewTransition'
import { StudentAnswer } from './StudentAnswer'
import type { StoryHistoryEntry } from './useStoryHistory'

const FADE_STYLES =
  'top-0 z-10 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-[72px] after:bg-gradient-to-b after:from-theme-background after:to-transparent lg:after:h-28'

// Beside a highlight the history has no title, so the fade comes from the column itself.
const UNTITLED_FADE_STYLES =
  'pointer-events-none sticky top-0 z-10 -mb-14 h-14 flex-none bg-gradient-to-b from-theme-background to-transparent lg:-mb-28 lg:h-28'

type Props = {
  hasHeading: boolean
  starName: string
  starNumber: number
  entries: StoryHistoryEntry[]
  audioFiles: Record<string, boolean>
  student: { name: string; image: string } | null
  endRef: RefObject<HTMLDivElement | null>
  topRef: RefObject<HTMLDivElement | null>
  isScrolled: boolean
}

function getAudioFile(textBlock: TextBlock, audioFiles: Record<string, boolean>) {
  const fileName = textBlock.audio?.fileName.value

  return fileName && audioFiles[fileName] ? fileName : undefined
}

export const StoryHistoryView = ({
  hasHeading,
  starName,
  starNumber,
  entries,
  audioFiles,
  student,
  endRef,
  topRef,
  isScrolled,
}: Props) => {
  // The fade and the mobile sticky title belong to a plain block closing the history:
  // over a current question they would cover its stem.
  const isCurrentListed = entries.some((entry) => entry.isCurrent)
  // The fade only shows when blocks are going out under the title.
  const headingStyles = isCurrentListed
    ? `sticky ${isScrolled ? FADE_STYLES : 'top-0 z-10'}`
    : 'lg:sticky lg:top-0 lg:z-10'

  return (
    <div className='contents'>
      <div ref={topRef} aria-hidden='true' className='-mb-px h-px flex-none' />
      {!hasHeading && isScrolled && (
        <div aria-hidden='true' className={UNTITLED_FADE_STYLES} />
      )}
      {hasHeading && (
        <StoryHeading
          starName={starName}
          starNumber={starNumber}
          className={headingStyles}
        />
      )}

      <div className='mx-auto flex w-full max-w-[720px] flex-none flex-col gap-4 px-4 lg:gap-6 lg:px-0'>
        {entries.map(({ position, textBlock, question, answer, isCurrent }) =>
          question ? (
            <StudentAnswer
              key={position}
              question={question}
              answer={answer ?? UserAnswer.create()}
              student={student}
            />
          ) : textBlock?.isLottie.isTrue ? (
            <StoryLottie
              key={position}
              textBlock={textBlock}
              transitionName={getSceneTransitionName(position)}
            />
          ) : (
            textBlock && (
              <StoryBlock
                key={position}
                textBlock={textBlock}
                audioFile={getAudioFile(textBlock, audioFiles)}
                isActive={isCurrent}
              />
            )
          ),
        )}
        <div ref={endRef} className='scroll-mt-4 lg:scroll-mt-24' />
      </div>
    </div>
  )
}
