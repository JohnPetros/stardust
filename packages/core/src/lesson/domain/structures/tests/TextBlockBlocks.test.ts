import type { TextBlockBlocksDto } from '#global/domain/entities/dtos/TextBlockBlocksDto'
import { ValidationError } from '#global/domain/errors/ValidationError'

import { BlockAssembliesFaker } from '../../entities/fakers/BlockAssembliesFaker'
import { TextBlockBlocks } from '../TextBlockBlocks'

const assembly = BlockAssembliesFaker.fakeDto()

describe('TextBlockBlocks Structure', () => {
  it('should keep the data of a runnable example with inputs', () => {
    const dto = { assembly, isRunnable: true, inputs: ['Ana', '2'] }

    const blocks = TextBlockBlocks.create(dto)

    expect(blocks.dto).toEqual(dto)
    expect(blocks.isRunnable.isTrue).toBe(true)
    expect(blocks.inputs).toEqual(['Ana', '2'])
    expect(blocks.assembly.dto).toEqual(assembly)
  })

  it('should leave inputs out of the data when there is none', () => {
    const blocks = TextBlockBlocks.create({ assembly, isRunnable: false })

    expect(blocks.inputs).toEqual([])
    expect(Object.keys(blocks.dto)).toEqual(['assembly', 'isRunnable'])
  })

  it.each<[string, unknown]>([
    ['there is no data', undefined],
    ['the runnable flag is missing', { assembly }],
    ['the assembly is invalid', { isRunnable: true, assembly: { stacks: [[]] } }],
    [
      'there are loose blocks',
      {
        isRunnable: true,
        assembly: { stacks: [...assembly.stacks, [{ id: 'w', type: 'while' }]] },
      },
    ],
    ['a non runnable example has inputs', { assembly, isRunnable: false, inputs: [] }],
    ['the inputs are not a list', { assembly, isRunnable: true, inputs: 'Ana' }],
    ['an input is not a text', { assembly, isRunnable: true, inputs: [1] }],
  ])('should reject the example when %s', (_, dto) => {
    expect(() => TextBlockBlocks.create(dto as TextBlockBlocksDto)).toThrow(
      ValidationError,
    )
  })
})
