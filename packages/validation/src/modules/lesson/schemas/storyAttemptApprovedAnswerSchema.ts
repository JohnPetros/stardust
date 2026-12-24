import { z } from 'zod'

import { stringSchema } from '../../global/schemas/stringSchema'
import { blockAssemblySchema } from './blockAssemblySchema'
import { storyAttemptQuestionPositionSchema } from './storyAttemptQuestionPositionSchema'

const answerTextSchema = stringSchema.max(
  500,
  'Cada texto da resposta deve conter no máximo 500 caracteres',
)

const originalPositionSchema = z
  .number()
  .int('Posição original deve ser um número inteiro')
  .min(0, 'Posição original não pode ser negativa')

export const storyAttemptApprovedAnswerSchema = storyAttemptQuestionPositionSchema.extend(
  {
    answer: z.union(
      [
        answerTextSchema,
        z.array(answerTextSchema).max(50, 'Resposta deve conter no máximo 50 itens'),
        z
          .array(originalPositionSchema)
          .max(50, 'Resposta deve conter no máximo 50 itens'),
        z.object({ assembly: blockAssemblySchema }),
      ],
      { errorMap: () => ({ message: 'Resposta em formato inválido' }) },
    ),
  },
)
