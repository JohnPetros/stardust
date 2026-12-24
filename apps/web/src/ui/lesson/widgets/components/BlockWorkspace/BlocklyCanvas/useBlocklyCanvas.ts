import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import * as Blockly from 'blockly/core'
import * as ptBr from 'blockly/msg/pt-br'

import type { BlockAssemblyDto } from '@stardust/core/global/entities/dtos'
import type { BlockActivity, BlockAssembly } from '@stardust/core/lesson/structures'

import { toAssemblyDto, toBlocklyState } from './blockly/assemblyMapper'
import {
  COMPACT_QUERY,
  defineBlockShapes,
  isCompactViewport,
  labelEmptySockets,
} from './blockly/blockShapes'
import { createBlockTheme } from './blockly/blockTheme'
import {
  createBankFlyout,
  createBlockToolbox,
  EXHAUSTED_REASON,
} from './blockly/blockToolbox'
import { registerBlockRenderer } from './blockly/blockRenderer'
import { fitBlocksToWidth } from './blockly/fitBlocks'

const BLOCKS_MAX_COUNT = 200

export type BlocklyCanvasParams = {
  assembly: BlockAssembly
  /** Without an activity there is no bank and nothing can be edited. */
  activity?: BlockActivity
  isReadOnly: boolean
  errorBlockId: string | null
  looseBlockIds: string[]
  onChange: (dto: BlockAssemblyDto) => void
  /** Blockly threw while reading or drawing the assembly. */
  onFailure?: () => void
}

type WorkspaceRef = RefObject<Blockly.WorkspaceSvg | null>

function saveAssembly(workspace: Blockly.WorkspaceSvg) {
  return toAssemblyDto(Blockly.serialization.workspaces.save(workspace))
}

/** What the workspace holds, or null when Blockly fails to tell it. */
function readAssembly(workspace: Blockly.WorkspaceSvg) {
  try {
    return saveAssembly(workspace)
  } catch {
    return null
  }
}

/** Draws the assembly and returns it as saved, or null when Blockly fails. */
function loadAssembly(workspace: Blockly.WorkspaceSvg, dto: BlockAssemblyDto) {
  try {
    Blockly.serialization.workspaces.load(toBlocklyState(dto), workspace)

    return JSON.stringify(saveAssembly(workspace))
  } catch {
    return null
  }
}

/** Keeps pasting and duplicating within the limits of the activity. */
function getMaxInstances(activity: BlockActivity) {
  return Object.fromEntries(
    activity.dto.allowedBlocks.flatMap(({ type, maxCount }) =>
      maxCount === undefined ? [] : [[type, maxCount]],
    ),
  )
}

function injectWorkspace(container: HTMLDivElement, params: BlocklyCanvasParams) {
  const { activity, assembly } = params
  const isCompact = isCompactViewport()

  Blockly.setLocale(ptBr as unknown as Record<string, string>)
  defineBlockShapes(Blockly)

  return Blockly.inject(container, {
    renderer: registerBlockRenderer(Blockly),
    theme: createBlockTheme(Blockly),
    readOnly: !activity,
    ...(activity
      ? {
          toolbox: createBlockToolbox(activity, assembly, isCompact),
          maxInstances: getMaxInstances(activity),
          plugins: { flyoutsVerticalToolbox: createBankFlyout(Blockly) },
        }
      : {}),
    maxBlocks: BLOCKS_MAX_COUNT,
    modalInputs: isCompact,
    sounds: false,
    trashcan: false,
    // Keeps Blockly from fetching its cursors from a remote server.
    media: 'data:,',
    move: { scrollbars: true, drag: true, wheel: true },
  })
}

/** An exhausted block of the bank is announced as such, not only dimmed. */
function markExhaustedBlocks(workspace: Blockly.WorkspaceSvg) {
  const bank = workspace.getFlyout()?.getWorkspace()

  for (const block of bank?.getTopBlocks(false) ?? []) {
    if (!block.hasDisabledReason(EXHAUSTED_REASON)) continue

    const getLabel = Object.getPrototypeOf(block).getAriaLabel
    block.getAriaLabel = (verbosity) => `${getLabel.call(block, verbosity)}, esgotado`
    const element = block.getFocusableElement()
    element.setAttribute('aria-disabled', 'true')
    element.setAttribute('aria-label', block.getAriaLabel(1))
  }
}

function markBlocks(
  workspace: Blockly.WorkspaceSvg,
  className: string,
  blockIds: string[],
) {
  for (const block of workspace.getAllBlocks(false)) {
    block.getSvgRoot()?.classList.toggle(className, blockIds.includes(block.id))
  }
}

/** The panel of the compact bank, which needs a close button of its own. */
function useBankPanel(workspaceRef: WorkspaceRef) {
  const [bankWidth, setBankWidth] = useState<number | null>(null)

  const handleToolboxSelect = useCallback(() => {
    const workspace = workspaceRef.current
    if (!workspace || !isCompactViewport()) return

    const toolbox = workspace.getToolbox() as Blockly.Toolbox | null
    const flyout = toolbox?.getSelectedItem() ? workspace.getFlyout() : null
    setBankWidth(flyout ? flyout.getWidth() + (toolbox?.getWidth() ?? 0) : null)
    markExhaustedBlocks(workspace)
  }, [workspaceRef])

  function handleBankClose() {
    const toolbox = workspaceRef.current?.getToolbox() as Blockly.Toolbox | null
    toolbox?.clearSelection()
    setBankWidth(null)
  }

  return { bankWidth, handleToolboxSelect, handleBankClose }
}

function labelSockets(workspace: Blockly.WorkspaceSvg) {
  Blockly.renderManagement.finishQueuedRenders().then(() => {
    fitBlocksToWidth(Blockly, workspace)
    const bank = workspace.getFlyout()?.getWorkspace()
    labelEmptySockets(workspace)
    if (bank) labelEmptySockets(bank)
  })
}

/** The bank changes its form with the width of the screen, which needs a new workspace. */
function useCompactViewport() {
  const [isCompact, setIsCompact] = useState(isCompactViewport)

  useEffect(() => {
    const query = globalThis.window?.matchMedia?.(COMPACT_QUERY)
    const handleChange = () => setIsCompact(isCompactViewport())

    query?.addEventListener?.('change', handleChange)
    return () => query?.removeEventListener?.('change', handleChange)
  }, [])

  return isCompact
}

/** Injects the workspace and tells the changes the student makes to it. */
function useWorkspace(
  params: BlocklyCanvasParams,
  savedRef: RefObject<string | null>,
  onToolboxSelect: () => void,
  workspaceRef: WorkspaceRef,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const paramsRef = useRef(params)
  paramsRef.current = params
  const hasBank = Boolean(params.activity)
  const isCompact = useCompactViewport()

  const handleWorkspaceChange = useCallback(
    (event: Blockly.Events.Abstract) => {
      const workspace = workspaceRef.current
      // A workspace that failed to load holds only part of the assembly.
      if (!workspace || savedRef.current === null) return
      const opensBank = event.type === Blockly.Events.TOOLBOX_ITEM_SELECT
      if (opensBank) onToolboxSelect()
      // The end of a drag counts: a new block dropped where it appeared has no other
      // event after the drag.
      const isUiOnly = event.isUiEvent && event.type !== Blockly.Events.BLOCK_DRAG
      // Labelling forces a layout: hovering and selecting change no socket.
      if (!isUiOnly || opensBank) labelSockets(workspace)
      if (isUiOnly || workspace.isDragging()) return

      const dto = readAssembly(workspace)
      if (!dto) {
        // Empty, so that the next reading is told even if nothing changed.
        savedRef.current = ''
        paramsRef.current.onFailure?.()
        return
      }

      const json = JSON.stringify(dto)
      if (json === savedRef.current) return

      savedRef.current = json
      paramsRef.current.onChange(dto)
    },
    [onToolboxSelect, savedRef, workspaceRef],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const workspace = injectWorkspace(container, {
      ...paramsRef.current,
      activity: hasBank ? paramsRef.current.activity : undefined,
    })
    workspaceRef.current = workspace
    savedRef.current = ''
    workspace.addChangeListener(handleWorkspaceChange)
    const observer = globalThis.ResizeObserver
      ? new ResizeObserver(() => {
          // The tab of the code hides the canvas: resizing then would lose its scroll.
          if (container.offsetWidth === 0) return

          Blockly.svgResize(workspace)
          labelSockets(workspace)
        })
      : null
    observer?.observe(container)

    return () => {
      observer?.disconnect()
      workspace.removeChangeListener(handleWorkspaceChange)
      workspace.dispose()
      workspaceRef.current = null
    }
  }, [hasBank, isCompact, handleWorkspaceChange, savedRef, workspaceRef])

  return { containerRef, paramsRef, hasBank, isCompact }
}

export function useBlocklyCanvas(params: BlocklyCanvasParams) {
  const { assembly, isReadOnly, errorBlockId, looseBlockIds } = params
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null)
  const savedRef = useRef<string | null>('')
  const bank = useBankPanel(workspaceRef)
  const { containerRef, paramsRef, hasBank, isCompact } = useWorkspace(
    params,
    savedRef,
    bank.handleToolboxSelect,
    workspaceRef,
  )
  const assemblyJson = JSON.stringify(assembly.dto)

  // Loads only an assembly that did not come from the workspace itself.
  useEffect(() => {
    const workspace = workspaceRef.current
    if (!workspace || assemblyJson === savedRef.current) return

    savedRef.current = loadAssembly(workspace, paramsRef.current.assembly.dto)
    if (savedRef.current === null) paramsRef.current.onFailure?.()
    else labelSockets(workspace)
  }, [assemblyJson, hasBank, isCompact, paramsRef])

  // Updates the "×N" of the bank and what is exhausted.
  useEffect(() => {
    const workspace = workspaceRef.current
    const { activity, assembly } = paramsRef.current
    if (!workspace || !activity) return

    workspace.updateToolbox(createBlockToolbox(activity, assembly, isCompactViewport()))
    markExhaustedBlocks(workspace)
    labelSockets(workspace)
  }, [assemblyJson, hasBank, isCompact, paramsRef])

  useEffect(() => {
    if (hasBank) workspaceRef.current?.setIsReadOnly(isReadOnly)
  }, [isReadOnly, hasBank, isCompact])

  useEffect(() => {
    const workspace = workspaceRef.current
    if (!workspace) return

    markBlocks(workspace, 'sd-error', errorBlockId ? [errorBlockId] : [])
    markBlocks(workspace, 'sd-loose', looseBlockIds)
  }, [errorBlockId, looseBlockIds, assemblyJson, hasBank, isCompact])

  return {
    containerRef,
    bankWidth: bank.bankWidth,
    isDimmed: hasBank && isReadOnly,
    isFlat: !hasBank,
    handleBankClose: bank.handleBankClose,
  }
}
