import type { BlockAssemblyDto } from '#global/domain/entities/dtos/BlockAssemblyDto'

export type BlockActivityDto = {
  allowedBlocks: { type: string; maxCount?: number }[]
  initialAssembly: BlockAssemblyDto
}
