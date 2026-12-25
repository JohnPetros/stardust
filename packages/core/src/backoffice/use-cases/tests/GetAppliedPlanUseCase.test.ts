import { mock, type Mock } from 'ts-jest-mocker'

import { AppliedPlansFaker } from '../../domain/entities/fakers/AppliedPlansFaker'
import type { AppliedPlansRepository } from '../../interfaces'
import { GetAppliedPlanUseCase } from '../GetAppliedPlanUseCase'

const PLAN_ID = '11111111-1111-4111-8111-111111111111'

describe('Get Applied Plan Use Case', () => {
  let appliedPlansRepository: Mock<AppliedPlansRepository>
  let useCase: GetAppliedPlanUseCase

  beforeEach(() => {
    appliedPlansRepository = mock<AppliedPlansRepository>()
    appliedPlansRepository.findById.mockImplementation()
    useCase = new GetAppliedPlanUseCase(appliedPlansRepository)
  })

  it('should tell when the plan was applied', async () => {
    const plan = AppliedPlansFaker.fake({
      id: PLAN_ID,
      appliedAt: new Date('2026-01-10T12:00:00.000Z'),
    })
    appliedPlansRepository.findById.mockResolvedValue(plan)

    const response = await useCase.execute({ planId: PLAN_ID })

    expect(response).toEqual({
      isApplied: true,
      appliedAt: '2026-01-10T12:00:00.000Z',
    })
    expect(appliedPlansRepository.findById.mock.calls[0][0].value).toBe(PLAN_ID)
  })

  it('should tell that a plan without record was not applied', async () => {
    appliedPlansRepository.findById.mockResolvedValue(null)

    const response = await useCase.execute({ planId: PLAN_ID })

    expect(response).toEqual({ isApplied: false, appliedAt: null })
  })
})
