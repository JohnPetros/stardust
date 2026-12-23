import { ValidationError } from '#global/domain/errors/ValidationError'
import { Logical } from '#global/domain/structures/Logical'

import type { BlockType } from '../types/BlockType'
import { BlockAssembly } from './BlockAssembly'
import { BlockCatalog } from './BlockCatalog'
import type { BlockActivityDto } from './dtos/BlockActivityDto'

type AllowedBlock = {
  type: BlockType
  maxCount: number | null
}

export class BlockActivity {
  private constructor(
    private readonly allowedBlocks: AllowedBlock[],
    readonly initialAssembly: BlockAssembly,
  ) {}

  static create(dto: BlockActivityDto): BlockActivity {
    if (!Array.isArray(dto?.allowedBlocks) || dto.allowedBlocks.length === 0) {
      BlockActivity.reject('deve permitir ao menos um bloco')
    }

    const allowedBlocks = dto.allowedBlocks.map((allowed) => {
      const type = allowed?.type

      if (typeof type !== 'string' || !BlockCatalog.has(type)) {
        BlockActivity.reject(`permite um tipo de bloco desconhecido: ${String(type)}`)
      }

      const { maxCount } = allowed

      if (maxCount !== undefined && (!Number.isInteger(maxCount) || maxCount < 1)) {
        BlockActivity.reject('o limite de um bloco deve ser um inteiro maior que zero')
      }

      return { type, maxCount: maxCount ?? null }
    })

    if (new Set(allowedBlocks.map((block) => block.type)).size < allowedBlocks.length) {
      BlockActivity.reject('não pode repetir tipos de bloco')
    }

    const activity = new BlockActivity(
      allowedBlocks,
      BlockAssembly.create(dto.initialAssembly),
    )

    if (activity.isWithinLimits(activity.initialAssembly).isFalse) {
      BlockActivity.reject('a montagem inicial usa blocos fora do banco ou do limite')
    }

    return activity
  }

  get allowedTypes(): BlockType[] {
    return this.allowedBlocks.map((block) => block.type)
  }

  remainingCount(type: BlockType, assembly: BlockAssembly): number | null {
    const allowed = this.allowedBlocks.find((block) => block.type === type)

    if (!allowed) return 0
    if (allowed.maxCount === null) return null

    return Math.max(0, allowed.maxCount - (assembly.countByType().get(type) ?? 0))
  }

  isWithinLimits(assembly: BlockAssembly): Logical {
    return Logical.create(
      [...assembly.countByType()].every(([type, count]) => {
        const allowed = this.allowedBlocks.find((block) => block.type === type)

        if (!allowed) return false

        return allowed.maxCount === null || count <= allowed.maxCount
      }),
    )
  }

  get dto(): BlockActivityDto {
    return {
      allowedBlocks: this.allowedBlocks.map(({ type, maxCount }) => ({
        type,
        ...(maxCount === null ? {} : { maxCount }),
      })),
      initialAssembly: this.initialAssembly.dto,
    }
  }

  private static reject(message: string): never {
    throw new ValidationError([{ name: 'Atividade', messages: [message] }])
  }
}
