import type * as BlocklyNamespace from 'blockly/core'

import { BlockAssembly, BlockCatalog } from '@stardust/core/lesson/structures'
import type { BlockType } from '@stardust/core/lesson/types'

type Blockly = typeof BlocklyNamespace

export type BlockExtraState = {
  isLocked?: boolean
  lockedFields?: string[]
  itemsCount?: number
  /** Bank only: how many are left, as "×N". */
  badge?: string
}

type ShapedBlock = BlocklyNamespace.Block & {
  extraState_?: BlockExtraState
}

// One line per row of the block: words are labels, `{name}` is the field or the input of
// the catalog with that name. A word starting with `~` shows only in the bank.
export const BLOCK_SHAPES: Record<BlockType, string> = {
  'show-text': 'mostrar {text}',
  'show-value': 'mostrar {value}',
  'read-input': 'ler entrada {question}',
  text: '~texto {text}',
  'join-texts': '~juntar {a} + {b}',
  'text-length': 'tamanho de {text}',
  'char-at': 'letra na posição {text} · {position}',
  'create-variable': 'definir {name} = {value}',
  'set-variable': 'mudar {name} para {value}',
  'change-variable': 'alterar {name} + {value}',
  'get-variable': '~variável {name}',
  number: '~número {value}',
  calculate: '~calcular {a} {operator} {b}',
  remainder: 'resto de {a} ÷ {b}',
  round: 'arredondar {value}',
  compare: '~comparar {a} {operator} {b}',
  'combine-conditions': '~combinar {a} {operator} {b}',
  negate: 'negar {condition}',
  boolean: '~booleano {value}',
  if: 'se {condition}\n{body}',
  'if-else': 'se / senão {condition}\n{body}\nsenão\n{else}',
  'repeat-times': 'repetir {times} vezes\n{body}',
  while: 'enquanto {condition}\n{body}',
  'create-list': 'criar lista {items}',
  'get-list-item': 'item de {list} · {position}',
  'add-list-item': 'adicionar {value} à lista {list}',
  'set-list-item': 'definir item {list} · {position} · {value}',
  'list-length': 'tamanho da lista {list}',
}

export const BANK_LIST_ITEMS_COUNT = 3

/** What an empty socket asks for, by the name of its input. */
const SOCKET_PLACEHOLDERS: Record<string, string> = {
  value: 'valor',
  a: 'a',
  b: 'b',
  condition: 'condição',
  text: 'texto',
  position: 'posição',
  list: 'lista',
  times: 'vezes',
  item: 'item',
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

export const COMPACT_QUERY = '(max-width: 1023px)'
export const COMPACT_MAX_DISPLAY_LENGTH = 14

const LOCK_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#f2f5f4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
)}`

function createBadgeIcon(badge: string) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="22"><rect width="28" height="22" rx="11" fill="#0b0e0f" fill-opacity=".55"/><text x="14" y="15" font-family="Poppins, sans-serif" font-size="12" font-weight="500" fill="#f2f5f4" text-anchor="middle">${badge}</text></svg>`,
  )}`
}

export function isCompactViewport() {
  return Boolean(globalThis.window?.matchMedia?.(COMPACT_QUERY).matches)
}

export function isValidVariableName(name: string) {
  try {
    BlockAssembly.create({
      stacks: [[{ id: 'variable', type: 'create-variable', fields: { name } }]],
    })

    return true
  } catch {
    return false
  }
}

/** Keeps a block with a single field drawn as a block, not as a white input. */
function createField(Blockly: Blockly, type: BlockType, name: string) {
  const field = createInput(Blockly, type, name)
  Object.assign(field, { isFullBlockField: () => false })

  return field
}

function createInput(Blockly: Blockly, type: BlockType, name: string) {
  const definition = BlockCatalog.get(type).fields[name]

  switch (definition.kind) {
    case 'number':
      // "Infinity" is typable, and no assembly takes it.
      return new Blockly.FieldNumber(0, undefined, undefined, undefined, (value) =>
        Number.isFinite(value) ? value : null,
      )
    case 'boolean':
      return new Blockly.FieldDropdown([
        ['verdadeiro', 'TRUE'],
        ['falso', 'FALSE'],
      ])
    case 'operator':
      return new Blockly.FieldDropdown(
        definition.operators.map((value) => [value, value]),
      )
    case 'variable':
      return new Blockly.FieldTextInput('nome', (value) =>
        isValidVariableName(value) ? value : null,
      )
    case 'text':
      return new Blockly.FieldTextInput(name === 'question' ? 'Pergunta' : 'texto')
  }
}

type RowFields = [BlocklyNamespace.Field | string, string | undefined][]

function appendFields(input: BlocklyNamespace.Input, fields: RowFields) {
  for (const [field, name] of fields) input.appendField(field, name)
}

function appendConnection(
  block: ShapedBlock,
  type: BlockType,
  name: string,
  fields: RowFields,
) {
  if (BlockCatalog.get(type).statements.includes(name)) {
    appendFields(block.appendStatementInput(name), fields)
    return
  }

  appendFields(block.appendValueInput(name), fields)
}

function appendListItems(block: ShapedBlock, count: number, fields: RowFields) {
  for (let index = 0; index < count; index++) {
    appendFields(block.appendValueInput(`item${index}`), index === 0 ? fields : [])
  }
}

function createLabel(Blockly: Blockly, block: ShapedBlock, token: string): RowFields {
  const isBankOnly = token.startsWith('~')
  if (isBankOnly && !block.isInFlyout) return []

  return [[new Blockly.FieldLabel(token.replace('~', '')), undefined]]
}

/** Consecutive words are one label: apart, each would take the gap of a field. */
function appendLabel(
  Blockly: Blockly,
  block: ShapedBlock,
  pending: RowFields,
  token: string,
): RowFields {
  const [label] = createLabel(Blockly, block, token)
  if (!label) return pending

  const [previous, name] = pending.at(-1) ?? []
  const isWord = previous && !name && typeof previous !== 'string'
  if (!isWord) return [...pending, label]

  const words = `${previous.getText()} ${(label[0] as BlocklyNamespace.Field).getText()}`
  return [...pending.slice(0, -1), [new Blockly.FieldLabel(words), undefined]]
}

type Row = { block: ShapedBlock; type: BlockType; pending: RowFields }

/** Places a `{name}` of the shape and returns the fields still waiting for a row. */
function appendPlaceholder(Blockly: Blockly, row: Row, name: string): RowFields {
  const { block, type, pending } = row

  if (name in BlockCatalog.get(type).fields) {
    return [...pending, [createField(Blockly, type, name), name]]
  }

  if (name !== 'items') {
    appendConnection(block, type, name, pending)
    return []
  }

  const count = block.extraState_?.itemsCount ?? 0
  appendListItems(block, count, pending)

  return count > 0 ? [] : pending
}

/** Builds the rows of a block; the labels wait for the connection that follows them. */
function buildShape(Blockly: Blockly, block: ShapedBlock, type: BlockType) {
  let pending: RowFields = []

  for (const [index, line] of BLOCK_SHAPES[type].split('\n').entries()) {
    let hasSocket = false

    for (const token of line.split(/\s+/).filter(Boolean)) {
      const name = token.match(/^\{(\w+)\}$/)?.[1]
      if (name && !(name in BlockCatalog.get(type).fields)) hasSocket = true

      pending = name
        ? appendPlaceholder(Blockly, { block, type, pending }, name)
        : appendLabel(Blockly, block, pending, token)
    }

    // The words that close a line stay on it, not beside the body under it.
    if (hasSocket && pending.length > 0 && BLOCK_SHAPES[type].split('\n')[index + 1]) {
      appendFields(block.appendDummyInput(`tail${index}`), pending)
      pending = []
    }
  }

  if (pending.length > 0) appendFields(block.appendDummyInput('tail'), pending)
}

function limitDisplayLength(block: ShapedBlock) {
  if (!isCompactViewport()) return

  for (const input of block.inputList) {
    for (const field of input.fieldRow) {
      // Only names and values are cut: the words of a block are read whole.
      if (field.name) field.maxDisplayLength = COMPACT_MAX_DISPLAY_LENGTH
    }
  }
}

function lockFields(Blockly: Blockly, block: ShapedBlock, names: string[]) {
  for (const name of names) {
    const field = block.getField(name)
    const input = block.inputList.find((item) => field && item.fieldRow.includes(field))
    if (!field || !input) continue

    field.EDITABLE = false
    // A click opens the editor of any clickable field, editable or not.
    Object.assign(field, { isClickable: () => false })
    const lock = new Blockly.FieldImage(LOCK_ICON, 12, 12, 'Campo fixo')
    input.insertFieldAt(input.fieldRow.indexOf(field), lock)
  }
}

function addBadge(Blockly: Blockly, block: ShapedBlock, badge: string) {
  // A row of its own puts the badge after the last socket.
  const icon = new Blockly.FieldImage(createBadgeIcon(badge), 28, 22, badge)
  block.appendDummyInput('badge').appendField(icon)
}

function applyExtraState(Blockly: Blockly, block: ShapedBlock, type: BlockType) {
  const state = block.extraState_ ?? {}

  if (type === 'create-list') {
    for (const input of [...block.inputList]) block.removeInput(input.name)
    buildShape(Blockly, block, type)
  }

  lockFields(Blockly, block, state.lockedFields ?? [])
  limitDisplayLength(block)
  if (state.badge && block.isInFlyout) addBadge(Blockly, block, state.badge)
}

function hasLockedBelow(block: BlocklyNamespace.Block) {
  for (let next = block.getNextBlock(); next; next = next.getNextBlock()) {
    if (!next.isOwnMovable()) return true
  }

  return false
}

/**
 * Blockly takes the blocks under a block along when it is dragged or deleted, locked ones
 * included. A block with locked ones below leaves alone, and they stay where they are.
 */
function protectLockedBlocks(Blockly: Blockly, block: ShapedBlock) {
  const { unplug } = block
  block.unplug = (healStack?: boolean) => {
    if (!healStack || !hasLockedBelow(block)) return unplug.call(block, healStack)

    const previous = block.previousConnection?.targetConnection
    const next = block.nextConnection?.targetConnection
    if (!next) return

    next.disconnect()
    unplug.call(block, false)
    previous?.connect(next)
  }

  class HealingDragStrategy extends Blockly.dragging.BlockDragStrategy {
    protected shouldHealStack(event: PointerEvent | KeyboardEvent | undefined) {
      return hasLockedBelow(this.block) || super.shouldHealStack(event)
    }
  }

  const blockSvg = block as unknown as BlocklyNamespace.BlockSvg
  blockSvg.setDragStrategy?.(new HealingDragStrategy(blockSvg))
}

function createBlockShape(Blockly: Blockly, type: BlockType) {
  const { category, shape } = BlockCatalog.get(type)

  return {
    init(this: ShapedBlock) {
      buildShape(Blockly, this, type)
      limitDisplayLength(this)
      this.setInputsInline(true)
      protectLockedBlocks(Blockly, this)
      this.setStyle(`${category}_blocks`)

      if (shape === 'value') {
        this.setOutput(true)
        return
      }

      this.setPreviousStatement(true)
      this.setNextStatement(true)
    },
    saveExtraState(this: ShapedBlock) {
      const { badge, ...state } = this.extraState_ ?? {}

      return Object.keys(state).length > 0 ? state : null
    },
    loadExtraState(this: ShapedBlock, state: BlockExtraState) {
      this.extraState_ = state
      applyExtraState(Blockly, this, type)
    },
  }
}

export function defineBlockShapes(Blockly: Blockly) {
  for (const type of BlockCatalog.types) {
    Blockly.Blocks[type] = createBlockShape(Blockly, type)
  }
}

function createPlaceholder(text: string, path: SVGGraphicsElement) {
  const { x, y, width, height } = path.getBBox()
  const label = document.createElementNS(SVG_NAMESPACE, 'text')
  label.setAttribute('class', 'sd-placeholder')
  label.setAttribute('x', String(x + width / 2))
  label.setAttribute('y', String(y + height / 2))
  label.setAttribute('aria-hidden', 'true')
  label.textContent = text

  return label
}

/** What the empty socket of an input expects. */
export function getPlaceholder(inputName: string) {
  return SOCKET_PLACEHOLDERS[inputName.replace(/\d+$/, '')]
}

/** Writes inside every empty socket what it expects; Blockly leaves them blank. */
export function labelEmptySockets(workspace: BlocklyNamespace.Workspace) {
  for (const block of workspace.getAllBlocks(false) as BlocklyNamespace.BlockSvg[]) {
    const root = block.getSvgRoot?.()
    if (!root) continue

    for (const label of root.querySelectorAll(':scope > .sd-placeholder')) label.remove()
    // The renderer keeps the outline of each empty socket under the name of its input.
    const { outlines } = block.pathObject as unknown as {
      outlines?: Map<string, SVGGraphicsElement>
    }

    for (const [name, path] of outlines ?? []) {
      const text = getPlaceholder(name)
      if (text && typeof path.getBBox === 'function')
        root.appendChild(createPlaceholder(text, path))
    }
  }
}
