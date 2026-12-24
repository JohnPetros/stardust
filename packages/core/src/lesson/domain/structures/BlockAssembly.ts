import type {
  BlockAssemblyDto,
  BlockDto,
} from '#global/domain/entities/dtos/BlockAssemblyDto'
import { ValidationError } from '#global/domain/errors/ValidationError'
import { Logical } from '#global/domain/structures/Logical'

import type { BlockType } from '../types/BlockType'
import { BlockCatalog, type BlockFieldDefinition } from './BlockCatalog'

// jsdom, used by the app tests, has no structuredClone; these DTOs are plain JSON.
function copyPlainData<Data>(data: Data): Data {
  return JSON.parse(JSON.stringify(data))
}

const BLOCKS_MAX_COUNT = 200
const VARIABLE_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/
const LINE_BREAK_PATTERN = /[\r\n]/

// Delégua keywords that match the variable name pattern.
const RESERVED_WORDS = new Set(
  `abstrata abstrato ajuda assercao cada caso classe como const constante construtor
  contem continua continuar de e em enquanto escolha escolher escreva escrever estatica
  estatico estrangeira extensao faca falhar falso fazer finalmente fixo funcao herda
  implementa importar importe interface isto leia ler mescla nao nulo operador ou
  padrao para pegar pegue privado protegido publico quebrar quebre retorna retornar
  retorne se senao super sustar tendo tentar tente tipo tudo var variavel verdadeiro`.split(
    /\s+/,
  ),
)

type BlockShape = 'statement' | 'value'

export class BlockAssembly {
  private constructor(
    private readonly data: BlockAssemblyDto,
    private readonly blocks: Map<string, BlockDto>,
  ) {}

  static create(dto: BlockAssemblyDto): BlockAssembly {
    if (!BlockAssembly.isRecord(dto) || !Array.isArray(dto.stacks)) {
      BlockAssembly.reject('deve ter uma lista de pilhas')
    }

    const blocks = new Map<string, BlockDto>()

    for (const stack of dto.stacks) {
      if (!Array.isArray(stack) || stack.length === 0) {
        BlockAssembly.reject('não pode ter pilhas vazias')
      }

      // A loose value block is a stack on its own; any other stack is made of commands.
      const isLooseValue =
        stack.length === 1 && BlockAssembly.getShape(stack[0]) === 'value'

      for (const block of stack) {
        BlockAssembly.validateBlock(block, isLooseValue ? 'value' : 'statement', blocks)
      }
    }

    return new BlockAssembly(copyPlainData(dto), blocks)
  }

  get hasLooseBlocks(): Logical {
    return Logical.create(this.data.stacks.length > 1)
  }

  get isEmpty(): Logical {
    return Logical.create(this.data.stacks.length === 0)
  }

  countByType(): Map<BlockType, number> {
    const counts = new Map<BlockType, number>()

    for (const block of this.blocks.values()) {
      const type = block.type as BlockType
      counts.set(type, (counts.get(type) ?? 0) + 1)
    }

    return counts
  }

  isEquivalentTo(other: BlockAssembly): Logical {
    return Logical.create(this.signature === other.signature)
  }

  getBlock(id: string): BlockDto | null {
    const block = this.blocks.get(id)

    return block ? copyPlainData(block) : null
  }

  get dto(): BlockAssemblyDto {
    return copyPlainData(this.data)
  }

  private get signature(): string {
    const stacks = this.data.stacks.map((stack) =>
      JSON.stringify(stack.map(BlockAssembly.normalize)),
    )

    return JSON.stringify(stacks.sort())
  }

  private static sortEntries<Value>(record: Record<string, Value> = {}) {
    return Object.entries(record).sort(([a], [b]) => a.localeCompare(b))
  }

  // Keeps only what changes the program: ids, positions and locks are left out.
  private static normalize(block: BlockDto): unknown {
    return [
      block.type,
      BlockAssembly.sortEntries(block.fields),
      BlockAssembly.sortEntries(block.inputs).map(([name, child]) => [
        name,
        BlockAssembly.normalize(child),
      ]),
      BlockAssembly.sortEntries(block.statements)
        .filter(([, body]) => body.length > 0)
        .map(([name, body]) => [name, body.map(BlockAssembly.normalize)]),
      block.itemsCount ?? 0,
    ]
  }

  private static getShape(block: BlockDto): BlockShape | null {
    if (!BlockAssembly.isRecord(block) || !BlockCatalog.has(block.type)) return null

    return BlockCatalog.get(block.type).shape
  }

  private static validateBlock(
    block: BlockDto,
    shape: BlockShape,
    blocks: Map<string, BlockDto>,
  ): void {
    if (!BlockAssembly.isRecord(block)) BlockAssembly.reject('tem um bloco inválido')

    if (typeof block.type !== 'string' || !BlockCatalog.has(block.type)) {
      BlockAssembly.reject(`tem um tipo de bloco desconhecido: ${String(block.type)}`)
    }

    if (BlockCatalog.get(block.type).shape !== shape) {
      BlockAssembly.reject(
        shape === 'value'
          ? 'não aceita bloco de comando num encaixe de valor'
          : 'não aceita bloco de valor numa sequência de comandos',
      )
    }

    if (typeof block.id !== 'string' || block.id.length === 0) {
      BlockAssembly.reject('tem um bloco sem id')
    }

    if (blocks.has(block.id)) BlockAssembly.reject(`tem ids repetidos: ${block.id}`)

    blocks.set(block.id, block)

    if (blocks.size > BLOCKS_MAX_COUNT) {
      BlockAssembly.reject(`não pode ter mais de ${BLOCKS_MAX_COUNT} blocos`)
    }

    BlockAssembly.validateLayout(block)
    BlockAssembly.validateFields(block, block.type)
    BlockAssembly.validateInputs(block, block.type, blocks)
    BlockAssembly.validateStatements(block, block.type, blocks)
  }

  private static validateLayout(block: BlockDto): void {
    const { isLocked, lockedFields, x, y } = block

    if (isLocked !== undefined && typeof isLocked !== 'boolean') {
      BlockAssembly.reject('tem um travamento de bloco inválido')
    }

    for (const position of [x, y]) {
      if (position !== undefined && !Number.isFinite(position)) {
        BlockAssembly.reject('tem uma posição de bloco inválida')
      }
    }

    if (lockedFields === undefined) return

    const fields = Object.keys(BlockCatalog.get(block.type as BlockType).fields)

    if (
      !Array.isArray(lockedFields) ||
      lockedFields.some((field) => !fields.includes(field))
    ) {
      BlockAssembly.reject('trava um campo que o bloco não tem')
    }
  }

  private static validateFields(block: BlockDto, type: BlockType): void {
    const definitions = BlockCatalog.get(type).fields
    const fields = block.fields ?? {}

    if (!BlockAssembly.isRecord(fields)) BlockAssembly.reject('tem campos inválidos')

    if (Object.keys(fields).some((name) => !Object.hasOwn(definitions, name))) {
      BlockAssembly.reject('tem um campo que o bloco não tem')
    }

    for (const [name, definition] of Object.entries(definitions)) {
      if (!BlockAssembly.isValidField(fields[name], definition)) {
        BlockAssembly.reject(`tem um valor inválido no campo "${name}"`)
      }
    }
  }

  private static isValidField(value: unknown, definition: BlockFieldDefinition): boolean {
    switch (definition.kind) {
      case 'number':
        return Number.isFinite(value)
      case 'boolean':
        return typeof value === 'boolean'
      case 'operator':
        return typeof value === 'string' && definition.operators.includes(value)
      case 'variable':
        return (
          typeof value === 'string' &&
          VARIABLE_NAME_PATTERN.test(value) &&
          !RESERVED_WORDS.has(value)
        )
      case 'text':
        // A line break would shift the lines that map the program back to the blocks.
        return typeof value === 'string' && !LINE_BREAK_PATTERN.test(value)
    }
  }

  private static validateInputs(
    block: BlockDto,
    type: BlockType,
    blocks: Map<string, BlockDto>,
  ): void {
    const inputs = block.inputs ?? {}

    if (!BlockAssembly.isRecord(inputs)) BlockAssembly.reject('tem encaixes inválidos')

    const names = BlockAssembly.getInputNames(block, type)

    for (const [name, child] of Object.entries(inputs)) {
      if (!names.includes(name)) {
        BlockAssembly.reject('tem um encaixe que o bloco não tem')
      }

      BlockAssembly.validateBlock(child as BlockDto, 'value', blocks)
    }
  }

  private static getInputNames(block: BlockDto, type: BlockType): string[] {
    const { itemsCount } = block

    if (type !== 'create-list') {
      if (itemsCount !== undefined) {
        BlockAssembly.reject('só permite quantidade de itens em blocos de lista')
      }

      return BlockCatalog.get(type).inputs.map((input) => input.name)
    }

    const count = itemsCount ?? 0

    if (
      !Number.isInteger(count) ||
      count < 0 ||
      count > BlockCatalog.LIST_ITEMS_MAX_COUNT
    ) {
      BlockAssembly.reject(
        `aceita de 0 a ${BlockCatalog.LIST_ITEMS_MAX_COUNT} itens numa lista`,
      )
    }

    return Array.from({ length: count }, (_, index) => `item${index}`)
  }

  private static validateStatements(
    block: BlockDto,
    type: BlockType,
    blocks: Map<string, BlockDto>,
  ): void {
    const statements = block.statements ?? {}

    if (!BlockAssembly.isRecord(statements)) BlockAssembly.reject('tem corpos inválidos')

    for (const [name, body] of Object.entries(statements)) {
      if (!BlockCatalog.get(type).statements.includes(name) || !Array.isArray(body)) {
        BlockAssembly.reject('tem um corpo que o bloco não tem')
      }

      for (const child of body) {
        BlockAssembly.validateBlock(child as BlockDto, 'statement', blocks)
      }
    }
  }

  private static isRecord(value: unknown): value is object {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
  }

  private static reject(message: string): never {
    throw new ValidationError([{ name: 'Montagem', messages: [message] }])
  }
}
