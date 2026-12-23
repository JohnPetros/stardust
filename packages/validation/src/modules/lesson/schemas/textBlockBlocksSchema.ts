import { z } from 'zod'

import { booleanSchema } from '../../global/schemas/booleanSchema'
import { blockAssemblySchema } from './blockAssemblySchema'

export const textBlockBlocksSchema = z.object({
  assembly: blockAssemblySchema,
  isRunnable: booleanSchema,
  inputs: z.array(z.string()).optional(),
})
