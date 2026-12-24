import type * as BlocklyNamespace from 'blockly/core'

import { BlockCatalog } from '@stardust/core/lesson/structures'
import type { BlockCategory } from '@stardust/core/lesson/types'

type Blockly = typeof BlocklyNamespace

// Values of the `--color-block-*` tokens of the Doop canvas `StarDust`. Blockly parses the
// colours itself, so they cannot be CSS variables.
export const BLOCK_COLOURS: Record<BlockCategory, string> = {
  messages: '#007849',
  text: '#176b62',
  variables: '#795333',
  numbers: '#385a88',
  logic: '#65528d',
  control: '#826224',
  lists: '#35657a',
}

const FLAT_FIELD_STYLES = 'fill: transparent !important;'

// The icon of each category in the rail of the compact bank.
const CHIP_ICON_PATHS: Record<BlockCategory, string> = {
  messages: 'M4 5h16v11H9l-5 4z',
  text: 'M5 7V5h14v2M12 5v14M9 19h6',
  variables:
    'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M9 9l6 6M15 9l-6 6',
  numbers: 'M5 9h14M5 15h14M10 4L8 20M16 4l-2 16',
  logic: 'M12 4l8 8-8 8-8-8z',
  control: 'M17 3l4 4-4 4M3 11V9a2 2 0 0 1 2-2h16M7 21l-4-4 4-4M21 13v2a2 2 0 0 1-2 2H3',
  lists: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
}

function createChipIcon(category: BlockCategory) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#f2f5f4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${CHIP_ICON_PATHS[category]}"/></svg>`,
  )}`
}

/** An exhausted block of the bank keeps its colour, only dimmed, without a pattern. */
function createDisabledStyles() {
  return Object.entries(BLOCK_COLOURS)
    .map(
      ([category, colour]) =>
        `.${category}_blocks.blocklyDisabledPattern > .blocklyPath:not(.blocklyPathSelected) { fill: ${colour} !important; }`,
    )
    .join('\n')
}

/** A value plugged into another block is one pill: no box around its field. */
function createDockedStyles() {
  const values = BlockCatalog.types
    .filter((type) => BlockCatalog.get(type).shape === 'value')
    .map((type) => `.${type}`)
    .join(', ')
  const docked = `.blocklyBlock .blocklyBlock:is(${values})`

  return `${docked} > .blocklyEditableField > rect,
${docked} > .blocklyField > .blocklyFieldRect { fill: transparent !important; }
${docked} > .blocklyPath {
  stroke: color-mix(in srgb, var(--theme-text-primary) 25%, transparent);
}`
}

const CSS = `
.blocklySvg { background-color: transparent; }
.blocklyMainBackground { stroke: none; }
.blocklyText { fill: var(--theme-text-primary) !important; font-size: 13px; }
.blocklyEditableField .blocklyText,
.blocklyInputField .blocklyText,
.blocklyDropdownField .blocklyText { font-weight: 400; font-size: 12px; }
.blocklyEditableField > rect, .blocklyFieldRect {
  fill: color-mix(in srgb, var(--theme-canvas) 65%, transparent) !important;
}
.blocklyNonEditableField > rect { ${FLAT_FIELD_STYLES} }
/* A locked field is plain text next to its padlock. */
.blocklyBlock .blocklyInputField:not(.blocklyEditableField) > rect { ${FLAT_FIELD_STYLES} }
.blocklyOutlinePath {
  fill: transparent !important;
  stroke: color-mix(in srgb, var(--theme-text-primary) 60%, transparent) !important;
  stroke-width: 1.5px;
  stroke-dasharray: 4 3;
}
.blocklyDisabled, .blocklyDisabledPattern { opacity: 0.45; }
/* An exhausted block of the bank does not react to the pointer; the keyboard still shows where it is. */
.blocklyFlyout .blocklyDisabled { cursor: default; }
.blocklyFlyout .blocklyDisabled > .blocklyPathSelected { display: none; }
.blocklyKeyboardNavigation .blocklyFlyout .blocklyDisabled > .blocklyPathSelected { display: inline; }
.sd-placeholder {
  fill: var(--theme-text-primary);
  font-size: 11px;
  font-weight: 400;
  text-anchor: middle;
  dominant-baseline: central;
  pointer-events: none;
}
.blocklyMainWorkspaceScrollbar { display: none; }
${createDockedStyles()}
${createDisabledStyles()}
.sd-loose > .blocklyPath { stroke: var(--theme-reward) !important; stroke-width: 3px; }
.sd-error > .blocklyPath { stroke: var(--theme-danger) !important; stroke-width: 3px; }
.blocklyFlyoutLabelText {
  fill: var(--theme-text-secondary) !important;
  font-size: 12px;
  font-weight: 400;
}
.blocklyFlyoutScrollbar .blocklyScrollbarHandle { width: 4px; }
.blocklyFlyoutBackground {
  fill: var(--theme-surface);
  fill-opacity: 1;
  stroke: var(--theme-border-quiet);
}
.blocklyToolbox {
  background-color: var(--theme-surface);
  border-right: 1px solid var(--theme-border-quiet);
  width: 52px;
  padding: 4px;
}
.blocklyToolboxCategory {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  margin-bottom: 4px;
  padding: 0;
  border: 0 !important;
  border-radius: 8px;
}
.blocklyTreeRowContentContainer { display: flex; justify-content: center; }
.blocklyToolboxCategoryLabel {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.blocklyToolboxSelected { background-color: var(--theme-border-quiet) !important; }
.sd-chip {
  display: flex;
  visibility: visible;
  width: 28px;
  height: 28px;
  border-radius: 4px;
}
${Object.entries(BLOCK_COLOURS)
  .map(
    ([category, colour]) => `.sd-chip-${category} {
  background: ${colour} url("${createChipIcon(category as BlockCategory)}") center / 16px no-repeat;
}`,
  )
  .join('\n')}
[data-flat-fields='true'] .blocklyEditableField > rect,
[data-flat-fields='true'] .blocklyFieldRect { ${FLAT_FIELD_STYLES} }
`

let registeredTheme: BlocklyNamespace.Theme | null = null

function createStyles() {
  const blockStyles: Record<string, Partial<BlocklyNamespace.Theme.BlockStyle>> = {}
  const categoryStyles: Record<string, BlocklyNamespace.Theme.CategoryStyle> = {}

  for (const { category } of BlockCatalog.categories) {
    const colour = BLOCK_COLOURS[category]
    blockStyles[`${category}_blocks`] = {
      colourPrimary: colour,
      colourSecondary: colour,
      colourTertiary: colour,
    }
    categoryStyles[`${category}_category`] = { colour }
  }

  return { blockStyles, categoryStyles }
}

/** Registers the styles and the theme once; it must run before the first injection. */
export function createBlockTheme(Blockly: Blockly) {
  if (registeredTheme) return registeredTheme

  Blockly.Css.register(CSS)
  registeredTheme = Blockly.Theme.defineTheme('stardust', {
    name: 'stardust',
    ...createStyles(),
    componentStyles: {
      workspaceBackgroundColour: 'transparent',
      flyoutOpacity: 1,
      insertionMarkerColour: '#f2f5f4',
      insertionMarkerOpacity: 0.3,
      scrollbarColour: '#667778',
      scrollbarOpacity: 0.6,
    },
    fontStyle: { family: 'Poppins, system-ui, sans-serif', weight: '600', size: 10 },
  })

  return registeredTheme
}
