import { Id } from '#global/domain/structures/Id'
import { Name } from '#global/domain/structures/Name'
import type { UseCase } from '#global/interfaces/UseCase'
import { StarChangedError } from '#space/domain/errors/StarChangedError'
import { StarLinkInUseError } from '#space/domain/errors/StarLinkInUseError'
import { StarNotFoundError } from '#space/domain/errors/StarNotFoundError'
import { StarLabel } from '#space/domain/structures/StarLabel'
import { StarRename } from '#space/domain/structures/StarRename'
import type { StarRenamesRepository } from '#space/interfaces/index'
import { AppliedPlan } from '../domain/entities/AppliedPlan'
import type { AppliedPlanDto, StarRenameOperationDto } from '../domain/entities/dtos'
import {
  AppliedPlanNotFoundError,
  PlanAlreadyAppliedError,
  PlanMismatchError,
} from '../domain/errors'
import type { AppliedPlansRepository } from '../interfaces'

type Request = {
  planId: string
  accountId: string
  operation: StarRenameOperationDto
}

type Response = Promise<AppliedPlanDto>

// Every step depends on the caller running it in one transaction: an error thrown after
// the plan is recorded has to undo that record.
export class ApplyStarRenameUseCase implements UseCase<Request, Response> {
  constructor(
    private readonly starRenamesRepository: StarRenamesRepository,
    private readonly appliedPlansRepository: AppliedPlansRepository,
  ) {}

  async execute({ planId, accountId, operation }: Request): Response {
    await this.starRenamesRepository.lock()

    const plan = await this.recordPlan(planId, accountId, operation)
    const starId = Id.create(operation.starId)
    const current = await this.findExpectedLabel(starId, operation)
    const rename = await this.createRename(starId, current, operation)

    if (rename.next.isEqualTo(StarLabel.create(operation.next)).isFalse) {
      throw new PlanMismatchError()
    }

    await this.replaceLabel(rename)

    return plan.dto
  }

  private async recordPlan(
    planId: string,
    accountId: string,
    operation: StarRenameOperationDto,
  ): Promise<AppliedPlan> {
    const plan = AppliedPlan.create({
      id: planId,
      accountId,
      operation,
      appliedAt: new Date(),
    })
    const isAdded = await this.appliedPlansRepository.add(plan)
    if (isAdded.isFalse) throw new PlanAlreadyAppliedError()

    return plan
  }

  private async findExpectedLabel(
    starId: Id,
    operation: StarRenameOperationDto,
  ): Promise<StarLabel> {
    const current = await this.starRenamesRepository.findCurrentLabel(starId)
    if (!current) throw new StarNotFoundError()

    if (current.isEqualTo(StarLabel.create(operation.current)).isFalse) {
      throw new StarChangedError()
    }

    return current
  }

  // The destination is calculated again, so the one sent with the plan is never trusted.
  private async createRename(
    starId: Id,
    current: StarLabel,
    { next, restoredPlanId }: StarRenameOperationDto,
  ): Promise<StarRename> {
    if (restoredPlanId === undefined) {
      return StarRename.toName(starId, current, Name.create(next.name))
    }

    const restoredPlan = await this.appliedPlansRepository.findById(
      Id.create(restoredPlanId),
    )

    if (restoredPlan?.operation.starId !== starId.value) {
      throw new AppliedPlanNotFoundError()
    }

    return StarRename.toPrevious(starId, current, restoredPlan.previousLabel)
  }

  private async replaceLabel(rename: StarRename): Promise<void> {
    const isSlugInUse = await this.starRenamesRepository.isSlugInUse(
      rename.next.slug,
      rename.starId,
    )
    if (isSlugInUse.isTrue) throw new StarLinkInUseError()

    const isReplaced = await this.starRenamesRepository.replaceLabel(rename)
    if (isReplaced.isFalse) throw new StarChangedError()
  }
}
