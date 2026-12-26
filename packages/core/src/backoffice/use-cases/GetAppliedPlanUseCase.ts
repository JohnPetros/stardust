import { Id } from '#global/domain/structures/Id'
import type { UseCase } from '#global/interfaces/UseCase'
import type { AppliedPlansRepository } from '../interfaces'

type Request = {
  planId: string
}

type Response = Promise<{
  isApplied: boolean
  appliedAt: string | null
}>

export class GetAppliedPlanUseCase implements UseCase<Request, Response> {
  constructor(private readonly appliedPlansRepository: AppliedPlansRepository) {}

  async execute({ planId }: Request): Response {
    const plan = await this.appliedPlansRepository.findById(Id.create(planId))

    return {
      isApplied: plan !== null,
      appliedAt: plan?.appliedAt.toISOString() ?? null,
    }
  }
}
