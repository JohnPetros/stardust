import { sql } from 'drizzle-orm'
import {
  foreignKey,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { userModel } from '../profile/user-model'

export const backofficeSessionModel = pgTable(
  'backoffice_sessions',
  {
    id: uuid('id').notNull().default(sql`gen_random_uuid()`),
    codeHash: text('code_hash').notNull(),
    userId: varchar('user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`now()`),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    primaryKey({ columns: [table.id], name: 'backoffice_sessions_pkey' }),
    unique('backoffice_sessions_code_hash_key').on(table.codeHash),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [userModel.id],
      name: 'backoffice_sessions_user_id_fkey',
    })
      .onUpdate('no action')
      .onDelete('cascade'),
    index('backoffice_sessions_user_id_idx').using('btree', table.userId),
  ],
)
