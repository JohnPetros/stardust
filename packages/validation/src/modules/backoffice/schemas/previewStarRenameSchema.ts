import { z } from 'zod'

import { idSchema, nameSchema, stringSchema } from '../../global/schemas'

const UNKNOWN_FIELD_MESSAGE = 'Campo não permitido'

export const previewStarRenameSchema = z.union(
  [
    z
      .object({
        starId: idSchema,
        name: stringSchema.trim().pipe(nameSchema),
      })
      .strict(UNKNOWN_FIELD_MESSAGE),
    z
      .object({
        starId: idSchema,
        restoredPlanId: idSchema,
      })
      .strict(UNKNOWN_FIELD_MESSAGE),
  ],
  {
    errorMap: () => ({
      message: 'Informe a estrela e o nome novo ou o plano a ser restaurado',
    }),
  },
)
