import * as Blockly from 'blockly/core'

import type {
  BlockAssemblyDto,
  BlockDto,
  BlockFieldValue,
} from '@stardust/core/global/entities/dtos'
import { BlockCatalog } from '@stardust/core/lesson/structures'
import type { BlockType } from '@stardust/core/lesson/types'

import { toAssemblyDto, toBlocklyState } from '../blockly/assemblyMapper'
import { defineBlockShapes } from '../blockly/blockShapes'

function createFields(type: BlockType) {
  const values = { number: 3, boolean: true, variable: 'total', text: 'olá' }

  return Object.fromEntries(
    Object.entries(BlockCatalog.get(type).fields).map(([name, definition]) => [
      name,
      definition.kind === 'operator' ? definition.operators[1] : values[definition.kind],
    ]),
  ) as Record<string, BlockFieldValue>
}

/** A block of the type with every field, input and body of the catalog filled. */
function createBlock(type: BlockType, id: string): BlockDto {
  const { inputs, statements } = BlockCatalog.get(type)
  const fields = createFields(type)
  const names =
    type === 'create-list' ? ['item0', 'item1'] : inputs.map((input) => input.name)
  const children = names.map((name) => [name, createBlock('number', `${id}-${name}`)])
  const bodies = statements.map((name) => [
    name,
    [
      createBlock('show-text', `${id}-${name}-1`),
      createBlock('show-text', `${id}-${name}-2`),
    ],
  ])

  return {
    id,
    type,
    ...(Object.keys(fields).length > 0 ? { fields } : {}),
    ...(children.length > 0 ? { inputs: Object.fromEntries(children) } : {}),
    ...(bodies.length > 0 ? { statements: Object.fromEntries(bodies) } : {}),
    ...(type === 'create-list' ? { itemsCount: 2 } : {}),
  }
}

function roundTrip(dto: BlockAssemblyDto) {
  const workspace = new Blockly.Workspace()
  Blockly.serialization.workspaces.load(toBlocklyState(dto), workspace)
  const saved = toAssemblyDto(Blockly.serialization.workspaces.save(workspace))
  workspace.dispose()

  return saved
}

// The Node entry of `blockly/core` brings its own jsdom; this is the browser build.
jest.mock('blockly/core', () =>
  jest.requireActual(
    '../../../../../../../../node_modules/blockly/blockly_compressed.js',
  ),
)

describe('assemblyMapper', () => {
  beforeAll(() => defineBlockShapes(Blockly))

  it.each([...BlockCatalog.types])('should keep a %s block through Blockly', (type) => {
    const dto = { stacks: [[{ ...createBlock(type, 'root'), x: 16, y: 16 }]] }

    expect(roundTrip(dto)).toEqual(dto)
  })

  it('should keep the order of the stack, loose stacks and their positions', () => {
    const dto = {
      stacks: [
        [
          { ...createBlock('show-text', 'a'), x: 40, y: 24 },
          createBlock('show-value', 'b'),
        ],
        [{ ...createBlock('number', 'c'), x: 200, y: 120 }],
      ],
    }

    expect(roundTrip(dto)).toEqual(dto)
  })

  it('should keep the locks of a block', () => {
    const dto = {
      stacks: [
        [
          {
            ...createBlock('create-variable', 'a'),
            x: 16,
            y: 16,
            isLocked: true,
            lockedFields: ['name'],
          },
        ],
      ],
    }

    expect(roundTrip(dto)).toEqual(dto)
  })

  it('should place stacks without position one below the other', () => {
    const state = toBlocklyState({
      stacks: [[createBlock('number', 'a')], [createBlock('number', 'b')]],
    })

    const [first, second] = state.blocks?.blocks ?? []
    expect(second.y).toBeGreaterThan(first.y as number)
  })

  it('should map an empty assembly', () => {
    expect(roundTrip({ stacks: [] })).toEqual({ stacks: [] })
  })
})
