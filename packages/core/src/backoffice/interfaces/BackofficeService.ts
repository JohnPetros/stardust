import type { Email } from '#global/domain/structures/Email'
import type { Id } from '#global/domain/structures/Id'
import type { Name } from '#global/domain/structures/Name'
import type { RestResponse } from '#global/responses/RestResponse'
import type { Password } from '#auth/domain/structures/Password'
import type { GalaxyTreeDto } from '#space/domain/entities/dtos/index'
import type { StarRenameOperationDto } from '../domain/entities/dtos'

export type OpenedSessionDto = {
  code: string
  accountId: string
  expiresAt: string
}

export type StarRenamePreviewDto = {
  operation: StarRenameOperationDto
  isPasswordRequired: boolean
}

export type PlanApplicationDto = {
  id: string
  operation: StarRenameOperationDto
  appliedAt: string
}

export type PlanStatusDto = {
  isApplied: boolean
  appliedAt: string | null
}

export type PlanCredentials = {
  email: Email
  password: Password
}

export interface BackofficeService {
  openSession(email: Email, password: Password): Promise<RestResponse<OpenedSessionDto>>
  closeSession(): Promise<RestResponse>
  fetchGalaxyTree(): Promise<RestResponse<GalaxyTreeDto[]>>
  previewStarRename(starId: Id, name: Name): Promise<RestResponse<StarRenamePreviewDto>>
  previewStarRestore(
    starId: Id,
    restoredPlanId: Id,
  ): Promise<RestResponse<StarRenamePreviewDto>>
  applyPlan(
    planId: Id,
    operation: StarRenameOperationDto,
    credentials?: PlanCredentials,
  ): Promise<RestResponse<PlanApplicationDto>>
  fetchPlan(planId: Id): Promise<RestResponse<PlanStatusDto>>
}
