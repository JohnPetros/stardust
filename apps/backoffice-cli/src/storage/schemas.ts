import { z } from 'zod'

import { idSchema } from '@stardust/validation/global/schemas'

import type { StoredCopy, StoredPlan, StoredSession } from '@/types'

const environmentSchema = z.enum(['staging', 'production', 'local'])

const starLabelSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(1),
})

const storedSessionSchema: z.ZodType<StoredSession> = z.object({
  code: z.string().regex(/^[\x21-\x7e]+$/),
  email: z.string().email(),
  accountId: z.string().min(1),
  expiresAt: z.string().datetime({ offset: true }),
})

export const storedSessionsSchema = z.object({
  staging: storedSessionSchema.optional(),
  production: storedSessionSchema.optional(),
  local: storedSessionSchema.optional(),
})

export const storedPlanSchema: z.ZodType<StoredPlan> = z.object({
  id: idSchema,
  environment: environmentSchema,
  operation: z.object({
    type: z.literal('star-rename'),
    starId: idSchema,
    current: starLabelSchema,
    next: starLabelSchema,
    restoredPlanId: idSchema.optional(),
  }),
  isPasswordRequired: z.boolean(),
  status: z.enum(['pending', 'applied', 'unknown']),
  createdAt: z.string(),
  appliedAt: z.string().optional(),
})

export const storedCopySchema: z.ZodType<StoredCopy> = z.object({
  id: idSchema,
  environment: environmentSchema,
  starId: idSchema,
  label: starLabelSchema,
  status: z.enum(['unconfirmed', 'saved']),
  createdAt: z.string(),
})

/** Plan, copy and star IDs must be UUIDs, which also keeps paths inside their folder. */
export function isUuid(value: string): boolean {
  return idSchema.safeParse(value).success
}
