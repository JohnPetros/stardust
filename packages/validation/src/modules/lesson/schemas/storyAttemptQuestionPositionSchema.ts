import { z } from 'zod'

import { integerSchema } from '../../global/schemas/integerSchema'

export const storyAttemptQuestionPositionSchema = z.object({
  questionPosition: integerSchema.int('Posição da questão deve ser um número inteiro'),
})
