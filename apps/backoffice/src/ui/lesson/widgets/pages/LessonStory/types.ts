import type { TextBlockDto } from '@stardust/core/global/entities/dtos'

export type SupportedTextBlockType =
  | 'default'
  | 'user'
  | 'alert'
  | 'quote'
  | 'code'
  | 'image'
  | 'lottie'

export type AddableTextBlockType = Exclude<SupportedTextBlockType, 'lottie'>

export type TextBlockEditorItem = TextBlockDto & {
  id: string
  type: SupportedTextBlockType
}
