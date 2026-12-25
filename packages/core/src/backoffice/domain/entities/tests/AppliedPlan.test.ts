import { AppliedPlan } from '../AppliedPlan'
import type { AppliedPlanDto } from '../dtos'
import { AppliedPlansFaker } from '../fakers/AppliedPlansFaker'

describe('AppliedPlan Entity', () => {
  const dto: AppliedPlanDto = {
    id: '11111111-1111-4111-8111-111111111111',
    accountId: '22222222-2222-4222-8222-222222222222',
    operation: {
      type: 'star-rename',
      starId: '33333333-3333-4333-8333-333333333333',
      current: { name: 'Laços', slug: 'lacos-trilha-anterior' },
      next: { name: 'Repetições', slug: 'repeticoes' },
    },
    appliedAt: new Date('2026-01-10T12:00:00.000Z'),
  }

  it('should be created from a dto and converted back to it', () => {
    const plan = AppliedPlan.create(dto)

    expect(plan.id.value).toBe(dto.id)
    expect(plan.accountId.value).toBe(dto.accountId)
    expect(plan.operation).toEqual(dto.operation)
    expect(plan.appliedAt).toEqual(dto.appliedAt)
    expect(plan.dto).toEqual(dto)
  })

  it('should give the label the star had before the plan', () => {
    const plan = AppliedPlan.create(dto)

    expect(plan.previousLabel.dto).toEqual({
      name: 'Laços',
      slug: 'lacos-trilha-anterior',
    })
  })

  it('should keep the identity of a faked plan', () => {
    const plan = AppliedPlansFaker.fake({ id: dto.id })

    expect(plan.isEqualTo(AppliedPlan.create(dto)).isTrue).toBe(true)
  })
})
