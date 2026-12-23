import type * as BlocklyNamespace from 'blockly/core'

import { COMPACT_MAX_DISPLAY_LENGTH, isCompactViewport } from './blockShapes'

// Names and values stay recognisable while the canvas can still be drawn smaller.
const READABLE_DISPLAY_LENGTH = 5
const MIN_DISPLAY_LENGTH = 2
const MIN_SCALE = 0.75
/** The margin the assembly keeps on both sides of the canvas. */
const EDGES = 24

type Blockly = typeof BlocklyNamespace

/** A block that is not plugged into a socket starts a row of its own. */
function getRows(workspace: BlocklyNamespace.WorkspaceSvg) {
  return workspace
    .getAllBlocks(false)
    .filter((block) => !block.outputConnection?.targetBlock())
}

/** The block of a row and the values plugged into it. */
function getRowBlocks(block: BlocklyNamespace.Block): BlocklyNamespace.Block[] {
  const values = block.inputList.flatMap((input) => {
    const target = input.connection?.targetBlock()

    return target?.outputConnection ? getRowBlocks(target) : []
  })

  return [block, ...values]
}

/** Where the row ends, counted from the start of its stack. */
function getRight(block: BlocklyNamespace.BlockSvg) {
  const start = block.getRootBlock().getRelativeToSurfaceXY().x

  return block.getRelativeToSurfaceXY().x - start + block.width
}

function getWidest(workspace: BlocklyNamespace.WorkspaceSvg) {
  let widest: BlocklyNamespace.BlockSvg | null = null

  for (const block of getRows(workspace)) {
    if (!widest || getRight(block) > getRight(widest)) widest = block
  }

  return widest
}

/** The names and values of the fields, which can be cut; the words of a block cannot. */
function getValueFields(blocks: BlocklyNamespace.Block[]) {
  return blocks.flatMap((block) =>
    block.inputList.flatMap((input) => input.fieldRow.filter((field) => field.name)),
  )
}

function getShownLength(field: BlocklyNamespace.Field) {
  return Math.min(field.getText().length, field.maxDisplayLength)
}

function setDisplayLength(
  Blockly: Blockly,
  field: BlocklyNamespace.Field,
  length: number,
) {
  if (field.maxDisplayLength === length) return

  field.maxDisplayLength = length
  field.forceRerender()
  Blockly.renderManagement.triggerQueuedRenders()
}

/** Cuts the longest text of the block, and tells when there is nothing left to cut. */
function cutLongestText(
  Blockly: Blockly,
  block: BlocklyNamespace.BlockSvg,
  shortest: number,
) {
  const fields = getValueFields(getRowBlocks(block))
  const longest = fields.sort((a, b) => getShownLength(b) - getShownLength(a))[0]
  if (!longest || getShownLength(longest) <= shortest) return false

  setDisplayLength(Blockly, longest, getShownLength(longest) - 1)
  return true
}

/** Cuts texts until every row is at most this wide, or nothing is left to cut. */
function cutToWidth(
  Blockly: Blockly,
  workspace: BlocklyNamespace.WorkspaceSvg,
  width: number,
  shortest: number,
) {
  let widest = getWidest(workspace)
  while (widest && getRight(widest) > width) {
    if (!cutLongestText(Blockly, widest, shortest)) break
    widest = getWidest(workspace)
  }
}

/**
 * A compact canvas has no room to scroll sideways: the texts are cut until every block
 * fits, what still does not fit is drawn smaller, down to 75%, and beyond that the texts
 * are cut further. The full texts stay in the
 * accessible names and in the code.
 */
export function fitBlocksToWidth(
  Blockly: Blockly,
  workspace: BlocklyNamespace.WorkspaceSvg,
) {
  if (!isCompactViewport() || workspace.isDragging()) return

  const { width } = workspace.getMetricsManager().getViewMetrics()
  if (width <= EDGES) return

  const available = width - EDGES
  for (const field of getValueFields(workspace.getAllBlocks(false))) {
    setDisplayLength(Blockly, field, COMPACT_MAX_DISPLAY_LENGTH)
  }

  cutToWidth(Blockly, workspace, available, READABLE_DISPLAY_LENGTH)
  cutToWidth(Blockly, workspace, available / MIN_SCALE, MIN_DISPLAY_LENGTH)

  const widest = getWidest(workspace)
  const needed = widest ? getRight(widest) : 0
  const scale = needed > available ? Math.max(MIN_SCALE, available / needed) : 1
  if (workspace.scale === scale) return

  workspace.setScale(scale)
  workspace.scroll(0, 0)
}
