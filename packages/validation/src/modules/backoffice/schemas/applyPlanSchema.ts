import { z } from 'zod'

import { emailSchema, idSchema, passwordSchema, stringSchema } from '../../global/schemas'

const starLabelSchema = z.object({
  name: stringSchema.min(1, 'O nome da estrela é obrigatório'),
  slug: stringSchema.min(1, 'O link da estrela é obrigatório'),
})

export const applyPlanSchema = z.object({
  operation: z.object({
    type: z.literal('star-rename', {
      errorMap: () => ({ message: 'Tipo de operação inválido' }),
    }),
    starId: idSchema,
    current: starLabelSchema,
    next: starLabelSchema,
    restoredPlanId: idSchema.optional(),
  }),
  credentials: z
    .object({
      email: emailSchema,
      password: passwordSchema,
    })
    .optional(),
})
