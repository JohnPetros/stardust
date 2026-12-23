import type * as BlocklyNamespace from 'blockly/core'

import {
  type BlockActivity,
  type BlockAssembly,
  BlockCatalog,
} from '@stardust/core/lesson/structures'
import type { BlockCategory, BlockType } from '@stardust/core/lesson/types'

import { BANK_LIST_ITEMS_COUNT, isCompactViewport } from './blockShapes'

export const CATEGORY_NAMES: Record<BlockCategory, string> = {
  messages: 'Mensagens',
  text: 'Texto',
  variables: 'Variáveis',
  numbers: 'Números e operações',
  logic: 'Lógica e comparações',
  control: 'Condições e repetições',
  lists: 'Listas',
}

export const EXHAUSTED_REASON = 'MAX_REACHED'

const BANK_WIDTH = 432
const BANK_MAX_SHARE = 0.45
const COMPACT_BANK_WIDTH = 304
const COMPACT_RAIL_WIDTH = 52

function createBankBlock(
  activity: BlockActivity,
  assembly: BlockAssembly,
  type: BlockType,
) {
  const remaining = activity.remainingCount(type, assembly)
  const extraState = {
    ...(type === 'create-list' ? { itemsCount: BANK_LIST_ITEMS_COUNT } : {}),
    ...(remaining === null ? {} : { badge: `×${remaining}` }),
  }

  return {
    kind: 'block',
    type,
    ...(Object.keys(extraState).length > 0 ? { extraState } : {}),
    ...(remaining === 0 ? { disabledReasons: [EXHAUSTED_REASON] } : {}),
  }
}

function getAllowedCategories(activity: BlockActivity) {
  return BlockCatalog.categories
    .map(({ category, types }) => ({
      category,
      types: types.filter((type) => activity.allowedTypes.includes(type)),
    }))
    .filter(({ types }) => types.length > 0)
}

/**
 * Wide screens keep the whole bank open, with a heading per category. Compact screens
 * show a rail of categories that opens a panel over the assembly.
 */
export function createBlockToolbox(
  activity: BlockActivity,
  assembly: BlockAssembly,
  isCompact = false,
): BlocklyNamespace.utils.toolbox.ToolboxDefinition {
  const categories = getAllowedCategories(activity)
  const createBlocks = (types: BlockType[]) =>
    types.map((type) => createBankBlock(activity, assembly, type))

  if (!isCompact) {
    return {
      kind: 'flyoutToolbox',
      contents: categories.flatMap(({ category, types }) => [
        { kind: 'label', text: CATEGORY_NAMES[category] },
        ...createBlocks(types),
      ]),
    }
  }

  return {
    kind: 'categoryToolbox',
    contents: categories.map(({ category, types }) => ({
      kind: 'category',
      name: CATEGORY_NAMES[category],
      categorystyle: `${category}_category`,
      cssConfig: { icon: `sd-chip sd-chip-${category}` },
      contents: [
        { kind: 'label', text: CATEGORY_NAMES[category] },
        ...createBlocks(types),
      ],
    })),
  }
}

/** The bank has the width of the design, not only of its widest block. */
function getBankWidth(containerWidth: number) {
  if (isCompactViewport()) {
    return Math.min(COMPACT_BANK_WIDTH, containerWidth - COMPACT_RAIL_WIDTH)
  }

  return Math.min(BANK_WIDTH, Math.round(containerWidth * BANK_MAX_SHARE))
}

const BANK_GAP = 10

export function createBankFlyout(Blockly: typeof BlocklyNamespace) {
  return class BankFlyout extends Blockly.VerticalFlyout {
    /** Below 1 when the widest block does not fit the bank of a compact screen. */
    private fitScale = 1

    constructor(options: BlocklyNamespace.Options) {
      super(options)
      Object.assign(this, { GAP_Y: BANK_GAP })
    }

    override getFlyoutScale() {
      return this.targetWorkspace.scale * this.fitScale
    }

    private getContentWidth() {
      const widths = this.getContents().map((item) =>
        item.getElement().getBoundingRectangle().getWidth(),
      )

      return Math.max(0, ...widths) + this.MARGIN * 1.5 + this.tabWidth_
    }

    protected override reflowInternal_() {
      const container = this.targetWorkspace.getParentSvg().getBoundingClientRect()
      const width = getBankWidth(container.width)
      const room = width - Blockly.Scrollbar.scrollbarThickness
      const needed = this.getContentWidth() * this.targetWorkspace.scale
      this.fitScale = isCompactViewport() && room > 0 ? Math.min(1, room / needed) : 1
      super.reflowInternal_()
      if (this.width_ >= width) return

      this.width_ = width
      this.position()
      this.targetWorkspace.resizeContents()
      this.targetWorkspace.recordDragTargets()
    }
  }
}
