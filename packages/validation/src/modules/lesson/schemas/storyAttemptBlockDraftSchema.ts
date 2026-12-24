import { z } from 'zod'

import { blockAssemblySchema } from './blockAssemblySchema'

export const storyAttemptBlockDraftSchema = z.object({
  assembly: blockAssemblySchema,
})
