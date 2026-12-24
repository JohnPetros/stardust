import NextImage from 'next/image'
import { MotionConfig, motion } from 'motion/react'

import type { TextBlockBlocks } from '@stardust/core/lesson/structures'

import { CodeSnippet } from '@/ui/global/widgets/components/CodeSnippet'
import { Mdx } from '@/ui/global/widgets/components/Mdx'
import { Speaker } from '@/ui/global/widgets/components/Speaker'
import { UserAvatar } from '@/ui/global/widgets/components/UserAvatar'
import { BlockExample } from './BlockExample'
import type { StoryTone } from './useStoryBlock'

const TONE_STYLES: Record<StoryTone, { bubble: string; label: string; muted: string }> = {
  panda: {
    bubble:
      'border-theme-story-panda-border bg-theme-story-panda-background text-theme-story-panda-text',
    label: 'text-theme-story-panda-emphasis',
    muted: 'text-theme-story-panda-muted',
  },
  info: {
    bubble:
      'border-theme-story-info-border bg-theme-story-info-background text-theme-story-info-text',
    label: 'text-theme-story-info-emphasis',
    muted: 'text-theme-story-info-muted',
  },
  warning: {
    bubble:
      'border-theme-story-warning-border bg-theme-story-warning-background text-theme-story-warning-text',
    label: 'text-theme-story-warning-emphasis',
    muted: 'text-theme-story-warning-muted',
  },
  student: {
    bubble:
      'border-theme-story-student-border bg-theme-story-student-background text-theme-story-student-text',
    label: 'text-theme-story-student-emphasis',
    muted: 'text-theme-story-student-muted',
  },
}

const LABEL_ICON_PATHS: Partial<Record<StoryTone, string>> = {
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v6M12 7.5v.01',
  warning: 'M12 3l10 18H2zM12 10v5M12 18v.01',
}

const ENTRANCE_TRANSITION = { duration: 0.5, delay: 0.15, ease: 'easeOut' } as const

const CONTENT_STYLES =
  'w-full min-w-0 [&_.prose]:max-w-none [&_.prose]:text-sm [&_.prose]:leading-normal [&_.prose]:text-inherit [&_.prose_p]:my-0 [&_.prose_p+p]:mt-3'

const SPEAKER_STYLES =
  '[&_button]:flex [&_button]:min-h-[44px] [&_button]:min-w-[44px] [&_button]:items-center [&_button]:justify-center lg:[&_button]:min-h-8 lg:[&_button]:min-w-8'

type Props = {
  tone: StoryTone
  label: string | null
  title: string | null
  content: string
  pictureUrl: string | null
  student: { name: string; image: string } | null
  isImage: boolean
  isCode: boolean
  isBlocks?: boolean
  blocks?: TextBlockBlocks | null
  isRunnable: boolean
  chunkIndex: number
  audioFile?: string
  isActive: boolean
}

type AvatarProps = Pick<Props, 'pictureUrl' | 'student' | 'isImage'>

const Avatar = ({ pictureUrl, student, isImage }: AvatarProps) => {
  if (student) {
    return <UserAvatar avatarName={student.name} avatarImage={student.image} size={64} />
  }

  if (pictureUrl && !isImage) {
    return (
      <NextImage
        src={pictureUrl}
        width={64}
        height={64}
        alt=''
        className='size-16 flex-none rounded-full object-cover'
      />
    )
  }

  return <span aria-hidden='true' className='size-16 flex-none' />
}

const Speech = ({
  tone,
  label,
  title,
  content,
  pictureUrl,
  student,
  isImage,
  isCode,
  isRunnable,
  chunkIndex,
  audioFile,
  isActive,
}: Props) => {
  const styles = TONE_STYLES[tone]
  const lessonCodeExplanation = { source: 'story' as const, chunkIndex }

  return (
    <motion.article
      data-tone={tone}
      className='flex w-full items-start gap-4'
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={ENTRANCE_TRANSITION}
    >
      <Avatar pictureUrl={pictureUrl} student={student} isImage={isImage} />

      {isCode ? (
        <div className='min-w-0 flex-1'>
          <CodeSnippet
            code={content}
            isRunnable={isRunnable}
            lessonCodeExplanation={lessonCodeExplanation}
          />
        </div>
      ) : (
        <div
          className={`flex min-w-0 flex-1 flex-col items-start gap-3 rounded-theme border p-[15px] ${styles.bubble}`}
        >
          {label && (
            <p
              className={`flex items-center gap-2 text-xs font-semibold ${styles.label}`}
            >
              <svg
                aria-hidden='true'
                viewBox='0 0 24 24'
                className='size-4 fill-none stroke-current stroke-2'
                strokeLinecap='round'
                strokeLinejoin='round'
              >
                <path d={LABEL_ICON_PATHS[tone]} />
              </svg>
              {label}
            </p>
          )}
          {title && <p className='text-base font-semibold leading-normal'>{title}</p>}
          {isImage && pictureUrl && (
            <NextImage
              src={pictureUrl}
              width={180}
              height={120}
              alt=''
              className='self-center rounded-theme'
            />
          )}
          <div className={CONTENT_STYLES}>
            <Mdx lessonCodeExplanation={lessonCodeExplanation}>{content}</Mdx>
          </div>
          {audioFile && (
            <div className={`${styles.muted} ${SPEAKER_STYLES}`}>
              <Speaker fileName={audioFile} isActive={isActive} />
            </div>
          )}
        </div>
      )}
    </motion.article>
  )
}

export const StoryBlockView = ({ isBlocks, blocks, ...props }: Props) => {
  return (
    <MotionConfig reducedMotion='user'>
      {isBlocks && blocks ? (
        // The description speaks first; the example follows at the width of the history.
        <div className='flex w-full flex-col gap-4 lg:gap-6'>
          <Speech {...props} />
          <BlockExample blocks={blocks} />
        </div>
      ) : (
        <Speech {...props} />
      )}
    </MotionConfig>
  )
}
