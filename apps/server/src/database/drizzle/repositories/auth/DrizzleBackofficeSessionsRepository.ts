import { eq } from 'drizzle-orm'
import type { BackofficeSession } from '@stardust/core/auth/entities'
import type { BackofficeSessionsRepository } from '@stardust/core/auth/interfaces'
import { AuthError } from '@stardust/core/global/errors'
import type { Id, Text } from '@stardust/core/global/structures'

import { DrizzleRepository } from '../../DrizzleRepository'
import { backofficeSessionModel } from '../../models/auth/backoffice-session-model'
import { DrizzleBackofficeSessionMapper } from '../../mappers/auth'

export class DrizzleBackofficeSessionsRepository
  extends DrizzleRepository
  implements BackofficeSessionsRepository
{
  private authorizeAdmin(): void {
    if (this.access.kind !== 'god') throw new AuthError('Conta não autorizada')
  }

  // The only public read: it runs before the account is known.
  async findByHash(codeHash: Text): Promise<BackofficeSession | null> {
    return this.findOneResult(
      async () =>
        this.database
          .select()
          .from(backofficeSessionModel)
          .where(eq(backofficeSessionModel.codeHash, codeHash.value))
          .limit(1),
      DrizzleBackofficeSessionMapper.toEntity,
    )
  }

  async add(session: BackofficeSession): Promise<void> {
    this.authorizeAdmin()
    await this.executeQuery(async () => {
      await this.database
        .insert(backofficeSessionModel)
        .values(DrizzleBackofficeSessionMapper.toDrizzle(session))
    })
  }

  async revoke(sessionId: Id, revokedAt: Date): Promise<void> {
    this.authorizeAdmin()
    await this.executeQuery(async () => {
      await this.database
        .update(backofficeSessionModel)
        .set({ revokedAt })
        .where(eq(backofficeSessionModel.id, sessionId.value))
    })
  }
}
