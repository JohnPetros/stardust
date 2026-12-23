import type * as BlocklyNamespace from 'blockly/core'

import { getPlaceholder } from './blockShapes'

export const BLOCK_RENDERER = 'sd-zelos'

// The average advance of the placeholder text, at its 11px, and the air around it.
const CHARACTER_WIDTH = 6.5
const PLACEHOLDER_PADDING = 12

export function getSocketWidth(inputName: string) {
  const text = getPlaceholder(inputName)

  return text ? text.length * CHARACTER_WIDTH + PLACEHOLDER_PADDING : 0
}

let isRegistered = false

/** Zelos, with every empty socket as wide as the word written inside it. */
export function registerBlockRenderer(Blockly: typeof BlocklyNamespace) {
  if (isRegistered) return BLOCK_RENDERER

  class SocketRenderInfo extends Blockly.zelos.RenderInfo {
    override addInput_(
      input: BlocklyNamespace.Input,
      row: BlocklyNamespace.blockRendering.Row,
    ) {
      super.addInput_(input, row)
      const socket = row.elements.at(-1)
      if (!socket || !Blockly.blockRendering.Types.isInlineInput(socket)) return
      if (input.connection?.targetBlock()) return

      socket.width = Math.max(socket.width, getSocketWidth(input.name))
    }
  }

  class SocketRenderer extends Blockly.zelos.Renderer {
    protected override makeRenderInfo_(block: BlocklyNamespace.BlockSvg) {
      return new SocketRenderInfo(this, block)
    }
  }

  Blockly.blockRendering.register(BLOCK_RENDERER, SocketRenderer)
  isRegistered = true

  return BLOCK_RENDERER
}
