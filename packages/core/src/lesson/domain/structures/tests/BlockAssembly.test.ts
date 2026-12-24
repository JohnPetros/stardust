import type {
  BlockAssemblyDto,
  BlockDto,
} from '#global/domain/entities/dtos/BlockAssemblyDto'
import { ValidationError } from '#global/domain/errors/ValidationError'

import { BlockAssembly } from '../BlockAssembly'

const number = (id: string, value = 1): BlockDto => ({
  id,
  type: 'number',
  fields: { value },
})

const variable = (id: string, extra: Partial<BlockDto> = {}): BlockDto => ({
  id,
  type: 'create-variable',
  fields: { name: 'x' },
  ...extra,
})

const assemblyOf = (...stacks: BlockDto[][]) => BlockAssembly.create({ stacks })

describe('BlockAssembly Structure', () => {
  it('should keep the data it was created with', () => {
    const dto: BlockAssemblyDto = {
      stacks: [
        [
          variable('a', {
            inputs: { value: number('n') },
            lockedFields: ['name'],
            isLocked: true,
            x: 1,
            y: 2,
          }),
          {
            id: 'if',
            type: 'if-else',
            statements: { body: [variable('b')], else: [] },
          },
          {
            id: 'show',
            type: 'show-value',
            inputs: {
              value: {
                id: 'list',
                type: 'create-list',
                itemsCount: 2,
                inputs: { item1: number('n2') },
              },
            },
          },
          {
            id: 'bool',
            type: 'show-value',
            inputs: { value: { id: 'op', type: 'compare', fields: { operator: '<' } } },
          },
          {
            id: 'b2',
            type: 'show-value',
            inputs: { value: { id: 'bb', type: 'boolean', fields: { value: false } } },
          },
        ],
      ],
    }

    const assembly = BlockAssembly.create(dto)

    expect(assembly.dto).toEqual(dto)
    expect(assembly.dto).not.toBe(dto)
    expect(assembly.getBlock('n2')).toEqual(number('n2'))
    expect(assembly.getBlock('unknown')).toBeNull()
  })

  it('should count the blocks of each type, nested ones included', () => {
    const assembly = assemblyOf([
      variable('a', { inputs: { value: number('n') } }),
      { id: 'w', type: 'while', statements: { body: [variable('b')] } },
    ])

    expect(assembly.countByType()).toEqual(
      new Map([
        ['create-variable', 2],
        ['number', 1],
        ['while', 1],
      ]),
    )
  })

  it.each([
    ['one stack', [[variable('a')]], false, false],
    ['two stacks', [[variable('a')], [variable('b')]], true, false],
    ['a loose value block', [[variable('a')], [number('n')]], true, false],
    ['no stack', [], false, true],
  ])('should report loose blocks and emptiness with %s', (_, stacks, loose, empty) => {
    const assembly = BlockAssembly.create({ stacks })

    expect(assembly.hasLooseBlocks.isTrue).toBe(loose)
    expect(assembly.isEmpty.isTrue).toBe(empty)
  })

  it.each<[string, unknown]>([
    ['is not an object', null],
    ['has no stacks', {}],
    ['has a stack that is not a list', { stacks: [{}] }],
    ['has an empty stack', { stacks: [[]] }],
    ['has a block that is not an object', { stacks: [[null]] }],
    ['has an unknown type', { stacks: [[{ id: 'a', type: 'jump' }]] }],
    ['has a prototype key as type', { stacks: [[{ id: 'a', type: 'toString' }]] }],
    ['has a block without id', { stacks: [[variable('')]] }],
    ['has repeated ids', { stacks: [[variable('a'), variable('a')]] }],
    ['has a value block in a sequence', { stacks: [[variable('a'), number('n')]] }],
    [
      'has a value block in a body',
      { stacks: [[{ id: 'w', type: 'while', statements: { body: [number('n')] } }]] },
    ],
    [
      'has a command in a value input',
      { stacks: [[variable('a', { inputs: { value: variable('b') } })]] },
    ],
    [
      'has an unknown field',
      { stacks: [[variable('a', { fields: { name: 'x', other: 1 } })]] },
    ],
    [
      'has fields that are not an object',
      { stacks: [[variable('a', { fields: [] as never })]] },
    ],
    ['misses a field', { stacks: [[variable('a', { fields: undefined })]] }],
    [
      'has an unknown input',
      { stacks: [[variable('a', { inputs: { other: number('n') } })]] },
    ],
    [
      'has inputs that are not an object',
      { stacks: [[variable('a', { inputs: [] as never })]] },
    ],
    ['has an unknown body', { stacks: [[variable('a', { statements: { body: [] } })]] }],
    [
      'has a body that is not a list',
      { stacks: [[{ id: 'w', type: 'while', statements: { body: {} } }]] },
    ],
    [
      'has bodies that are not an object',
      { stacks: [[variable('a', { statements: [] as never })]] },
    ],
    [
      'has a variable name with spaces',
      { stacks: [[variable('a', { fields: { name: 'a b' } })]] },
    ],
    [
      'has a reserved variable name',
      { stacks: [[variable('a', { fields: { name: 'enquanto' } })]] },
    ],
    ['has a non finite number', { stacks: [[number('n', Number.POSITIVE_INFINITY)]] }],
    ['has a text as number', { stacks: [[number('n', '1' as never)]] }],
    [
      'has an operator of another type',
      { stacks: [[{ id: 'c', type: 'calculate', fields: { operator: '==' } }]] },
    ],
    [
      'has a text as boolean',
      { stacks: [[{ id: 'b', type: 'boolean', fields: { value: 'true' } }]] },
    ],
    [
      'has a line break in a text',
      { stacks: [[{ id: 't', type: 'show-text', fields: { text: 'a\nb' } }]] },
    ],
    ['has items outside a list', { stacks: [[variable('a', { itemsCount: 1 })]] }],
    [
      'has too many list items',
      { stacks: [[{ id: 'l', type: 'create-list', itemsCount: 11 }]] },
    ],
    [
      'has a negative item count',
      { stacks: [[{ id: 'l', type: 'create-list', itemsCount: -1 }]] },
    ],
    [
      'has a fractional item count',
      { stacks: [[{ id: 'l', type: 'create-list', itemsCount: 1.5 }]] },
    ],
    [
      'has an input beyond the item count',
      {
        stacks: [
          [
            {
              id: 'l',
              type: 'create-list',
              itemsCount: 1,
              inputs: { item1: number('n') },
            },
          ],
        ],
      },
    ],
    ['has an invalid lock', { stacks: [[variable('a', { isLocked: 'yes' as never })]] }],
    ['has an invalid position', { stacks: [[variable('a', { x: Number.NaN })]] }],
    ['locks a missing field', { stacks: [[variable('a', { lockedFields: ['value'] })]] }],
    [
      'has locked fields that are not a list',
      { stacks: [[variable('a', { lockedFields: 'name' as never })]] },
    ],
  ])('should reject an assembly that %s', (_, dto) => {
    expect(() => BlockAssembly.create(dto as BlockAssemblyDto)).toThrow(ValidationError)
  })

  it('should accept 200 blocks and reject one more', () => {
    const blocks = Array.from({ length: 201 }, (_, index) => variable(`${index}`))

    expect(() => assemblyOf(blocks.slice(0, 200))).not.toThrow()
    expect(() => assemblyOf(blocks)).toThrow(ValidationError)
  })

  it('should be equivalent despite ids, positions, locks and stack order', () => {
    const first = assemblyOf(
      [variable('a', { inputs: { value: number('n', 2) } })],
      [{ id: 'w', type: 'while' }],
    )
    const second = assemblyOf(
      [{ id: 'w2', type: 'while', statements: { body: [] }, inputs: {} }],
      [
        variable('z', {
          inputs: { value: number('m', 2) },
          lockedFields: ['name'],
          isLocked: true,
          x: 10,
          y: 20,
        }),
      ],
    )

    expect(first.isEquivalentTo(second).isTrue).toBe(true)
  })

  const base = [
    variable('a', { inputs: { value: number('n', 2) } }),
    {
      id: 'i',
      type: 'if',
      inputs: { condition: { id: 'c', type: 'compare', fields: { operator: '<' } } },
      statements: { body: [variable('b')] },
    },
  ]

  it.each<[string, BlockDto[]]>([
    ['order', [base[1] as BlockDto, base[0] as BlockDto]],
    [
      'field',
      [
        variable('a', { fields: { name: 'y' }, inputs: { value: number('n', 2) } }),
        base[1] as BlockDto,
      ],
    ],
    [
      'input',
      [variable('a', { inputs: { value: number('n', 3) } }), base[1] as BlockDto],
    ],
    [
      'operator',
      [
        base[0] as BlockDto,
        {
          ...(base[1] as BlockDto),
          inputs: { condition: { id: 'c', type: 'compare', fields: { operator: '>' } } },
        },
      ],
    ],
    ['body', [base[0] as BlockDto, { ...(base[1] as BlockDto), statements: {} }]],
  ])('should not be equivalent with a different %s', (_, changed) => {
    expect(assemblyOf(base).isEquivalentTo(assemblyOf(changed)).isFalse).toBe(true)
  })

  it('should not be equivalent with a different item count', () => {
    const list = (itemsCount: number) =>
      assemblyOf([{ id: 'l', type: 'create-list', itemsCount }])

    expect(list(1).isEquivalentTo(list(2)).isFalse).toBe(true)
  })
})
