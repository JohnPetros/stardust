import { createElement } from 'react'
import { act, render } from '@testing-library/react'
import * as Blockly from 'blockly/core'

import { BlockAssembliesFaker } from '@stardust/core/lesson/entities/fakers'
import { BlockActivity, BlockAssembly } from '@stardust/core/lesson/structures'

import { isCompactViewport, labelEmptySockets } from '../blockly/blockShapes'
import { BlocklyCanvasView } from '../BlocklyCanvasView'
import { type BlocklyCanvasParams, useBlocklyCanvas } from '../useBlocklyCanvas'

jest.mock('blockly/core', () => ({
  setLocale: jest.fn(),
  inject: jest.fn(),
  svgResize: jest.fn(),
  Events: { TOOLBOX_ITEM_SELECT: 'toolbox_item_select', BLOCK_DRAG: 'drag' },
  VerticalFlyout: class {},
  renderManagement: { finishQueuedRenders: jest.fn(() => Promise.resolve()) },
  serialization: { workspaces: { load: jest.fn(), save: jest.fn() } },
}))
jest.mock('blockly/msg/pt-br', () => ({}))
jest.mock('../blockly/blockShapes', () => ({
  BANK_LIST_ITEMS_COUNT: 3,
  COMPACT_QUERY: '(max-width: 1023px)',
  defineBlockShapes: jest.fn(),
  labelEmptySockets: jest.fn(),
  isCompactViewport: jest.fn(() => false),
}))
jest.mock('../blockly/fitBlocks', () => ({ fitBlocksToWidth: jest.fn() }))
jest.mock('../blockly/blockRenderer', () => ({
  registerBlockRenderer: () => 'sd-zelos',
}))
jest.mock('../blockly/blockTheme', () => ({ createBlockTheme: jest.fn() }))

type ChangeListener = (event: { type: string; isUiEvent: boolean }) => void

const activity = BlockActivity.create({
  initialAssembly: BlockAssembliesFaker.fakeDto(),
  allowedBlocks: [
    { type: 'number', maxCount: 1 },
    { type: 'show-value' },
    { type: 'create-variable' },
    { type: 'get-variable' },
  ],
})

const assembly = BlockAssembly.create({
  stacks: [[{ id: 'number-1', type: 'number', fields: { value: 1 } }]],
})

function createState(value: number) {
  return {
    blocks: {
      languageVersion: 0,
      blocks: [{ id: 'number-1', type: 'number', fields: { value }, x: 16, y: 16 }],
    },
  }
}

function createBlockMock(id: string) {
  const classList = { toggle: jest.fn() }

  return { id, classList, getSvgRoot: () => ({ classList }) }
}

describe('useBlocklyCanvas', () => {
  let listener: ChangeListener
  let blocks: ReturnType<typeof createBlockMock>[]
  let workspace: Record<string, jest.Mock>
  let toolbox: {
    getSelectedItem: jest.Mock
    getWidth: jest.Mock
    clearSelection: jest.Mock
  }
  let result: ReturnType<typeof useBlocklyCanvas>
  let onChange: jest.Mock

  function Hook(params?: Partial<BlocklyCanvasParams>) {
    const props: BlocklyCanvasParams = {
      assembly,
      activity,
      isReadOnly: false,
      errorBlockId: null,
      looseBlockIds: [],
      onChange,
      ...params,
    }
    const Harness = (harnessProps: BlocklyCanvasParams) => {
      result = useBlocklyCanvas(harnessProps)

      return createElement(BlocklyCanvasView, {
        containerRef: result.containerRef,
        bankWidth: result.bankWidth,
        isDimmed: result.isDimmed,
        isFlat: result.isFlat,
        onBankClose: result.handleBankClose,
      })
    }
    const view = render(createElement(Harness, props))

    return {
      ...view,
      update: (next: Partial<BlocklyCanvasParams>) =>
        view.rerender(createElement(Harness, { ...props, ...next })),
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
    onChange = jest.fn()
    blocks = [createBlockMock('number-1'), createBlockMock('number-2')]
    toolbox = {
      getSelectedItem: jest.fn(() => ({})),
      getWidth: jest.fn(() => 52),
      clearSelection: jest.fn(),
    }
    workspace = {
      addChangeListener: jest.fn((added: ChangeListener) => {
        listener = added
      }),
      removeChangeListener: jest.fn(),
      dispose: jest.fn(),
      isDragging: jest.fn(() => false),
      setIsReadOnly: jest.fn(),
      updateToolbox: jest.fn(),
      getAllBlocks: jest.fn(() => blocks),
      getToolbox: jest.fn(() => toolbox),
      getFlyout: jest.fn(() => ({
        getWidth: () => 304,
        getWorkspace: () => ({ getTopBlocks: () => [] }),
      })),
    }
    jest.mocked(isCompactViewport).mockReturnValue(false)
    jest.mocked(Blockly.inject).mockReturnValue(workspace as never)
    jest.mocked(Blockly.serialization.workspaces.save).mockReturnValue(createState(1))
  })

  it('should inject the workspace with the bank, load the assembly and dispose it', () => {
    const view = Hook()

    expect(Blockly.inject).toHaveBeenCalledTimes(1)
    expect(jest.mocked(Blockly.inject).mock.calls[0][1]).toMatchObject({
      readOnly: false,
      toolbox: { kind: 'flyoutToolbox' },
      maxInstances: { number: 1 },
    })
    expect(Blockly.serialization.workspaces.load).toHaveBeenCalledTimes(1)
    view.unmount()
    expect(workspace.removeChangeListener).toHaveBeenCalledWith(listener)
    expect(workspace.dispose).toHaveBeenCalledTimes(1)
  })

  it('should show no bank and take no edit without an activity', () => {
    Hook({ activity: undefined })

    const options = jest.mocked(Blockly.inject).mock.calls[0][1]
    expect(options).toMatchObject({ readOnly: true })
    expect(options).not.toHaveProperty('toolbox')
    expect(workspace.updateToolbox).not.toHaveBeenCalled()
    expect(result.isFlat).toBe(true)
  })

  it('should tell only the changes the student makes', () => {
    Hook()

    act(() => listener({ type: 'move', isUiEvent: false }))
    expect(onChange).not.toHaveBeenCalled()

    jest.mocked(Blockly.serialization.workspaces.save).mockReturnValue(createState(5))
    act(() => listener({ type: 'click', isUiEvent: true }))
    expect(onChange).not.toHaveBeenCalled()
    act(() => listener({ type: 'change', isUiEvent: false }))

    expect(onChange).toHaveBeenCalledWith({
      stacks: [[{ id: 'number-1', type: 'number', fields: { value: 5 }, x: 16, y: 16 }]],
    })
  })

  it('should label the sockets again only when the blocks may have changed', async () => {
    Hook()
    await act(async () => {})
    jest.mocked(labelEmptySockets).mockClear()

    await act(async () => listener({ type: 'click', isUiEvent: true }))
    expect(labelEmptySockets).not.toHaveBeenCalled()
    await act(async () => listener({ type: 'change', isUiEvent: false }))

    expect(labelEmptySockets).toHaveBeenCalled()
  })

  it('should label the sockets of the bank when it opens, telling no change', async () => {
    Hook()
    await act(async () => {})
    jest.mocked(labelEmptySockets).mockClear()

    await act(async () => listener({ type: 'toolbox_item_select', isUiEvent: true }))

    expect(labelEmptySockets).toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should tell the change of a block dropped where it appeared', () => {
    Hook()
    jest.mocked(Blockly.serialization.workspaces.save).mockReturnValue(createState(5))

    act(() => listener({ type: 'drag', isUiEvent: true }))

    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should not load again the assembly that came from the workspace', () => {
    const view = Hook()

    view.update({
      assembly: BlockAssembly.create({
        stacks: [
          [{ id: 'number-1', type: 'number', fields: { value: 1 }, x: 16, y: 16 }],
        ],
      }),
    })

    expect(Blockly.serialization.workspaces.load).toHaveBeenCalledTimes(1)
  })

  it('should show what is left of a limited block and disable it when exhausted', () => {
    Hook()

    const definition = workspace.updateToolbox.mock.calls[0][0]

    expect(definition.contents).toContainEqual({
      kind: 'block',
      type: 'number',
      extraState: { badge: '×0' },
      disabledReasons: ['MAX_REACHED'],
    })
  })

  it('should turn the workspace read-only while it is locked', () => {
    const view = Hook()

    view.update({ isReadOnly: true })

    expect(workspace.setIsReadOnly).toHaveBeenLastCalledWith(true)
    expect(result.isDimmed).toBe(true)
  })

  it('should outline the block with error and the loose blocks', () => {
    Hook({ errorBlockId: 'number-1', looseBlockIds: ['number-2'] })

    expect(blocks[0].classList.toggle).toHaveBeenCalledWith('sd-error', true)
    expect(blocks[1].classList.toggle).toHaveBeenCalledWith('sd-error', false)
    expect(blocks[1].classList.toggle).toHaveBeenCalledWith('sd-loose', true)
  })

  it('should close the bank panel of a compact screen', () => {
    jest.mocked(isCompactViewport).mockReturnValue(true)
    Hook()

    act(() => listener({ type: 'toolbox_item_select', isUiEvent: true }))
    expect(result.bankWidth).toBe(356)
    act(() => result.handleBankClose())

    expect(toolbox.clearSelection).toHaveBeenCalledTimes(1)
    expect(result.bankWidth).toBeNull()
  })

  it('should tell a failure to read the assembly and read again later', () => {
    const onFailure = jest.fn()
    Hook({ onFailure })
    jest.mocked(Blockly.serialization.workspaces.save).mockImplementationOnce(() => {
      throw new Error('blockly')
    })

    act(() => listener({ type: 'change', isUiEvent: false }))
    expect(onFailure).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
    act(() => listener({ type: 'change', isUiEvent: false }))

    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('should tell a failure to draw the assembly and keep nothing of it', () => {
    const onFailure = jest.fn()
    jest.mocked(Blockly.serialization.workspaces.load).mockImplementationOnce(() => {
      throw new Error('blockly')
    })
    Hook({ onFailure })

    act(() => listener({ type: 'change', isUiEvent: false }))

    expect(onFailure).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
  })
})
