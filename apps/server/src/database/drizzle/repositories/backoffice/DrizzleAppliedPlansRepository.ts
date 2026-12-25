import { eq } from 'drizzle-orm'
import type { AppliedPlan } from '@stardust/core/backoffice/entities'
import type { AppliedPlansRepository } from '@stardust/core/backoffice/interfaces'
import { AuthError } from '@stardust/core/global/errors'
import { type Id, Logical } from '@stardust/core/global/structures'

import { DrizzleRepository } from '../../DrizzleRepository'
import { appliedPlanModel } from '../../models/backoffice/applied-plan-model'
import { DrizzleAppliedPlanMapper } from '../../mappers/backoffice'

export class DrizzleAppliedPlansRepository
  extends DrizzleRepository
  implements AppliedPlansRepository
{
  private authorizeAdmin(): void {
    if (this.access.kind !== 'god') throw new AuthError('Conta não autorizada')
  }

  async findById(planId: Id): Promise<AppliedPlan | null> {
    this.authorizeAdmin()
    return this.findOneResult(
      async () =>
        this.database
          .select()
          .from(appliedPlanModel)
          .where(eq(appliedPlanModel.id, planId.value))
          .limit(1),
      DrizzleAppliedPlanMapper.toEntity,
    )
  }

  async add(plan: AppliedPlan): Promise<Logical> {
    this.authorizeAdmin()
    return this.executeQuery(async () => {
      const rows = await this.database
        .insert(appliedPlanModel)
        .values(DrizzleAppliedPlanMapper.toDrizzle(plan))
        .onConflictDoNothing()
        .returning({ id: appliedPlanModel.id })

      return Logical.create(rows.length > 0)
    })
  }
}
