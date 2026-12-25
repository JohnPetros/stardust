import { ValidationError } from '#global/domain/errors/ValidationError'
import { mock, type Mock } from 'ts-jest-mocker'

import { Logical } from '#global/domain/structures/Logical'
import { StarChangedError } from '#space/domain/errors/StarChangedError'
import { StarLinkInUseError } from '#space/domain/errors/StarLinkInUseError'
import { StarNameUnchangedError } from '#space/domain/errors/StarNameUnchangedError'
import { StarNotFoundError } from '#space/domain/errors/StarNotFoundError'
import { StarLabel } from '#space/domain/structures/StarLabel'
import type { StarRenamesRepository } from '#space/interfaces/index'
import type { StarRenameOperationDto } from '../../domain/entities/dtos'
import { AppliedPlansFaker } from '../../domain/entities/fakers/AppliedPlansFaker'
import {
  AppliedPlanNotFoundError,
  PlanAlreadyAppliedError,
  PlanMismatchError,
} from '../../domain/errors'
import type { AppliedPlansRepository } from '../../interfaces'
import { ApplyStarRenameUseCase } from '../ApplyStarRenameUseCase'

const STAR_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_STAR_ID = '22222222-2222-4222-8222-222222222222'
const PLAN_ID = '33333333-3333-4333-8333-333333333333'
const RESTORED_PLAN_ID = '44444444-4444-4444-8444-444444444444'
const ACCOUNT_ID = '55555555-5555-4555-8555-555555555555'
const NOW = new Date('2026-01-10T12:00:00.000Z')

describe('Apply Star Rename Use Case', () => {
  let starRenamesRepository: Mock<StarRenamesRepository>
  let appliedPlansRepository: Mock<AppliedPlansRepository>
  let useCase: ApplyStarRenameUseCase
  let calls: string[]

  const current = { name: 'Variáveis', slug: 'variaveis' }
  const operation: StarRenameOperationDto = {
    type: 'star-rename',
    starId: STAR_ID,
    current,
    next: { name: 'Guardando valores', slug: 'guardando-valores' },
  }
  const restoreOperation: StarRenameOperationDto = {
    ...operation,
    next: { name: 'Laços', slug: 'lacos-trilha-anterior' },
    restoredPlanId: RESTORED_PLAN_ID,
  }

  function fakeRestoredPlan(starId = STAR_ID) {
    return AppliedPlansFaker.fake({
      id: RESTORED_PLAN_ID,
      operation: {
        type: 'star-rename',
        starId,
        current: { name: 'Laços', slug: 'lacos-trilha-anterior' },
        next: current,
      },
    })
  }

  function apply(appliedOperation = operation) {
    return useCase.execute({
      planId: PLAN_ID,
      accountId: ACCOUNT_ID,
      operation: appliedOperation,
    })
  }

  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(NOW)
    calls = []
    starRenamesRepository = mock<StarRenamesRepository>()
    appliedPlansRepository = mock<AppliedPlansRepository>()
    starRenamesRepository.lock.mockImplementation(async () => {
      calls.push('lock')
    })
    appliedPlansRepository.add.mockImplementation(async () => {
      calls.push('add')
      return Logical.createAsTrue()
    })
    appliedPlansRepository.findById.mockImplementation(async () => {
      calls.push('findById')
      return null
    })
    starRenamesRepository.findCurrentLabel.mockImplementation(async () => {
      calls.push('findCurrentLabel')
      return StarLabel.create(current)
    })
    starRenamesRepository.isSlugInUse.mockImplementation(async () => {
      calls.push('isSlugInUse')
      return Logical.createAsFalse()
    })
    starRenamesRepository.replaceLabel.mockImplementation(async () => {
      calls.push('replaceLabel')
      return Logical.createAsTrue()
    })
    useCase = new ApplyStarRenameUseCase(starRenamesRepository, appliedPlansRepository)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('should lock, record the plan, check the star and replace the label', async () => {
    const response = await apply()

    expect(response).toStrictEqual({
      id: PLAN_ID,
      accountId: ACCOUNT_ID,
      operation,
      appliedAt: NOW,
    })
    expect(calls).toEqual([
      'lock',
      'add',
      'findCurrentLabel',
      'isSlugInUse',
      'replaceLabel',
    ])
    expect(appliedPlansRepository.add.mock.calls[0][0].dto).toStrictEqual(response)
    expect(starRenamesRepository.findCurrentLabel.mock.calls[0][0].value).toBe(STAR_ID)
    const [slug, exceptStarId] = starRenamesRepository.isSlugInUse.mock.calls[0]
    expect(slug.value).toBe('guardando-valores')
    expect(exceptStarId.value).toBe(STAR_ID)
    expect(starRenamesRepository.replaceLabel.mock.calls[0][0].dto).toStrictEqual({
      starId: STAR_ID,
      current,
      next: operation.next,
    })
  })

  it('should restore the previous label recorded by the origin plan', async () => {
    appliedPlansRepository.findById.mockResolvedValue(fakeRestoredPlan())

    const response = await apply(restoreOperation)

    expect(response.operation).toStrictEqual(restoreOperation)
    expect(appliedPlansRepository.findById.mock.calls[0][0].value).toBe(RESTORED_PLAN_ID)
    expect(starRenamesRepository.replaceLabel.mock.calls[0][0].next.dto).toStrictEqual({
      name: 'Laços',
      slug: 'lacos-trilha-anterior',
    })
  })

  it('should refuse a plan that was already applied and leave the star alone', async () => {
    appliedPlansRepository.add.mockResolvedValue(Logical.createAsFalse())

    await expect(apply()).rejects.toThrow(PlanAlreadyAppliedError)
    expect(starRenamesRepository.findCurrentLabel).not.toHaveBeenCalled()
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it.each([
    { name: 'ab', slug: 'ab' },
    { name: 'a'.repeat(101), slug: 'a'.repeat(101) },
    { name: ' Guardando valores ', slug: 'guardando-valores' },
  ])('should refuse the new name "$name" that preparation refuses', async (next) => {
    await expect(apply({ ...operation, next })).rejects.toThrow(ValidationError)

    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should refuse a star that does not exist', async () => {
    starRenamesRepository.findCurrentLabel.mockResolvedValue(null)

    await expect(apply()).rejects.toThrow(StarNotFoundError)
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it.each([
    { name: 'Outro nome', slug: 'variaveis' },
    { name: 'Variáveis', slug: 'outro-link' },
  ])('should refuse a star changed to $name / $slug', async (label) => {
    starRenamesRepository.findCurrentLabel.mockResolvedValue(StarLabel.create(label))

    await expect(apply()).rejects.toThrow(StarChangedError)
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it.each([
    { name: 'Guardando valores', slug: 'link-escolhido-a-mao' },
    { name: 'Guardando valores', slug: 'variaveis' },
  ])('should refuse the destination $name / $slug', async (next) => {
    await expect(apply({ ...operation, next })).rejects.toThrow(PlanMismatchError)
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should refuse a restore whose destination is not the recorded label', async () => {
    appliedPlansRepository.findById.mockResolvedValue(fakeRestoredPlan())

    await expect(
      apply({ ...restoreOperation, next: { name: 'Laços', slug: 'lacos' } }),
    ).rejects.toThrow(PlanMismatchError)
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should refuse the current name as the destination', async () => {
    await expect(apply({ ...operation, next: current })).rejects.toThrow(
      StarNameUnchangedError,
    )
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should refuse a restore whose origin plan was not recorded', async () => {
    await expect(apply(restoreOperation)).rejects.toThrow(AppliedPlanNotFoundError)
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should treat the origin plan of another star as not found', async () => {
    appliedPlansRepository.findById.mockResolvedValue(fakeRestoredPlan(OTHER_STAR_ID))

    await expect(apply(restoreOperation)).rejects.toThrow(AppliedPlanNotFoundError)
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should refuse a link that another star uses', async () => {
    starRenamesRepository.isSlugInUse.mockResolvedValue(Logical.createAsTrue())

    await expect(apply()).rejects.toThrow(StarLinkInUseError)
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should refuse when the conditional write does not find the star', async () => {
    starRenamesRepository.replaceLabel.mockResolvedValue(Logical.createAsFalse())

    await expect(apply()).rejects.toThrow(StarChangedError)
  })
})
