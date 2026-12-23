import type { BlockDto } from '#global/domain/entities/dtos/BlockAssemblyDto'
import { ValidationError } from '#global/domain/errors/ValidationError'

import { BlockActivity } from '../BlockActivity'
import { BlockAssembly } from '../BlockAssembly'
import type { BlockActivityDto } from '../dtos/BlockActivityDto'

const variables = (count: number): BlockDto[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `v${index}`,
    type: 'create-variable',
    fields: { name: 'x' },
  }))

const assemblyOf = (count: number) =>
  BlockAssembly.create({ stacks: count ? [variables(count)] : [] })

const dto: BlockActivityDto = {
  allowedBlocks: [{ type: 'create-variable', maxCount: 2 }, { type: 'number' }],
  initialAssembly: { stacks: [variables(1)] },
}

describe('BlockActivity Structure', () => {
  it('should keep the data it was created with', () => {
    const activity = BlockActivity.create(dto)

    expect(activity.dto).toEqual(dto)
    expect(activity.allowedTypes).toEqual(['create-variable', 'number'])
    expect(activity.initialAssembly.dto).toEqual(dto.initialAssembly)
  })

  it('should count what is left of each block', () => {
    const activity = BlockActivity.create(dto)

    expect(activity.remainingCount('create-variable', assemblyOf(2))).toBe(0)
    expect(activity.remainingCount('create-variable', assemblyOf(3))).toBe(0)
    expect(activity.remainingCount('create-variable', assemblyOf(0))).toBe(2)
    expect(activity.remainingCount('number', assemblyOf(2))).toBeNull()
    expect(activity.remainingCount('while', assemblyOf(0))).toBe(0)
  })

  it('should tell whether an assembly is within the limits', () => {
    const activity = BlockActivity.create(dto)
    const forbidden = BlockAssembly.create({ stacks: [[{ id: 'w', type: 'while' }]] })

    expect(activity.isWithinLimits(assemblyOf(2)).isTrue).toBe(true)
    expect(activity.isWithinLimits(assemblyOf(3)).isFalse).toBe(true)
    expect(activity.isWithinLimits(forbidden).isFalse).toBe(true)
  })

  it.each<[string, unknown]>([
    ['there is no data', undefined],
    ['no block is allowed', { ...dto, allowedBlocks: [] }],
    ['a type is unknown', { ...dto, allowedBlocks: [{ type: 'jump' }] }],
    ['a type is missing', { ...dto, allowedBlocks: [null] }],
    [
      'a type is repeated',
      { ...dto, allowedBlocks: [{ type: 'number' }, { type: 'number' }] },
    ],
    ['a limit is zero', { ...dto, allowedBlocks: [{ type: 'number', maxCount: 0 }] }],
    [
      'a limit is fractional',
      { ...dto, allowedBlocks: [{ type: 'number', maxCount: 1.5 }] },
    ],
    [
      'the initial assembly is over a limit',
      { ...dto, initialAssembly: { stacks: [variables(3)] } },
    ],
    [
      'the initial assembly uses a block outside the bank',
      { ...dto, initialAssembly: { stacks: [[{ id: 'w', type: 'while' }]] } },
    ],
  ])('should reject an activity when %s', (_, invalid) => {
    expect(() => BlockActivity.create(invalid as BlockActivityDto)).toThrow(
      ValidationError,
    )
  })
})
