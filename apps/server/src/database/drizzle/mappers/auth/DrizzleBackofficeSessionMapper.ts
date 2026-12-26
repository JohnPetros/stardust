import { BackofficeSession } from '@stardust/core/auth/entities'
import type {
  DrizzleBackofficeSession,
  DrizzleInsertBackofficeSession,
} from '../../types/entities/auth'

export class DrizzleBackofficeSessionMapper {
  static toEntity(row: DrizzleBackofficeSession): BackofficeSession {
    return BackofficeSession.create({
      id: row.id,
      codeHash: row.codeHash,
      accountId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      revokedAt: row.revokedAt ?? undefined,
    })
  }

  static toDrizzle(session: BackofficeSession): DrizzleInsertBackofficeSession {
    return {
      id: session.id.value,
      codeHash: session.codeHash.value,
      userId: session.accountId.value,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      revokedAt: session.revokedAt ?? null,
    }
  }
}
