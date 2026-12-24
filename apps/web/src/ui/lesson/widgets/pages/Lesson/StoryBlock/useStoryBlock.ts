import type { Question } from '@stardust/core/lesson/abstracts'
import type { StorySequence, TextBlock } from '@stardust/core/lesson/structures'

export type StoryTone = 'panda' | 'info' | 'warning' | 'student'

// Types without a tone of their own (default, image, list, code) use the panda balloon.
const TONES: Partial<Record<TextBlock['type'], StoryTone>> = {
  user: 'student',
  quote: 'info',
  alert: 'warning',
}

// The other types (user, image, list, code) show no heading of their own.
const TITLED_TYPES: TextBlock['type'][] = ['default', 'quote', 'alert']

const LABELS: Partial<Record<StoryTone, string>> = {
  info: 'Informação',
  warning: 'Aviso',
}

type Context = {
  question?: Question
  sequence?: StorySequence | null
  student?: { name: string; image: string } | null
}

function getBlockExample(textBlock: TextBlock | null) {
  return {
    isBlocks: textBlock?.isBlocks.isTrue ?? false,
    blocks: textBlock?.blocks ?? null,
  }
}

export function useStoryBlock(
  textBlock: TextBlock | null,
  { question, sequence, student = null }: Context = {},
) {
  const tone = (textBlock && TONES[textBlock.type]) ?? 'panda'
  // Position among the text blocks, which keys the cache of the code explanation.
  const chunkIndex =
    sequence?.items
      .filter((item) => item.textBlock)
      .findIndex((item) => item.textBlock === textBlock) ?? 0

  return {
    content: textBlock?.content ?? question?.stem.value ?? '',
    picture: (textBlock ? textBlock.picture?.value : question?.picture.value) ?? null,
    student: tone === 'student' ? student : null,
    chunkIndex: Math.max(chunkIndex, 0),
    tone,
    label: LABELS[tone] ?? null,
    title:
      textBlock && TITLED_TYPES.includes(textBlock.type)
        ? (textBlock.title?.value ?? null)
        : null,
    isCode: textBlock?.type === 'code',
    ...getBlockExample(textBlock),
    isImage: textBlock?.type === 'image',
    isRunnable: textBlock?.isRunnable.isTrue ?? false,
    hasAudio: Boolean(textBlock?.canHaveAudio.isTrue && textBlock.audio?.isDone),
  }
}
