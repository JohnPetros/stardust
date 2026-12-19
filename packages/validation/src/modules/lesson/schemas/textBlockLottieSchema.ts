import z from 'zod'

import { stringSchema } from '../../global/schemas'

const FILE_NAME_PATTERN = /^[a-z0-9-]+\.json$/

export const textBlockLottieSchema = z.object({
  fileName: stringSchema.regex(
    FILE_NAME_PATTERN,
    'Arquivo do Lottie deve ser um nome de arquivo .json válido',
  ),
  caption: z
    .string()
    .refine(
      (caption) => caption.trim().length > 0,
      'Legenda do Lottie não pode ser vazia',
    )
    .optional(),
  highlightedBlocksCount: z
    .number()
    .int('Blocos acompanhados deve ser um número inteiro')
    .min(0, 'Blocos acompanhados não pode ser negativo'),
})
