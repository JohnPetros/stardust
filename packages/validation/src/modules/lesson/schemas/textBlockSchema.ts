import z from 'zod'

import { booleanSchema, stringSchema } from '../../global/schemas'
import { textBlockAudioSchema } from './textBlockAudioSchema'
import { textBlockBlocksSchema } from './textBlockBlocksSchema'
import { textBlockLottieSchema } from './textBlockLottieSchema'

const TEXT_BLOCK_TYPES = [
  'default',
  'user',
  'alert',
  'quote',
  'code',
  'image',
  'lottie',
  'blocks',
] as const

const textBlockTypeSchema = z.enum(TEXT_BLOCK_TYPES)

export const textBlockSchema = z
  .object({
    type: textBlockTypeSchema,
    content: stringSchema,
    title: z.string().optional(),
    picture: z.string().optional(),
    isRunnable: booleanSchema.optional(),
    audio: textBlockAudioSchema.optional(),
    lottie: textBlockLottieSchema.optional(),
    blocks: textBlockBlocksSchema.optional(),
  })
  .superRefine((textBlock, context) => {
    const canHavePicture = ['default', 'alert', 'quote', 'image'].includes(textBlock.type)

    if (textBlock.type === 'image' && !textBlock.picture) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['picture'],
        message: 'picture é obrigatória em blocos image',
      })
    }

    if (!canHavePicture && textBlock.picture !== undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['picture'],
        message: 'picture só pode ser usada em blocos default, alert, quote e image',
      })
    }

    if (textBlock.type !== 'code' && textBlock.isRunnable !== undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['isRunnable'],
        message: 'isRunnable só pode ser usado em blocos code',
      })
    }
  })
  .superRefine((textBlock, context) => {
    const isLottie = textBlock.type === 'lottie'
    const addIssue = (field: string, message: string) =>
      context.addIssue({ code: z.ZodIssueCode.custom, path: [field], message })

    if (!isLottie && textBlock.lottie !== undefined) {
      addIssue('lottie', 'lottie só pode ser usado em blocos lottie')
    }

    if (isLottie && !textBlock.lottie) {
      addIssue('lottie', 'lottie é obrigatório em blocos lottie')
    }

    if (isLottie && !textBlock.content.trim()) {
      addIssue('content', 'Descrição do Lottie não pode ser vazia')
    }
  })
  .superRefine((textBlock, context) => {
    const isBlocks = textBlock.type === 'blocks'
    const addIssue = (field: string, message: string) =>
      context.addIssue({ code: z.ZodIssueCode.custom, path: [field], message })

    if (!isBlocks && textBlock.blocks !== undefined) {
      addIssue('blocks', 'blocks só pode ser usado em blocos blocks')
    }

    if (isBlocks && !textBlock.blocks) {
      addIssue('blocks', 'blocks é obrigatório em blocos blocks')
    }

    if (isBlocks && !textBlock.content.trim()) {
      addIssue('content', 'Descrição dos blocos não pode ser vazia')
    }

    if (isBlocks && textBlock.audio !== undefined) {
      addIssue('audio', 'audio não pode ser usado em blocos blocks')
    }
  })
