export type BlockFieldValue = string | number | boolean

export type BlockDto = {
  id: string
  type: string
  fields?: Record<string, BlockFieldValue>
  inputs?: Record<string, BlockDto>
  statements?: Record<string, BlockDto[]>
  itemsCount?: number
  lockedFields?: string[]
  isLocked?: boolean
  x?: number
  y?: number
}

export type BlockAssemblyDto = {
  stacks: BlockDto[][]
}
