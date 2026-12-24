import type { BlockDto } from '#global/domain/entities/dtos/BlockAssemblyDto'

import type { BlockType } from '../types/BlockType'
import type { BlockAssembly } from './BlockAssembly'
import { BlockCatalog, type BlockDefinition } from './BlockCatalog'

const INDENTATION = '    '
const EMPTY_VALUE = 'nulo'
const BODY_LINE_PATTERN = /^\{(\w+)\}$/
const PLACEHOLDER_PATTERN = /‹(\w+)›|«(\w+)»/g

type Line = {
  code: string
  blockId: string | null
}

export class BlockProgram {
  private constructor(
    private readonly lines: Line[],
    private readonly assembly: BlockAssembly,
  ) {}

  static create(assembly: BlockAssembly): BlockProgram {
    const lines = assembly.dto.stacks.flatMap((stack, index) => [
      ...(index > 0 ? [{ code: '', blockId: null }] : []),
      ...stack.flatMap((block) => BlockProgram.writeBlock(block, 0)),
    ])

    return new BlockProgram(lines, assembly)
  }

  get code(): string {
    return this.lines.map((line) => line.code).join('\n')
  }

  getBlockIdAtLine(line: number): string | null {
    return this.lines[line - 1]?.blockId ?? null
  }

  getBlockLabel(blockId: string): string {
    const block = this.assembly.getBlock(blockId)

    return block ? BlockCatalog.get(block.type as BlockType).label : 'Bloco'
  }

  private static writeBlock(block: BlockDto, loopDepth: number): Line[] {
    const { template } = BlockCatalog.get(block.type as BlockType)
    const depth = block.type === 'repeat-times' ? loopDepth + 1 : loopDepth

    return template.split('\n').flatMap((line) => {
      const body = line.match(BODY_LINE_PATTERN)?.[1]

      if (body) {
        return (block.statements?.[body] ?? [])
          .flatMap((child) => BlockProgram.writeBlock(child, depth))
          .map((child) => ({ ...child, code: `${INDENTATION}${child.code}` }))
      }

      return [{ code: BlockProgram.fill(line, block, depth), blockId: block.id }]
    })
  }

  private static fill(mold: string, block: BlockDto, loopDepth: number): string {
    const definition = BlockCatalog.get(block.type as BlockType)

    return mold.replace(
      PLACEHOLDER_PATTERN,
      (_, input: string | undefined, field: string) => {
        if (input) return BlockProgram.writeInput(input, block, definition)
        if (field === 'd') return loopDepth > 1 ? String(loopDepth) : ''

        return BlockProgram.writeField(field, block, definition)
      },
    )
  }

  private static writeInput(
    name: string,
    block: BlockDto,
    definition: BlockDefinition,
  ): string {
    if (name === 'items' && block.type === 'create-list') {
      return Array.from({ length: block.itemsCount ?? 0 }, (_, index) =>
        BlockProgram.writeValue(block.inputs?.[`item${index}`]),
      ).join(', ')
    }

    const isOperand = definition.inputs.some(
      (input) => input.name === name && input.isOperand,
    )

    return BlockProgram.writeValue(block.inputs?.[name], isOperand)
  }

  private static writeValue(block?: BlockDto, isOperand = false): string {
    if (!block) return EMPTY_VALUE

    const definition = BlockCatalog.get(block.type as BlockType)
    const code = BlockProgram.fill(definition.template, block, 0)

    return isOperand && definition.isBinaryExpression ? `(${code})` : code
  }

  private static writeField(
    name: string,
    block: BlockDto,
    definition: BlockDefinition,
  ): string {
    const value = block.fields?.[name]

    switch (definition.fields[name]?.kind) {
      case 'text':
        return String(value).replace(/["\\]/g, '\\$&')
      case 'boolean':
        return value ? 'verdadeiro' : 'falso'
      default:
        return String(value)
    }
  }
}
