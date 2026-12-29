import { randomUUID } from 'node:crypto'
import { eq, inArray, sql, type SQL } from 'drizzle-orm'

import { OpenBackofficeSessionUseCase } from '@stardust/core/auth/use-cases'
import type { StarLabelDto } from '@stardust/core/space/structures/dtos'
import { HTTP_HEADERS } from '@stardust/core/global/constants'
import { AppError } from '@stardust/core/global/errors'
import { Id } from '@stardust/core/global/structures'

import { DrizzleClient, type DrizzleTransaction } from '@/database/drizzle/DrizzleClient'
import { DrizzleBackofficeSessionsRepository } from '@/database/drizzle/repositories/auth'
import {
  appliedPlanModel,
  backofficeSessionModel,
  starModel,
} from '@/database/drizzle/schema'
import { NodeCryptoApiKeySecretProvider } from '@/provision/auth'

const BLOCKED_WRITE_POLL_INTERVAL_MS = 20
const BLOCKED_WRITE_TIMEOUT_MS = 5000

export class BackofficeFixture {
  private readonly planIds = new Set<string>()
  private readonly accountIds = new Set<string>()
  private readonly secretProvider = new NodeCryptoApiKeySecretProvider()

  private get database() {
    return DrizzleClient.getInstance()
  }

  async openSession(accountId: string) {
    const repository = new DrizzleBackofficeSessionsRepository(this.database, {
      kind: 'god',
      accountId: Id.create(accountId),
    })
    const useCase = new OpenBackofficeSessionUseCase(repository, this.secretProvider)
    const { code } = await useCase.execute({ accountId })
    this.accountIds.add(accountId)
    const session = await this.findSessionByCode(code)
    if (!session) throw new AppError('The fixture session was not persisted')

    return { code, sessionId: session.id, header: this.getSessionHeader(code) }
  }

  getSessionHeader(code: string) {
    return { [HTTP_HEADERS.xBackofficeSession]: code }
  }

  hashCode(code: string): string {
    return this.secretProvider.hash(code)
  }

  async findSessions(accountId: string) {
    this.accountIds.add(accountId)
    return this.database
      .select()
      .from(backofficeSessionModel)
      .where(eq(backofficeSessionModel.userId, accountId))
  }

  async findSessionByCode(code: string) {
    const [session] = await this.database
      .select()
      .from(backofficeSessionModel)
      .where(eq(backofficeSessionModel.codeHash, this.hashCode(code)))

    return session
  }

  async changeSessionExpiration(sessionId: string, expiresAt: Date) {
    await this.database
      .update(backofficeSessionModel)
      .set({ expiresAt })
      .where(eq(backofficeSessionModel.id, sessionId))
  }

  async revokeSession(sessionId: string) {
    await this.database
      .update(backofficeSessionModel)
      .set({ revokedAt: new Date() })
      .where(eq(backofficeSessionModel.id, sessionId))
  }

  /** IDs created here, or tracked here, are the only plan records removed on cleanup. */
  createPlanId(): string {
    const planId = randomUUID()
    this.planIds.add(planId)
    return planId
  }

  async findAppliedPlan(planId: string) {
    const [plan] = await this.database
      .select()
      .from(appliedPlanModel)
      .where(eq(appliedPlanModel.id, planId))

    return plan
  }

  async findStarLabel(starId: string): Promise<StarLabelDto | undefined> {
    const [label] = await this.database
      .select({ name: starModel.name, slug: starModel.slug })
      .from(starModel)
      .where(eq(starModel.id, starId))

    return label
  }

  async changeStarLabel(
    starId: string,
    label: Partial<StarLabelDto>,
    database: DrizzleTransaction | typeof this.database = this.database,
  ) {
    await database.update(starModel).set(label).where(eq(starModel.id, starId))
  }

  /** How many accesses of the account Supabase Auth keeps open. */
  async countSupabaseAccesses(accountId: string): Promise<number> {
    const rows = await this.database.execute(
      sql`SELECT count(*)::integer AS count FROM auth.sessions WHERE user_id = ${accountId}::uuid`,
    )

    return Number(rows[0]?.count)
  }

  /**
   * Holds every write on the stars from another connection, lets the request reach its
   * write, makes the change and commits. The write then runs against the changed rows.
   */
  async changeWhileStarWritesAreHeld<Response>(
    send: () => PromiseLike<Response>,
    change: (transaction: DrizzleTransaction) => Promise<void>,
  ): Promise<Response> {
    const pending = await this.database.transaction(async (transaction) => {
      await transaction.execute(sql`LOCK TABLE public.stars IN SHARE MODE`)
      const response = Promise.resolve(send())
      await this.waitForHeldStarWrite()
      await change(transaction)

      // Wrapped so that the transaction commits without waiting for the response.
      return { response }
    })

    return pending.response
  }

  /**
   * Makes the change first and commits only once the request is waiting on it, so the
   * request cannot see the change when it checks, only when it writes.
   */
  async commitWhileStarWriteWaits<Response>(
    send: () => PromiseLike<Response>,
    change: (transaction: DrizzleTransaction) => Promise<void>,
  ): Promise<Response> {
    const pending = await this.database.transaction(async (transaction) => {
      await change(transaction)
      const response = Promise.resolve(send())
      await this.waitForWaitingTransaction()

      return { response }
    })

    return pending.response
  }

  async cleanup() {
    if (this.planIds.size) {
      await this.database
        .delete(appliedPlanModel)
        .where(inArray(appliedPlanModel.id, [...this.planIds]))
    }
    if (this.accountIds.size) {
      await this.database
        .delete(backofficeSessionModel)
        .where(inArray(backofficeSessionModel.userId, [...this.accountIds]))
    }
    this.planIds.clear()
    this.accountIds.clear()
  }

  private async waitForHeldStarWrite(): Promise<void> {
    await this.waitForLock(sql`relation = 'public.stars'::regclass`)
  }

  private async waitForWaitingTransaction(): Promise<void> {
    await this.waitForLock(sql`locktype = 'transactionid'`)
  }

  private async waitForLock(filter: SQL): Promise<void> {
    const deadline = Date.now() + BLOCKED_WRITE_TIMEOUT_MS
    while (Date.now() < deadline) {
      const rows = await this.database.execute(
        sql`SELECT count(*)::integer AS count FROM pg_locks WHERE ${filter} AND NOT granted`,
      )
      if (Number(rows[0]?.count) > 0) return
      await new Promise((resolve) => setTimeout(resolve, BLOCKED_WRITE_POLL_INTERVAL_MS))
    }

    throw new AppError('No write on the stars was held')
  }
}
