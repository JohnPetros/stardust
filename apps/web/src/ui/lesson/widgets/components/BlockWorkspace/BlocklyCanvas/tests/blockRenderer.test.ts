import * as Blockly from 'blockly/core'

import {
  BLOCK_RENDERER,
  getSocketWidth,
  registerBlockRenderer,
} from '../blockly/blockRenderer'

// The Node entry of `blockly/core` brings its own jsdom; this is the browser build.
jest.mock('blockly/core', () =>
  jest.requireActual(
    '../../../../../../../../node_modules/blockly/blockly_compressed.js',
  ),
)

describe('blockRenderer', () => {
  it('should give a longer word a wider socket', () => {
    expect(getSocketWidth('condition')).toBeGreaterThan(getSocketWidth('value'))
    expect(getSocketWidth('item2')).toBe(getSocketWidth('item'))
    expect(getSocketWidth('body')).toBe(0)
  })

  it('should register the renderer once', () => {
    expect(registerBlockRenderer(Blockly)).toBe(BLOCK_RENDERER)
    expect(registerBlockRenderer(Blockly)).toBe(BLOCK_RENDERER)
    expect(Blockly.registry.hasItem(Blockly.registry.Type.RENDERER, BLOCK_RENDERER)).toBe(
      true,
    )
  })
})
