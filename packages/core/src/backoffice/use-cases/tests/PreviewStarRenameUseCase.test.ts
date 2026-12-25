import { mock, type Mock } from 'ts-jest-mocker'

import { ValidationError } from '#global/domain/errors/ValidationError'
import { Logical } from '#global/domain/structures/Logical'
import { StarLinkInUseError } from '#space/domain/errors/StarLinkInUseError'
import { StarNameUnchangedError } from '#space/domain/errors/StarNameUnchangedError'
import { StarNotFoundError } from '#space/domain/errors/StarNotFoundError'
import { StarLabel } from '#space/domain/structures/StarLabel'
import type { StarRenamesRepository } from '#space/interfaces/index'
import { AppliedPlansFaker } from '../../domain/entities/fakers/AppliedPlansFaker'
import { AppliedPlanNotFoundError } from '../../domain/errors'
import type { AppliedPlansRepository } from '../../interfaces'
import { PreviewStarRenameUseCase } from '../PreviewStarRenameUseCase'

const STAR_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_STAR_ID = '22222222-2222-4222-8222-222222222222'
const PLAN_ID = '33333333-3333-4333-8333-333333333333'

describe('Preview Star Rename Use Case', () => {
  let starRenamesRepository: Mock<StarRenamesRepository>
  let appliedPlansRepository: Mock<AppliedPlansRepository>
  let useCase: PreviewStarRenameUseCase

  const current = { name: 'Variáveis', slug: 'variaveis' }

  function fakeRestoredPlan(starId = STAR_ID) {
    return AppliedPlansFaker.fake({
      id: PLAN_ID,
      operation: {
        type: 'star-rename',
        starId,
        current: { name: 'Laços', slug: 'lacos-trilha-anterior' },
        next: current,
      },
    })
  }

  beforeEach(() => {
    starRenamesRepository = mock<StarRenamesRepository>()
    appliedPlansRepository = mock<AppliedPlansRepository>()
    starRenamesRepository.lock.mockImplementation()
    starRenamesRepository.findCurrentLabel.mockResolvedValue(StarLabel.create(current))
    starRenamesRepository.isSlugInUse.mockResolvedValue(Logical.createAsFalse())
    starRenamesRepository.replaceLabel.mockImplementation()
    appliedPlansRepository.findById.mockResolvedValue(null)
    appliedPlansRepository.add.mockImplementation()
    useCase = new PreviewStarRenameUseCase(starRenamesRepository, appliedPlansRepository)
  })

  it('should calculate the rename to a new name without writing anything', async () => {
    const response = await useCase.execute({
      starId: STAR_ID,
      name: 'Guardando valores',
    })

    expect(response).toStrictEqual({
      type: 'star-rename',
      starId: STAR_ID,
      current,
      next: { name: 'Guardando valores', slug: 'guardando-valores' },
    })
    expect(starRenamesRepository.findCurrentLabel.mock.calls[0][0].value).toBe(STAR_ID)
    const [slug, exceptStarId] = starRenamesRepository.isSlugInUse.mock.calls[0]
    expect(slug.value).toBe('guardando-valores')
    expect(exceptStarId.value).toBe(STAR_ID)
    expect(appliedPlansRepository.findById).not.toHaveBeenCalled()
    expect(appliedPlansRepository.add).not.toHaveBeenCalled()
    expect(starRenamesRepository.lock).not.toHaveBeenCalled()
    expect(starRenamesRepository.replaceLabel).not.toHaveBeenCalled()
  })

  it('should restore the exact previous label recorded by the applied plan', async () => {
    appliedPlansRepository.findById.mockResolvedValue(fakeRestoredPlan())

    const response = await useCase.execute({
      starId: STAR_ID,
      restoredPlanId: PLAN_ID,
    })

    expect(response).toStrictEqual({
      type: 'star-rename',
      starId: STAR_ID,
      current,
      next: { name: 'Laços', slug: 'lacos-trilha-anterior' },
      restoredPlanId: PLAN_ID,
    })
    expect(appliedPlansRepository.findById.mock.calls[0][0].value).toBe(PLAN_ID)
    expect(starRenamesRepository.isSlugInUse.mock.calls[0][0].value).toBe(
      'lacos-trilha-anterior',
    )
  })

  it('should refuse a star that does not exist', async () => {
    starRenamesRepository.findCurrentLabel.mockResolvedValue(null)

    await expect(
      useCase.execute({ starId: STAR_ID, name: 'Guardando valores' }),
    ).rejects.toThrow(StarNotFoundError)
    expect(starRenamesRepository.isSlugInUse).not.toHaveBeenCalled()
  })

  it('should refuse the current name', async () => {
    await expect(useCase.execute({ starId: STAR_ID, name: 'Variáveis' })).rejects.toThrow(
      StarNameUnchangedError,
    )
  })

  it.each(['a', '!!!'])('should refuse the invalid name %s', async (name) => {
    await expect(useCase.execute({ starId: STAR_ID, name })).rejects.toThrow(
      ValidationError,
    )
    expect(starRenamesRepository.isSlugInUse).not.toHaveBeenCalled()
  })

  it('should refuse a new name whose link another star uses', async () => {
    starRenamesRepository.isSlugInUse.mockResolvedValue(Logical.createAsTrue())

    await expect(
      useCase.execute({ starId: STAR_ID, name: 'Guardando valores' }),
    ).rejects.toThrow(StarLinkInUseError)
  })

  it('should refuse to restore when another star took the previous link', async () => {
    appliedPlansRepository.findById.mockResolvedValue(fakeRestoredPlan())
    starRenamesRepository.isSlugInUse.mockResolvedValue(Logical.createAsTrue())

    await expect(
      useCase.execute({ starId: STAR_ID, restoredPlanId: PLAN_ID }),
    ).rejects.toThrow(StarLinkInUseError)
  })

  it('should refuse to restore a plan that was not recorded', async () => {
    await expect(
      useCase.execute({ starId: STAR_ID, restoredPlanId: PLAN_ID }),
    ).rejects.toThrow(AppliedPlanNotFoundError)
  })

  it('should treat the plan of another star as not found', async () => {
    appliedPlansRepository.findById.mockResolvedValue(fakeRestoredPlan(OTHER_STAR_ID))

    await expect(
      useCase.execute({ starId: STAR_ID, restoredPlanId: PLAN_ID }),
    ).rejects.toThrow(AppliedPlanNotFoundError)
  })

  it('should refuse to restore a star that already has the previous label', async () => {
    appliedPlansRepository.findById.mockResolvedValue(fakeRestoredPlan())
    starRenamesRepository.findCurrentLabel.mockResolvedValue(
      StarLabel.create({ name: 'Laços', slug: 'lacos-trilha-anterior' }),
    )

    await expect(
      useCase.execute({ starId: STAR_ID, restoredPlanId: PLAN_ID }),
    ).rejects.toThrow(StarNameUnchangedError)
  })
})
