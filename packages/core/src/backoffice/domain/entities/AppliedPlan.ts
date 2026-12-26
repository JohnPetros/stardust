import { Entity } from '#global/domain/abstracts/Entity'
import { Id } from '#global/domain/structures/Id'
import { StarLabel } from '#space/domain/structures/StarLabel'
import type { AppliedPlanDto, StarRenameOperationDto } from './dtos'

type AppliedPlanProps = {
  accountId: Id
  operation: StarRenameOperationDto
  appliedAt: Date
}

export class AppliedPlan extends Entity<AppliedPlanProps> {
  private constructor(props: AppliedPlanProps, id?: string) {
    super(props, id)
  }

  static create(dto: AppliedPlanDto): AppliedPlan {
    return new AppliedPlan(
      {
        accountId: Id.create(dto.accountId),
        operation: dto.operation,
        appliedAt: dto.appliedAt,
      },
      dto.id,
    )
  }

  get accountId(): Id {
    return this.props.accountId
  }

  get operation(): StarRenameOperationDto {
    return this.props.operation
  }

  get previousLabel(): StarLabel {
    return StarLabel.create(this.operation.current)
  }

  get appliedAt(): Date {
    return this.props.appliedAt
  }

  get dto(): AppliedPlanDto {
    return {
      id: this.id.value,
      accountId: this.accountId.value,
      operation: this.operation,
      appliedAt: this.appliedAt,
    }
  }
}
