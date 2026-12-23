import type { BlockDto } from '#global/domain/entities/dtos/BlockAssemblyDto'

import type { BlockType } from '../../types/BlockType'
import { BlockAssembly } from '../BlockAssembly'
import { BLOCK_PROGRAM_MAX_STEPS, BlockCatalog } from '../BlockCatalog'
import { BlockProgram } from '../BlockProgram'

let ids = 0

const block = (type: BlockType, data: Partial<BlockDto> = {}): BlockDto => ({
  id: data.id ?? `${type}-${++ids}`,
  type,
  ...data,
})

const num = (value: number) => block('number', { fields: { value } })
const get = (name: string) => block('get-variable', { fields: { name } })
const show = (value?: BlockDto) => block('show-value', value ? { inputs: { value } } : {})

const programOf = (...stacks: BlockDto[][]) =>
  BlockProgram.create(BlockAssembly.create({ stacks }))

// Value blocks are read through a `show-value`, which adds nothing but `escreva(…)`.
const codeOf = (tested: BlockDto) =>
  programOf([
    BlockCatalog.get(tested.type as BlockType).shape === 'value' ? show(tested) : tested,
  ]).code

const CASES: [BlockType, BlockDto, string][] = [
  ['show-text', block('show-text', { fields: { text: 'oi' } }), 'escreva("oi")'],
  ['show-value', show(num(1)), 'escreva(1)'],
  [
    'read-input',
    block('read-input', { fields: { question: 'Nome?' } }),
    'escreva(leia("Nome?"))',
  ],
  ['text', block('text', { fields: { text: 'a' } }), 'escreva("a")'],
  [
    'join-texts',
    block('join-texts', { inputs: { a: get('a'), b: get('b') } }),
    'escreva(a + b)',
  ],
  [
    'text-length',
    block('text-length', { inputs: { text: get('t') } }),
    'escreva(tamanho(t))',
  ],
  [
    'char-at',
    block('char-at', { inputs: { text: get('t'), position: num(0) } }),
    'escreva(t[0])',
  ],
  [
    'create-variable',
    block('create-variable', { fields: { name: 'x' }, inputs: { value: num(2) } }),
    'var x = 2',
  ],
  [
    'set-variable',
    block('set-variable', { fields: { name: 'x' }, inputs: { value: num(3) } }),
    'x = 3',
  ],
  [
    'change-variable',
    block('change-variable', { fields: { name: 'x' }, inputs: { value: num(1) } }),
    'x = x + 1',
  ],
  ['get-variable', get('total'), 'escreva(total)'],
  ['number', num(2.5), 'escreva(2.5)'],
  [
    'calculate',
    block('calculate', { fields: { operator: '*' }, inputs: { a: num(2), b: num(3) } }),
    'escreva(2 * 3)',
  ],
  [
    'remainder',
    block('remainder', { inputs: { a: num(5), b: num(2) } }),
    'escreva(5 % 2)',
  ],
  [
    'round',
    block('round', { inputs: { value: num(2.4) } }),
    'escreva(arredondar(2.4, 0))',
  ],
  [
    'compare',
    block('compare', { fields: { operator: '>=' }, inputs: { a: num(2), b: num(3) } }),
    'escreva(2 >= 3)',
  ],
  [
    'combine-conditions',
    block('combine-conditions', {
      fields: { operator: 'ou' },
      inputs: { a: get('a'), b: get('b') },
    }),
    'escreva(a ou b)',
  ],
  ['negate', block('negate', { inputs: { condition: get('a') } }), 'escreva(nao a)'],
  ['boolean', block('boolean', { fields: { value: true } }), 'escreva(verdadeiro)'],
  [
    'if',
    block('if', {
      inputs: { condition: get('a') },
      statements: { body: [show(num(1))] },
    }),
    'se a {\n    escreva(1)\n}',
  ],
  [
    'if-else',
    block('if-else', {
      inputs: { condition: get('a') },
      statements: { body: [show(num(1))], else: [show(num(2))] },
    }),
    'se a {\n    escreva(1)\n} senao {\n    escreva(2)\n}',
  ],
  [
    'repeat-times',
    block('repeat-times', {
      inputs: { times: num(3) },
      statements: { body: [show(num(1))] },
    }),
    'para (var repeticao = 0; repeticao < 3; repeticao = repeticao + 1) {\n    escreva(1)\n}',
  ],
  [
    'while',
    block('while', {
      inputs: { condition: get('a') },
      statements: { body: [show(num(1))] },
    }),
    'enquanto a {\n    escreva(1)\n}',
  ],
  [
    'create-list',
    block('create-list', { itemsCount: 3, inputs: { item0: num(1), item2: num(3) } }),
    'escreva([1, nulo, 3])',
  ],
  [
    'get-list-item',
    block('get-list-item', { inputs: { list: get('l'), position: num(0) } }),
    'escreva(l[0])',
  ],
  [
    'add-list-item',
    block('add-list-item', { inputs: { list: get('l'), value: num(4) } }),
    'l.adicionar(4)',
  ],
  [
    'set-list-item',
    block('set-list-item', {
      inputs: { list: get('l'), position: num(1), value: num(9) },
    }),
    'l[1] = 9',
  ],
  [
    'list-length',
    block('list-length', { inputs: { list: get('l') } }),
    'escreva(tamanho(l))',
  ],
]

describe('BlockProgram Structure', () => {
  it('should have one mold case for every block of the catalog', () => {
    expect(CASES.map(([type]) => type)).toEqual(BlockCatalog.types)
    expect(BlockCatalog.types).toHaveLength(28)
  })

  it.each(CASES)('should write the mold of %s', (_, tested, code) => {
    expect(codeOf(tested)).toBe(code)
  })

  it('should group the catalog by category in the table order', () => {
    expect(
      BlockCatalog.categories.map(({ category, types }) => [category, types.length]),
    ).toEqual([
      ['messages', 3],
      ['text', 4],
      ['variables', 4],
      ['numbers', 4],
      ['logic', 4],
      ['control', 4],
      ['lists', 5],
    ])
    expect(BlockCatalog.has('while')).toBe(true)
    expect(BlockCatalog.has('jump')).toBe(false)
    expect(BLOCK_PROGRAM_MAX_STEPS).toBe(10_000)
  })

  it('should suffix the counter of each nested repetition', () => {
    const repeat = (body: BlockDto[]) =>
      block('repeat-times', { inputs: { times: num(2) }, statements: { body } })
    const inIf = block('if', { statements: { body: [repeat([repeat([])])] } })

    const { code } = programOf([repeat([inIf])])

    expect(code.split('\n')).toEqual([
      'para (var repeticao = 0; repeticao < 2; repeticao = repeticao + 1) {',
      '    se nulo {',
      '        para (var repeticao2 = 0; repeticao2 < 2; repeticao2 = repeticao2 + 1) {',
      '            para (var repeticao3 = 0; repeticao3 < 2; repeticao3 = repeticao3 + 1) {',
      '            }',
      '        }',
      '    }',
      '}',
    ])
  })

  it('should wrap a binary expression used as an operand', () => {
    const sum = () =>
      block('calculate', { fields: { operator: '+' }, inputs: { a: num(1), b: num(2) } })
    const product = block('calculate', {
      fields: { operator: '*' },
      inputs: { a: sum(), b: sum() },
    })

    expect(codeOf(product)).toBe('escreva((1 + 2) * (1 + 2))')
    expect(codeOf(block('negate', { inputs: { condition: sum() } }))).toBe(
      'escreva(nao (1 + 2))',
    )
    expect(codeOf(sum())).toBe('escreva(1 + 2)')
  })

  it('should escape quotes and backslashes of a text', () => {
    const text = block('show-text', { fields: { text: 'a "b" \\c' } })

    expect(codeOf(text)).toBe('escreva("a \\"b\\" \\\\c")')
  })

  it('should write null in an empty value input and no line in an empty body', () => {
    expect(codeOf(show())).toBe('escreva(nulo)')
    expect(codeOf(block('if-else'))).toBe('se nulo {\n} senao {\n}')
    expect(codeOf(block('create-list'))).toBe('escreva([])')
  })

  it('should separate stacks with a blank line that belongs to no block', () => {
    const program = programOf(
      [show(num(1))],
      [block('number', { id: 'loose', fields: { value: 2 } })],
    )

    expect(program.code).toBe('escreva(1)\n\n2')
    expect(program.getBlockIdAtLine(2)).toBeNull()
    expect(program.getBlockIdAtLine(3)).toBe('loose')
  })

  it('should link each line to the block that wrote it', () => {
    const program = programOf([
      block('if', {
        id: 'if',
        statements: {
          body: [block('show-value', { id: 'a' }), block('show-value', { id: 'b' })],
        },
      }),
      block('while', { id: 'while' }),
    ])

    expect([1, 2, 3, 4, 5, 6].map((line) => program.getBlockIdAtLine(line))).toEqual([
      'if',
      'a',
      'b',
      'if',
      'while',
      'while',
    ])
    expect(program.getBlockIdAtLine(7)).toBeNull()
    expect(program.getBlockIdAtLine(0)).toBeNull()
  })

  it('should name a block in Portuguese', () => {
    const program = programOf([block('show-value', { id: 'a' })])

    expect(program.getBlockLabel('a')).toBe('Bloco mostrar')
    expect(program.getBlockLabel('unknown')).toBe('Bloco')
  })
})
