import { sql } from 'drizzle-orm'
import { jsonb, pgTable, primaryKey, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'

// No foreign key on purpose: the record outlives the account and the star.
export const appliedPlanModel = pgTable(
  'backoffice_applied_plans',
  {
    id: uuid('id').notNull(),
    accountId: varchar('account_id').notNull(),
    operation: jsonb('operation').$type<StarRenameOperationDto>().notNull(),
    appliedAt: timestamp('applied_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`now()`),
  },
  (table) => [primaryKey({ columns: [table.id], name: 'backoffice_applied_plans_pkey' })],
)
