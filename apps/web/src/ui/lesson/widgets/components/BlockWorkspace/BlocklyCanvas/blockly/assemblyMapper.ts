import type {
  BlockAssemblyDto,
  BlockDto,
  BlockFieldValue,
} from '@stardust/core/global/entities/dtos'
import { BlockCatalog } from '@stardust/core/lesson/structures'
import type { BlockType } from '@stardust/core/lesson/types'

import type { BlockExtraState } from './blockShapes'

export type BlocklyBlockState = {
  type: string
  id?: string
  x?: number
  y?: number
  fields?: Record<string, unknown>
  inputs?: Record<string, { block?: BlocklyBlockState }>
  next?: { block?: BlocklyBlockState }
  extraState?: BlockExtraState
  movable?: boolean
  deletable?: boolean
  editable?: boolean
}

export type BlocklyState = {
  blocks?: { languageVersion: number; blocks: BlocklyBlockState[] }
}

const ORIGIN = 16
const ROW_HEIGHT = 56

function getFieldKind(type: string, name: string) {
  return BlockCatalog.get(type as BlockType).fields[name]?.kind
}

function toFieldStates(block: BlockDto) {
  return Object.fromEntries(
    Object.entries(block.fields ?? {}).map(([name, value]) => [
      name,
      getFieldKind(block.type, name) === 'boolean' ? (value ? 'TRUE' : 'FALSE') : value,
    ]),
  )
}

function toExtraState({ isLocked, lockedFields, itemsCount }: BlockDto) {
  const state: BlockExtraState = {
    ...(isLocked === undefined ? {} : { isLocked }),
    ...(lockedFields === undefined ? {} : { lockedFields }),
    ...(itemsCount === undefined ? {} : { itemsCount }),
  }

  return Object.keys(state).length > 0 ? state : undefined
}

function toChainState(blocks: BlockDto[]): BlocklyBlockState | undefined {
  const [first, ...rest] = blocks
  if (!first) return undefined

  const state = toBlockState(first)
  const next = toChainState(rest)

  return next ? { ...state, next: { block: next } } : state
}

function toBlockState(block: BlockDto): BlocklyBlockState {
  const values = Object.entries(block.inputs ?? {}).map(([name, child]) => [
    name,
    { block: toBlockState(child) },
  ])
  const bodies = Object.entries(block.statements ?? {})
    .filter(([, body]) => body.length > 0)
    .map(([name, body]) => [name, { block: toChainState(body) }])
  const extraState = toExtraState(block)

  return {
    type: block.type,
    id: block.id,
    fields: toFieldStates(block),
    inputs: Object.fromEntries([...values, ...bodies]),
    ...(extraState ? { extraState } : {}),
    ...(block.isLocked ? { movable: false, deletable: false, editable: false } : {}),
  }
}

export function toBlocklyState(assembly: BlockAssemblyDto): BlocklyState {
  let row = 0
  const blocks = assembly.stacks.flatMap((stack) => {
    const head = toChainState(stack)
    if (!head) return []

    const position = {
      x: stack[0].x ?? ORIGIN,
      y: stack[0].y ?? ORIGIN + row * ROW_HEIGHT,
    }
    row += stack.length + 1

    return [{ ...head, ...position }]
  })

  return { blocks: { languageVersion: 0, blocks } }
}

function toFieldValue(type: string, name: string, value: unknown): BlockFieldValue {
  const kind = getFieldKind(type, name)

  if (kind === 'boolean') return value === 'TRUE' || value === true
  if (kind === 'number') return Number(value)

  return String(value ?? '')
}

function toConnections(state: BlocklyBlockState) {
  const { statements } = BlockCatalog.get(state.type as BlockType)
  const inputs: Record<string, BlockDto> = {}
  const bodies: Record<string, BlockDto[]> = {}

  for (const [name, { block }] of Object.entries(state.inputs ?? {})) {
    if (!block) continue
    if (statements.includes(name)) bodies[name] = toStack(block)
    else inputs[name] = toBlockDto(block)
  }

  return {
    ...(Object.keys(inputs).length > 0 ? { inputs } : {}),
    ...(Object.keys(bodies).length > 0 ? { statements: bodies } : {}),
  }
}

function toBlockDto(state: BlocklyBlockState): BlockDto {
  const fields = Object.fromEntries(
    Object.entries(state.fields ?? {}).map(([name, value]) => [
      name,
      toFieldValue(state.type, name, value),
    ]),
  )
  const { badge, ...extraState } = state.extraState ?? {}

  return {
    id: state.id as string,
    type: state.type,
    ...(Object.keys(fields).length > 0 ? { fields } : {}),
    ...toConnections(state),
    ...extraState,
  }
}

function toStack(head: BlocklyBlockState): BlockDto[] {
  const stack: BlockDto[] = []

  for (
    let state: BlocklyBlockState | undefined = head;
    state;
    state = state.next?.block
  ) {
    stack.push(toBlockDto(state))
  }

  return stack
}

export function toAssemblyDto(state: BlocklyState): BlockAssemblyDto {
  return {
    stacks: (state.blocks?.blocks ?? []).map((head) => {
      const [first, ...rest] = toStack(head)
      const position = { x: Math.round(head.x ?? 0), y: Math.round(head.y ?? 0) }

      return [{ ...first, ...position }, ...rest]
    }),
  }
}
