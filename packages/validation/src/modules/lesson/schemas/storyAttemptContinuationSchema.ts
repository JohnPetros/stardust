import { z } from 'zod'

import { integerSchema } from '../../global/schemas/integerSchema'

export const storyAttemptContinuationSchema = z.object({
  position: integerSchema
    .int('Posição de continuação deve ser um número inteiro')
    .min(1, 'Posição de continuação deve ser maior que zero'),
})
