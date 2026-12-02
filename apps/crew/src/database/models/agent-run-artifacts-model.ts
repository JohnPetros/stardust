import { type InferSelectModel, sql } from 'drizzle-orm'
import {
  check,
  customType,
  index,
  integer,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

import { AgentRunsModel, crewSchema } from './agent-runs-model'

const MAX_ARTIFACT_BYTES = 20_971_520

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return 'bytea'
  },
})

export const agentRunArtifactKindEnum = crewSchema.enum('agent_run_artifact_kind', [
  'screenshot',
  'trace',
])

export const AgentRunArtifactsModel = crewSchema.table(
  'agent_run_artifacts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    runId: uuid('run_id')
      .notNull()
      .references(() => AgentRunsModel.id, { onDelete: 'cascade' }),
    kind: agentRunArtifactKindEnum('kind').notNull(),
    contentType: text('content_type').notNull(),
    bytes: integer('bytes').notNull(),
    sha256: text('sha256').notNull(),
    data: bytea('data').notNull(),
    createdAt: timestamp('created_at', {
      precision: 3,
      withTimezone: true,
      mode: 'date',
    })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('agent_run_artifacts_run_id_idx').on(table.runId),
    index('agent_run_artifacts_created_at_idx').on(table.createdAt),
    check(
      'agent_run_artifacts_content_type_check',
      sql`${table.contentType} in ('image/png', 'image/jpeg', 'application/zip')`,
    ),
    check(
      'agent_run_artifacts_bytes_check',
      sql`${table.bytes} > 0 and ${table.bytes} <= ${sql.raw(String(MAX_ARTIFACT_BYTES))}`,
    ),
  ],
)

export type AgentRunArtifact = InferSelectModel<typeof AgentRunArtifactsModel>
