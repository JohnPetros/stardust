import type { Id } from '#global/domain/structures/Id'
import type { Text } from '#global/domain/structures/Text'
import type { BackofficeSession } from '../domain/entities/BackofficeSession'

export interface BackofficeSessionsRepository {
  findByHash(codeHash: Text): Promise<BackofficeSession | null>
  add(session: BackofficeSession): Promise<void>
  revoke(sessionId: Id, revokedAt: Date): Promise<void>
}
