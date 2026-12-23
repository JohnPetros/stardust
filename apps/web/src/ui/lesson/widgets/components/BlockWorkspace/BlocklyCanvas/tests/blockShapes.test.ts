import * as Blockly from 'blockly/core'

import { BlockCatalog } from '@stardust/core/lesson/structures'

import {
  BLOCK_SHAPES,
  defineBlockShapes,
  isValidVariableName,
} from '../blockly/blockShapes'

// The Node entry of `blockly/core` brings its own jsdom; this is the browser build.
jest.mock('blockly/core', () =>
  jest.requireActual(
    '../../../../../../../../node_modules/blockly/blockly_compressed.js',
  ),
)

describe('blockShapes', () => {
  let workspace: Blockly.Workspace

  beforeAll(() => defineBlockShapes(Blockly))

  beforeEach(() => {
    workspace = new Blockly.Workspace()
  })

  afterEach(() => workspace.dispose())

  it('should draw the same types the catalog lists', () => {
    expect(Object.keys(BLOCK_SHAPES).sort()).toEqual([...BlockCatalog.types].sort())
    expect(BlockCatalog.types).toHaveLength(28)
  })

  it.each([...BlockCatalog.types])(
    'should give %s the fields, inputs and bodies of the catalog',
    (type) => {
      const definition = BlockCatalog.get(type)

      const block = workspace.newBlock(type)

      const fields = block.inputList
        .flatMap((input) => input.fieldRow)
        .flatMap((field) => (field.name ? [field.name] : []))
      const inputs = block.inputList
        .filter((input) => input.connection)
        .map((input) => input.name)
      expect(fields.sort()).toEqual(Object.keys(definition.fields).sort())
      expect(inputs.sort()).toEqual(
        [...definition.inputs.map(({ name }) => name), ...definition.statements].sort(),
      )
      expect(Boolean(block.outputConnection)).toBe(definition.shape === 'value')
    },
  )

  it('should not let a fixed field be edited', () => {
    const block = workspace.newBlock('create-variable')

    block.loadExtraState?.({ lockedFields: ['name'] })

    expect(block.getField('name')?.EDITABLE).toBe(false)
    expect(block.getField('name')?.isClickable()).toBe(false)
  })

  it('should keep the locked blocks in place when the one above them leaves', () => {
    const first = workspace.newBlock('create-variable')
    const middle = workspace.newBlock('create-variable')
    const locked = workspace.newBlock('create-variable')
    first.nextConnection?.connect(middle.previousConnection as Blockly.Connection)
    middle.nextConnection?.connect(locked.previousConnection as Blockly.Connection)
    locked.setMovable(false)

    middle.dispose(true)

    expect(first.getNextBlock()).toBe(locked)
    expect(locked.isDeadOrDying()).toBe(false)
  })

  it('should delete only the first block of a sequence that has locked ones', () => {
    const first = workspace.newBlock('create-variable')
    const locked = workspace.newBlock('create-variable')
    first.nextConnection?.connect(locked.previousConnection as Blockly.Connection)
    locked.setMovable(false)

    first.dispose(true)

    expect(workspace.getAllBlocks(false)).toEqual([locked])
  })

  it.each(['Infinity', '-Infinity', '1e400', 'abc'])(
    'should not take %s as a number',
    (value) => {
      const block = workspace.newBlock('number')
      block.setFieldValue(12, 'value')

      block.setFieldValue(value, 'value')

      expect(block.getFieldValue('value')).toBe(12)
    },
  )

  it('should accept only valid variable names', () => {
    expect(isValidVariableName('total')).toBe(true)
    expect(isValidVariableName('1 total')).toBe(false)
  })
})
