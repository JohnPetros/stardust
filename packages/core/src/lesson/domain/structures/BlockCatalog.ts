import type { BlockCategory, BlockType } from '../types/BlockType'

/** Loop iterations a block program may run before it is interrupted. */
export const BLOCK_PROGRAM_MAX_STEPS = 10_000

export type BlockFieldDefinition =
  | { kind: 'text' | 'variable' | 'number' | 'boolean' }
  | { kind: 'operator'; operators: string[] }

export type BlockInputDefinition = {
  name: string
  /** A binary expression plugged here needs parentheses to keep its precedence. */
  isOperand?: boolean
}

export type BlockDefinition = {
  category: BlockCategory
  shape: 'statement' | 'value'
  label: string
  fields: Record<string, BlockFieldDefinition>
  inputs: BlockInputDefinition[]
  statements: string[]
  isBinaryExpression: boolean
  /**
   * Delégua mold: `‹x›` is the code of input `x`, `«f»` is field `f`, `«d»` the loop
   * depth suffix and a line holding only `{name}` is the body `name`.
   */
  template: string
}

const VARIABLE_NAME: Record<string, BlockFieldDefinition> = {
  name: { kind: 'variable' },
}

const operator = (...operators: string[]): Record<string, BlockFieldDefinition> => ({
  operator: { kind: 'operator', operators },
})

const inputs = (...names: string[]): BlockInputDefinition[] =>
  names.map((name) => ({ name }))

const operands = (...names: string[]): BlockInputDefinition[] =>
  names.map((name) => ({ name, isOperand: true }))

const define = (
  category: BlockCategory,
  shape: BlockDefinition['shape'],
  label: string,
  template: string,
  definition: Partial<BlockDefinition> = {},
): BlockDefinition => ({
  category,
  shape,
  label,
  template,
  fields: {},
  inputs: [],
  statements: [],
  isBinaryExpression: false,
  ...definition,
})

export class BlockCatalog {
  static readonly LIST_ITEMS_MAX_COUNT = 10

  private static readonly definitions: Record<BlockType, BlockDefinition> = {
    'show-text': define('messages', 'statement', 'Bloco mostrar', 'escreva("«text»")', {
      fields: { text: { kind: 'text' } },
    }),
    'show-value': define('messages', 'statement', 'Bloco mostrar', 'escreva(‹value›)', {
      inputs: inputs('value'),
    }),
    'read-input': define('messages', 'value', 'Bloco ler entrada', 'leia("«question»")', {
      fields: { question: { kind: 'text' } },
    }),
    text: define('text', 'value', 'Bloco texto', '"«text»"', {
      fields: { text: { kind: 'text' } },
    }),
    'join-texts': define('text', 'value', 'Bloco juntar textos', '‹a› + ‹b›', {
      inputs: operands('a', 'b'),
      isBinaryExpression: true,
    }),
    'text-length': define('text', 'value', 'Bloco tamanho do texto', 'tamanho(‹text›)', {
      inputs: inputs('text'),
    }),
    'char-at': define('text', 'value', 'Bloco letra na posição', '‹text›[‹position›]', {
      inputs: [...operands('text'), ...inputs('position')],
    }),
    'create-variable': define(
      'variables',
      'statement',
      'Bloco criar variável',
      'var «name» = ‹value›',
      { fields: VARIABLE_NAME, inputs: inputs('value') },
    ),
    'set-variable': define(
      'variables',
      'statement',
      'Bloco mudar variável',
      '«name» = ‹value›',
      { fields: VARIABLE_NAME, inputs: inputs('value') },
    ),
    'change-variable': define(
      'variables',
      'statement',
      'Bloco alterar',
      '«name» = «name» + ‹value›',
      { fields: VARIABLE_NAME, inputs: operands('value') },
    ),
    'get-variable': define('variables', 'value', 'Bloco variável', '«name»', {
      fields: VARIABLE_NAME,
    }),
    number: define('numbers', 'value', 'Bloco número', '«value»', {
      fields: { value: { kind: 'number' } },
    }),
    calculate: define('numbers', 'value', 'Bloco calcular', '‹a› «operator» ‹b›', {
      fields: operator('+', '-', '*', '/'),
      inputs: operands('a', 'b'),
      isBinaryExpression: true,
    }),
    remainder: define('numbers', 'value', 'Bloco resto da divisão', '‹a› % ‹b›', {
      inputs: operands('a', 'b'),
      isBinaryExpression: true,
    }),
    round: define('numbers', 'value', 'Bloco arredondar', 'arredondar(‹value›, 0)', {
      inputs: inputs('value'),
    }),
    compare: define('logic', 'value', 'Bloco comparar', '‹a› «operator» ‹b›', {
      fields: operator('==', '!=', '<', '<=', '>', '>='),
      inputs: operands('a', 'b'),
      isBinaryExpression: true,
    }),
    'combine-conditions': define(
      'logic',
      'value',
      'Bloco combinar condições',
      '‹a› «operator» ‹b›',
      {
        fields: operator('e', 'ou'),
        inputs: operands('a', 'b'),
        isBinaryExpression: true,
      },
    ),
    negate: define('logic', 'value', 'Bloco negar', 'nao ‹condition›', {
      inputs: operands('condition'),
    }),
    boolean: define('logic', 'value', 'Bloco booleano', '«value»', {
      fields: { value: { kind: 'boolean' } },
    }),
    if: define('control', 'statement', 'Bloco se', 'se ‹condition› {\n{body}\n}', {
      inputs: inputs('condition'),
      statements: ['body'],
    }),
    'if-else': define(
      'control',
      'statement',
      'Bloco se senão',
      'se ‹condition› {\n{body}\n} senao {\n{else}\n}',
      { inputs: inputs('condition'), statements: ['body', 'else'] },
    ),
    'repeat-times': define(
      'control',
      'statement',
      'Bloco repetir',
      'para (var repeticao«d» = 0; repeticao«d» < ‹times›; repeticao«d» = repeticao«d» + 1) {\n{body}\n}',
      { inputs: operands('times'), statements: ['body'] },
    ),
    while: define(
      'control',
      'statement',
      'Bloco enquanto',
      'enquanto ‹condition› {\n{body}\n}',
      { inputs: inputs('condition'), statements: ['body'] },
    ),
    'create-list': define('lists', 'value', 'Bloco lista', '[‹items›]'),
    'get-list-item': define(
      'lists',
      'value',
      'Bloco item da lista',
      '‹list›[‹position›]',
      { inputs: [...operands('list'), ...inputs('position')] },
    ),
    'add-list-item': define(
      'lists',
      'statement',
      'Bloco adicionar à lista',
      '‹list›.adicionar(‹value›)',
      { inputs: [...operands('list'), ...inputs('value')] },
    ),
    'set-list-item': define(
      'lists',
      'statement',
      'Bloco trocar item da lista',
      '‹list›[‹position›] = ‹value›',
      { inputs: [...operands('list'), ...inputs('position', 'value')] },
    ),
    'list-length': define('lists', 'value', 'Bloco tamanho da lista', 'tamanho(‹list›)', {
      inputs: inputs('list'),
    }),
  }

  static get(type: BlockType): BlockDefinition {
    return BlockCatalog.definitions[type]
  }

  static has(type: string): type is BlockType {
    return Object.hasOwn(BlockCatalog.definitions, type)
  }

  static get types(): BlockType[] {
    return Object.keys(BlockCatalog.definitions) as BlockType[]
  }

  static get categories(): { category: BlockCategory; types: BlockType[] }[] {
    const categories = new Set(
      BlockCatalog.types.map((type) => BlockCatalog.get(type).category),
    )

    return [...categories].map((category) => ({
      category,
      types: BlockCatalog.types.filter(
        (type) => BlockCatalog.get(type).category === category,
      ),
    }))
  }
}
