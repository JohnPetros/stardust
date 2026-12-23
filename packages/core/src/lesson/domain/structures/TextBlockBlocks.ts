import type { TextBlockBlocksDto } from '#global/domain/entities/dtos/TextBlockBlocksDto'
import { ValidationError } from '#global/domain/errors/ValidationError'
import { Logical } from '#global/domain/structures/Logical'

import { BlockAssembly } from './BlockAssembly'

export class TextBlockBlocks {
  private constructor(
    readonly assembly: BlockAssembly,
    readonly isRunnable: Logical,
    readonly inputs: string[],
  ) {}

  static create(dto: TextBlockBlocksDto): TextBlockBlocks {
    const isRunnable = Logical.create(dto?.isRunnable, 'Bloco executável')
    const assembly = BlockAssembly.create(dto.assembly)

    if (assembly.hasLooseBlocks.isTrue) {
      TextBlockBlocks.reject('a montagem de um exemplo não pode ter blocos soltos')
    }

    if (dto.inputs !== undefined) {
      if (isRunnable.isFalse) {
        TextBlockBlocks.reject('entradas só valem em exemplos executáveis')
      }

      if (
        !Array.isArray(dto.inputs) ||
        dto.inputs.some((input) => typeof input !== 'string')
      ) {
        TextBlockBlocks.reject('as entradas devem ser textos')
      }
    }

    return new TextBlockBlocks(assembly, isRunnable, [...(dto.inputs ?? [])])
  }

  get dto(): TextBlockBlocksDto {
    return {
      assembly: this.assembly.dto,
      isRunnable: this.isRunnable.value,
      ...(this.inputs.length > 0 ? { inputs: [...this.inputs] } : {}),
    }
  }

  private static reject(message: string): never {
    throw new ValidationError([{ name: 'Blocos', messages: [message] }])
  }
}
