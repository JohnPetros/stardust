import { z } from 'zod'

import { emailSchema, passwordSchema } from '../../global/schemas'

export const openBackofficeSessionSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})
