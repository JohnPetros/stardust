import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { userModel } from '../profile/user-model'
import { starModel } from '../space/star-model'

export const storyAttemptModel = pgTable(
  'story_attempts',
  {
    id: uuid('id').notNull().default(sql`gen_random_uuid()`),
    userId: text('user_id').notNull(),
    starId: uuid('star_id').notNull(),
    continuationPosition: integer('continuation_position').notNull().default(0),
    livesCount: integer('lives_count').notNull().default(10),
    approvedAnswers: jsonb('approved_answers').notNull().default(sql`'[]'::jsonb`),
    incorrectQuestionPositions: jsonb('incorrect_question_positions')
      .notNull()
      .default(sql`'[]'::jsonb`),
    blockDrafts: jsonb('block_drafts').notNull().default(sql`'{}'::jsonb`),
    version: integer('version').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    primaryKey({ columns: [table.id], name: 'story_attempts_pkey' }),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [userModel.id],
      name: 'story_attempts_user_id_fkey',
    })
      .onUpdate('no action')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.starId],
      foreignColumns: [starModel.id],
      name: 'story_attempts_star_id_fkey',
    })
      .onUpdate('no action')
      .onDelete('cascade'),
    unique('story_attempts_user_id_star_id_key').on(table.userId, table.starId),
    check('story_attempts_continuation_position_check', sql`continuation_position >= 0`),
    check('story_attempts_lives_count_check', sql`lives_count BETWEEN 0 AND 10`),
  ],
)
