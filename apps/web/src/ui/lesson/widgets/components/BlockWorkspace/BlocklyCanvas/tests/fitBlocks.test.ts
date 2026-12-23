import type * as Blockly from 'blockly/core'

import { isCompactViewport } from '../blockly/blockShapes'
import { fitBlocksToWidth } from '../blockly/fitBlocks'

jest.mock('../blockly/blockShapes', () => ({
  COMPACT_MAX_DISPLAY_LENGTH: 14,
  isCompactViewport: jest.fn(() => true),
}))

const CHARACTER_WIDTH = 10

/** A block as wide as the text its only field shows, plus its words. */
function createBlock(text: string, words: number) {
  const field = {
    name: 'name',
    maxDisplayLength: 50,
    getText: () => text,
    forceRerender: jest.fn(),
  }
  const block = {
    inputList: [{ fieldRow: [field] }],
    outputConnection: null,
    getRootBlock: () => block,
    getRelativeToSurfaceXY: () => ({ x: 0 }),
    get width() {
      return words + Math.min(text.length, field.maxDisplayLength) * CHARACTER_WIDTH
    },
  }

  return { block, field }
}

describe('fitBlocksToWidth', () => {
  const library = {
    renderManagement: { triggerQueuedRenders: jest.fn() },
  } as unknown as typeof Blockly
  let setScale: jest.Mock

  function fit(blocks: ReturnType<typeof createBlock>[], width = 224) {
    const workspace = {
      scale: 1,
      setScale,
      scroll: jest.fn(),
      isDragging: () => false,
      getMetricsManager: () => ({ getViewMetrics: () => ({ width }) }),
      getAllBlocks: () => blocks.map(({ block }) => block),
    }

    fitBlocksToWidth(library, workspace as unknown as Blockly.WorkspaceSvg)
  }

  beforeEach(() => {
    setScale = jest.fn()
    jest.mocked(isCompactViewport).mockReturnValue(true)
  })

  it('should cut the text of a block until it fits', () => {
    const wide = createBlock('combustivel_total', 100)

    fit([wide])

    expect(wide.field.maxDisplayLength).toBe(10)
    expect(setScale).not.toHaveBeenCalled()
  })

  it('should draw smaller what no cut makes fit', () => {
    const wide = createBlock('total_geral', 215)

    fit([wide])

    expect(wide.field.maxDisplayLength).toBe(5)
    expect(setScale).toHaveBeenCalledWith(200 / 265)
  })

  it('should leave a wide screen and a hidden canvas as they are', () => {
    const wide = createBlock('combustivel_total', 500)
    fit([wide], 0)
    jest.mocked(isCompactViewport).mockReturnValue(false)

    fit([wide])

    expect(wide.field.maxDisplayLength).toBe(50)
    expect(setScale).not.toHaveBeenCalled()
  })

  it('should cut further instead of drawing under 75%', () => {
    const wide = createBlock('total_geral', 230)

    fit([wide])

    // At 5 characters it would need 200 / 280, under the floor.
    expect(wide.field.maxDisplayLength).toBe(3)
    expect(setScale).toHaveBeenCalledWith(200 / 260)
  })

  it('should never draw under 75%', () => {
    const wide = createBlock('total_geral', 400)

    fit([wide])

    expect(wide.field.maxDisplayLength).toBe(2)
    expect(setScale).toHaveBeenCalledWith(0.75)
  })
})
