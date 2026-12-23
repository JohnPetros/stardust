'use client'

import { BlocklyCanvasView } from './BlocklyCanvasView'
import { type BlocklyCanvasParams, useBlocklyCanvas } from './useBlocklyCanvas'

export const BlocklyCanvas = (props: BlocklyCanvasParams) => {
  const { containerRef, bankWidth, isDimmed, isFlat, handleBankClose } =
    useBlocklyCanvas(props)

  return (
    <BlocklyCanvasView
      containerRef={containerRef}
      bankWidth={bankWidth}
      isDimmed={isDimmed}
      isFlat={isFlat}
      onBankClose={handleBankClose}
    />
  )
}
