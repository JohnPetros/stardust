import type { TextBlockAudioDto } from './TextBlockAudioDto'
import type { TextBlockBlocksDto } from './TextBlockBlocksDto'
import type { TextBlockLottieDto } from './TextBlockLottieDto'

export type TextBlockDto = {
  type: string
  content: string
  title?: string
  picture?: string
  isRunnable?: boolean
  audio?: TextBlockAudioDto
  lottie?: TextBlockLottieDto
  blocks?: TextBlockBlocksDto
}
