import type { StarRenamePreviewDto } from '@stardust/core/backoffice/interfaces'
import type { TerminalEnvironment } from '@stardust/core/global/interfaces'
import { Id } from '@stardust/core/global/structures'

import type { StoredPlan } from '@/types'
import { PrivateRecords } from './PrivateFile'
import { storedPlanSchema } from './schemas'

export class PlansStorage {
  private readonly records: PrivateRecords<StoredPlan>

  constructor(homeDirectory: string) {
    this.records = new PrivateRecords(homeDirectory, 'plans', storedPlanSchema)
  }

  /** A new pending plan, with its own ID, for what the Server previewed. */
  static createPlan(
    environment: TerminalEnvironment,
    preview: StarRenamePreviewDto,
  ): StoredPlan {
    return {
      id: Id.create().value,
      environment,
      operation: preview.operation,
      isPasswordRequired: preview.isPasswordRequired,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
  }

  async find(planId: string): Promise<StoredPlan | null> {
    return await this.records.find(planId)
  }

  async list(environment: TerminalEnvironment): Promise<StoredPlan[]> {
    return await this.records.list(environment)
  }

  async save(plan: StoredPlan): Promise<string> {
    return await this.records.save(plan)
  }
}
