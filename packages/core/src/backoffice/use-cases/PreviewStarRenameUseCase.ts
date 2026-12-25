import { Id } from '#global/domain/structures/Id'
import { Name } from '#global/domain/structures/Name'
import type { UseCase } from '#global/interfaces/UseCase'
import { StarLinkInUseError } from '#space/domain/errors/StarLinkInUseError'
import { StarNotFoundError } from '#space/domain/errors/StarNotFoundError'
import type { StarLabel } from '#space/domain/structures/StarLabel'
import { StarRename } from '#space/domain/structures/StarRename'
import type { StarRenamesRepository } from '#space/interfaces/index'
import type { StarRenameOperationDto } from '../domain/entities/dtos'
import { AppliedPlanNotFoundError } from '../domain/errors'
import type { AppliedPlansRepository } from '../interfaces'

type Request = { starId: string } & (
  | { name: string; restoredPlanId?: never }
  | { restoredPlanId: string; name?: never }
)

type Response = Promise<StarRenameOperationDto>

export class PreviewStarRenameUseCase implements UseCase<Request, Response> {
  constructor(
    private readonly starRenamesRepository: StarRenamesRepository,
    private readonly appliedPlansRepository: AppliedPlansRepository,
  ) {}

  async execute(request: Request): Response {
    const starId = Id.create(request.starId)
    const current = await this.starRenamesRepository.findCurrentLabel(starId)
    if (!current) throw new StarNotFoundError()

    if (request.restoredPlanId === undefined) {
      const rename = StarRename.toName(starId, current, Name.create(request.name))
      await this.ensureSlugIsFree(rename)

      return { type: 'star-rename', ...rename.dto }
    }

    const restoredPlanId = Id.create(request.restoredPlanId)
    const rename = await this.createRestoreRename(starId, current, restoredPlanId)
    await this.ensureSlugIsFree(rename)

    return { type: 'star-rename', ...rename.dto, restoredPlanId: restoredPlanId.value }
  }

  private async createRestoreRename(
    starId: Id,
    current: StarLabel,
    restoredPlanId: Id,
  ): Promise<StarRename> {
    const restoredPlan = await this.appliedPlansRepository.findById(restoredPlanId)

    if (restoredPlan?.operation.starId !== starId.value) {
      throw new AppliedPlanNotFoundError()
    }

    return StarRename.toPrevious(starId, current, restoredPlan.previousLabel)
  }

  private async ensureSlugIsFree({ next, starId }: StarRename): Promise<void> {
    const isSlugInUse = await this.starRenamesRepository.isSlugInUse(next.slug, starId)
    if (isSlugInUse.isTrue) throw new StarLinkInUseError()
  }
}
