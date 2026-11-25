import { createHash } from 'node:crypto'

import { and, eq, lt } from 'drizzle-orm'

import type { CrewDatabase } from '@/database/drizzle'
import {
  type AgentRunArtifact,
  AgentRunArtifactsModel,
} from '@/database/models/agent-run-artifacts-model'

export type NewAgentRunArtifact = {
  runId: string
  kind: AgentRunArtifact['kind']
  contentType: string
  data: Buffer
}

export type AgentRunArtifactsRepository = {
  add(artifact: NewAgentRunArtifact): Promise<{ id: string; bytes: number }>
  findByRunAndId(runId: string, id: string): Promise<AgentRunArtifact | null>
  removeCreatedBefore(date: Date): Promise<number>
}

export class DrizzleAgentRunArtifactsRepository implements AgentRunArtifactsRepository {
  constructor(private readonly db: CrewDatabase['drizzle']) {}

  async add(artifact: NewAgentRunArtifact): Promise<{ id: string; bytes: number }> {
    const bytes = artifact.data.byteLength
    const sha256 = createHash('sha256').update(artifact.data).digest('hex')

    const [row] = await this.db
      .insert(AgentRunArtifactsModel)
      .values({
        runId: artifact.runId,
        kind: artifact.kind,
        contentType: artifact.contentType,
        bytes,
        sha256,
        data: artifact.data,
      })
      .returning({ id: AgentRunArtifactsModel.id })

    return { id: row.id, bytes }
  }

  async findByRunAndId(runId: string, id: string): Promise<AgentRunArtifact | null> {
    const [row] = await this.db
      .select()
      .from(AgentRunArtifactsModel)
      .where(
        and(eq(AgentRunArtifactsModel.runId, runId), eq(AgentRunArtifactsModel.id, id)),
      )
      .limit(1)

    return row ?? null
  }

  async removeCreatedBefore(date: Date): Promise<number> {
    const rows = await this.db
      .delete(AgentRunArtifactsModel)
      .where(lt(AgentRunArtifactsModel.createdAt, date))
      .returning({ id: AgentRunArtifactsModel.id })

    return rows.length
  }
}
