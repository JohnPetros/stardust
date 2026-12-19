import type { TextBlockAudioDto } from '#global/domain/entities/dtos/TextBlockAudioDto'
import type { TextBlockLottieDto } from '#global/domain/entities/dtos/TextBlockLottieDto'

export type TextBlockDto = {
  type: string
  content: string
  title?: string
  picture?: string
  isRunnable?: boolean
  audio?: TextBlockAudioDto
  lottie?: TextBlockLottieDto
}
