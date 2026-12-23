import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import type { BlockDto } from '@stardust/core/global/entities/dtos'
import {
  BlockAssembly,
  BlockCatalog,
  BlockProgram,
} from '@stardust/core/lesson/structures'

import { DeleguaProvedorLsp } from './DeleguaProvedorLsp'

const TOO_MANY_STEPS = 'O programa repetiu passos demais e foi interrompido'

type Children = Pick<BlockDto, 'fields' | 'inputs' | 'statements' | 'itemsCount'>

let blocksCount = 0

function block(type: string, children: Children = {}): BlockDto {
  blocksCount += 1
  return { id: `${type}-${blocksCount}`, type, ...children }
}

const number = (value: number) => block('number', { fields: { value } })
const text = (value: string) => block('text', { fields: { text: value } })
const boolean = (value: boolean) => block('boolean', { fields: { value } })
const get = (name: string) => block('get-variable', { fields: { name } })
const show = (value?: BlockDto) => block('show-value', value ? { inputs: { value } } : {})
const create = (name: string, value: BlockDto) =>
  block('create-variable', { fields: { name }, inputs: { value } })
const change = (name: string, value: BlockDto) =>
  block('change-variable', { fields: { name }, inputs: { value } })
const calculate = (operator: string, a: BlockDto, b: BlockDto) =>
  block('calculate', { fields: { operator }, inputs: { a, b } })
const compare = (operator: string, a: BlockDto, b: BlockDto) =>
  block('compare', { fields: { operator }, inputs: { a, b } })
const list = (...items: BlockDto[]) =>
  block('create-list', {
    itemsCount: items.length,
    inputs: Object.fromEntries(items.map((item, index) => [`item${index}`, item])),
  })
const read = (question: string) => block('read-input', { fields: { question } })

function programOf(...stacks: BlockDto[][]) {
  return BlockProgram.create(BlockAssembly.create({ stacks }))
}

const programs: [name: string, stack: BlockDto[], outputs: string[]][] = [
  [
    'show-text',
    [block('show-text', { fields: { text: 'Diga "oi" \\ já' } })],
    ['Diga "oi" \\ já'],
  ],
  ['show-value and number', [show(number(42))], ['42']],
  ['an empty input', [show()], ['nulo']],
  [
    'text and join-texts',
    [show(block('join-texts', { inputs: { a: text('Olá, '), b: text('Ana') } }))],
    ['Olá, Ana'],
  ],
  [
    'text-length',
    [show(block('text-length', { inputs: { text: text('nave') } }))],
    ['4'],
  ],
  [
    'char-at from position 0',
    [show(block('char-at', { inputs: { text: text('nave'), position: number(0) } }))],
    ['n'],
  ],
  [
    'create, set, change and get a variable',
    [
      create('total', number(1)),
      block('set-variable', { fields: { name: 'total' }, inputs: { value: number(5) } }),
      change('total', calculate('+', number(1), number(2))),
      show(get('total')),
    ],
    ['8'],
  ],
  [
    'calculate with precedence',
    [
      show(
        calculate(
          '*',
          calculate('-', number(5), number(2)),
          calculate('/', number(8), number(4)),
        ),
      ),
    ],
    ['6'],
  ],
  [
    'remainder',
    [show(block('remainder', { inputs: { a: number(7), b: number(3) } }))],
    ['1'],
  ],
  ['round', [show(block('round', { inputs: { value: number(3.7) } }))], ['4']],
  ['compare', [show(compare('<=', number(2), number(3)))], ['verdadeiro']],
  [
    'combine-conditions, negate and boolean',
    [
      show(
        block('combine-conditions', {
          fields: { operator: 'e' },
          inputs: {
            a: block('negate', { inputs: { condition: boolean(false) } }),
            b: compare('!=', number(1), number(2)),
          },
        }),
      ),
      show(boolean(false)),
    ],
    ['verdadeiro', 'falso'],
  ],
  [
    'if',
    [
      block('if', {
        inputs: { condition: boolean(true) },
        statements: { body: [show(number(1))] },
      }),
    ],
    ['1'],
  ],
  [
    'if-else',
    [
      block('if-else', {
        inputs: { condition: boolean(false) },
        statements: { body: [show(number(1))], else: [show(number(2))] },
      }),
    ],
    ['2'],
  ],
  [
    'nested repeat-times',
    [
      create('total', number(0)),
      block('repeat-times', {
        inputs: { times: number(2) },
        statements: {
          body: [
            block('repeat-times', {
              inputs: { times: number(3) },
              statements: { body: [change('total', number(1))] },
            }),
          ],
        },
      }),
      show(get('total')),
    ],
    ['6'],
  ],
  [
    'while',
    [
      create('total', number(0)),
      block('while', {
        inputs: { condition: compare('<', get('total'), number(3)) },
        statements: { body: [change('total', number(1))] },
      }),
      show(get('total')),
    ],
    ['3'],
  ],
  [
    'create-list and get-list-item from position 0',
    [
      show(
        block('get-list-item', {
          inputs: { list: list(text('a'), text('b')), position: number(0) },
        }),
      ),
    ],
    ['a'],
  ],
  [
    'add-list-item, set-list-item and list-length',
    [
      create('itens', list(number(1))),
      block('add-list-item', { inputs: { list: get('itens'), value: number(2) } }),
      block('set-list-item', {
        inputs: { list: get('itens'), position: number(0), value: number(9) },
      }),
      show(
        block('get-list-item', { inputs: { list: get('itens'), position: number(0) } }),
      ),
      show(block('list-length', { inputs: { list: get('itens') } })),
    ],
    ['9', '2'],
  ],
]

function typesOf(current: BlockDto): string[] {
  return [
    current.type,
    ...Object.values(current.inputs ?? {}).flatMap(typesOf),
    ...Object.values(current.statements ?? {})
      .flat()
      .flatMap(typesOf),
  ]
}

describe('DeleguaProvedorLsp', () => {
  const provider = new DeleguaProvedorLsp()

  describe('block programs', () => {
    it('should cover every block of the catalog', () => {
      const covered = new Set([
        ...programs.flatMap(([, stack]) => stack.flatMap(typesOf)),
        'read-input',
      ])

      assert.deepEqual([...covered].sort(), [...BlockCatalog.types].sort())
    })

    for (const [name, stack, outputs] of programs) {
      it(`should run ${name}`, async () => {
        const response = await provider.run(programOf(stack).code)

        assert.equal(response.isFailure, false)
        assert.deepEqual(response.outputs, outputs)
      })
    }
  })

  describe('inputs', () => {
    const stack = [
      create('nome', read('Nome?')),
      create('cidade', read('Cidade?')),
      show(block('join-texts', { inputs: { a: get('nome'), b: get('cidade') } })),
    ]

    it('should answer each question in order and echo it', async () => {
      const response = await provider.run(programOf(stack).code, {
        inputs: ['Ana', 'Recife'],
      })

      assert.equal(response.isFailure, false)
      assert.deepEqual(response.outputs, ['Nome? → Ana', 'Cidade? → Recife', 'AnaRecife'])
    })

    it('should give an empty text to a question without input', async () => {
      const response = await provider.run(programOf(stack).code, { inputs: ['Ana'] })

      assert.deepEqual(response.outputs, ['Nome? → Ana', 'Cidade? → ', 'Ana'])
    })

    it('should restart the inputs on each run', async () => {
      const code = programOf([show(read('Nome?'))]).code

      await provider.run(code, { inputs: ['Ana'] })
      const response = await provider.run(code, { inputs: ['Bia'] })

      assert.deepEqual(response.outputs, ['Nome? → Bia', 'Bia'])
    })
  })

  describe('step limit', () => {
    const forever = () =>
      block('while', {
        inputs: { condition: boolean(true) },
        statements: { body: [create('passo', number(1))] },
      })
    const repeat = (times: number, ...body: BlockDto[]) =>
      block('repeat-times', { inputs: { times: number(times) }, statements: { body } })

    async function assertInterrupted(stack: BlockDto[], loop: BlockDto) {
      const program = programOf(stack)

      const response = await provider.run(program.code, { maxSteps: 50 })

      assert.equal(response.errorMessage, TOO_MANY_STEPS)
      assert.equal(program.getBlockIdAtLine(response.errorLine), loop.id)
    }

    it('should interrupt an endless while at the line of the loop', async () => {
      const loop = forever()

      await assertInterrupted([show(number(1)), loop], loop)
    })

    it('should interrupt a long repetition at the line of the loop', async () => {
      const loop = repeat(1000, create('passo', number(1)))

      await assertInterrupted([show(number(1)), loop], loop)
    })

    it('should point to the inner loop that passed the limit', async () => {
      const loop = forever()

      await assertInterrupted([repeat(3, loop)], loop)
    })

    it('should stop an endless loop inside a condition', async () => {
      const loop = forever()

      await assertInterrupted(
        [
          block('if', {
            inputs: { condition: boolean(true) },
            statements: { body: [loop] },
          }),
          show(number(2)),
        ],
        loop,
      )
    })

    it('should count the passes of all loops together and allow the limit', async () => {
      const code = programOf([
        repeat(3, show(number(1))),
        repeat(2, show(number(2))),
      ]).code

      const allowed = await provider.run(code, { maxSteps: 5 })
      const interrupted = await provider.run(code, { maxSteps: 4 })

      assert.deepEqual(allowed.outputs, ['1', '1', '1', '2', '2'])
      assert.equal(interrupted.errorMessage, TOO_MANY_STEPS)
    })
  })

  it('should report a runtime error at the line of its block among several stacks', async () => {
    const failing = show(get('inexistente'))
    const program = programOf([show(number(1)), show(number(2))], [failing])

    const response = await provider.run(program.code, { inputs: [], maxSteps: 50 })

    assert.equal(response.isFailure, true)
    assert.equal(program.getBlockIdAtLine(response.errorLine), failing.id)
  })

  describe('without options', () => {
    it('should keep the outputs and the returned value', async () => {
      const response = await provider.run(
        'funcao somar(a, b) {\n  retorna a + b\n}\nescreva("oi")\nsomar(1, 2);',
      )

      assert.equal(response.isFailure, false)
      assert.equal(response.result, 3)
      assert.deepEqual(response.outputs, ['oi'])
    })

    it('should keep the error and its line', async () => {
      const response = await provider.run('escreva(1)\nescreva(inexistente)')

      assert.equal(response.errorLine, 2)
      assert.match(response.errorMessage, /inexistente/)
    })

    it('should not limit the repetitions', async () => {
      const response = await provider.run(
        'var total = 0\nenquanto total < 20000 {\n  total = total + 1\n}\nescreva(total)',
      )

      assert.equal(response.isFailure, false)
      assert.deepEqual(response.outputs, ['20000'])
    })
  })
})
