import type { BlockAssemblyDto } from './BlockAssemblyDto'

export type TextBlockBlocksDto = {
  assembly: BlockAssemblyDto
  isRunnable: boolean
  inputs?: string[]
}
