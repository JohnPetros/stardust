import { mock, type Mock } from 'ts-jest-mocker'
import { faker } from '@faker-js/faker'

import { StarsFaker } from '../../domain/entities/fakers/StarsFaker'
import { StarLinkInUseError, StarNotFoundError } from '../../domain/errors'
import type { StarsRepository } from '../../interfaces'
import { EditStarNameUseCase } from '../EditStarNameUseCase'

describe('Edit Star Name Use Case', () => {
  let repository: Mock<StarsRepository>
  let useCase: EditStarNameUseCase

  beforeEach(() => {
    repository = mock<StarsRepository>()
    repository.findBySlug.mockResolvedValue(null)
    repository.replace.mockResolvedValue()
    useCase = new EditStarNameUseCase(repository)
  })

  it('should save the new name and its link', async () => {
    const star = StarsFaker.fake()
    repository.findById.mockResolvedValue(star)

    const result = await useCase.execute({ starId: star.id.value, name: 'Laços' })

    expect(result).toMatchObject({ name: 'Laços', slug: 'lacos' })
    expect(repository.replace).toHaveBeenCalledWith(star)
  })

  it('should accept a name whose link is already its own', async () => {
    const star = StarsFaker.fake()
    repository.findById.mockResolvedValue(star)
    repository.findBySlug.mockResolvedValue(star)

    await useCase.execute({ starId: star.id.value, name: 'Laços' })

    expect(repository.replace).toHaveBeenCalledWith(star)
  })

  it('should refuse a name whose link belongs to another star', async () => {
    const star = StarsFaker.fake()
    repository.findById.mockResolvedValue(star)
    repository.findBySlug.mockResolvedValue(StarsFaker.fake({ id: faker.string.uuid() }))

    await expect(
      useCase.execute({ starId: star.id.value, name: 'Laços' }),
    ).rejects.toThrow(StarLinkInUseError)
    expect(repository.replace).not.toHaveBeenCalled()
  })

  it('should throw an error if the star is not found', async () => {
    repository.findById.mockResolvedValue(null)

    await expect(
      useCase.execute({ starId: faker.string.uuid(), name: 'Laços' }),
    ).rejects.toThrow(StarNotFoundError)
  })
})
