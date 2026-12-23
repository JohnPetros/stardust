import type { BlockDto } from '@stardust/core/global/entities/dtos'
import { z } from 'zod'

import { stringSchema } from '../../global/schemas/stringSchema'

const BLOCKS_MAX_COUNT = 200
const ASSEMBLY_MAX_BYTES = 64 * 1024

// The cast keeps the DTO type: this workspace compiles without strict null checks, so Zod
// would infer every key as optional here.
const blockSchema: z.ZodType<BlockDto> = z.lazy(
  () =>
    z.object({
      id: stringSchema.min(1, 'Id do bloco não pode ser vazio'),
      type: stringSchema.min(1, 'Tipo do bloco não pode ser vazio'),
      fields: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
      inputs: z.record(blockSchema).optional(),
      statements: z.record(z.array(blockSchema)).optional(),
      itemsCount: z.number().int().min(0).optional(),
      lockedFields: z.array(z.string()).optional(),
      isLocked: z.boolean().optional(),
      x: z.number().optional(),
      y: z.number().optional(),
    }) as z.ZodType<BlockDto>,
)

function countBlocks(blocks: BlockDto[]): number {
  return blocks.reduce(
    (count, block) =>
      count +
      1 +
      countBlocks(Object.values(block.inputs ?? {})) +
      countBlocks(Object.values(block.statements ?? {}).flat()),
    0,
  )
}

export const blockAssemblySchema = z
  .object({ stacks: z.array(z.array(blockSchema)) })
  .refine((assembly) => countBlocks(assembly.stacks.flat()) <= BLOCKS_MAX_COUNT, {
    message: `Montagem deve ter no máximo ${BLOCKS_MAX_COUNT} blocos`,
  })
  .refine(
    (assembly) =>
      new TextEncoder().encode(JSON.stringify(assembly)).length <= ASSEMBLY_MAX_BYTES,
    { message: 'Montagem deve ter no máximo 64 KB' },
  )
