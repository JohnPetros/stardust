import { renderHook } from '@testing-library/react'

import { useEnergyDepletedDialog } from '../useEnergyDepletedDialog'

describe('useEnergyDepletedDialog', () => {
  const playAudio = jest.fn()

  function Hook(isOpen: boolean) {
    return renderHook((open) => useEnergyDepletedDialog({ isOpen: open, playAudio }), {
      initialProps: isOpen,
    })
  }

  beforeEach(() => {
    jest.clearAllMocks()
    document.body.innerHTML = ''
  })

  it('should stay silent while the dialog is closed', () => {
    Hook(false)

    expect(playAudio).not.toHaveBeenCalled()
  })

  it('should play the sound once when the dialog opens', () => {
    const { rerender } = Hook(false)

    rerender(true)
    rerender(true)

    expect(playAudio.mock.calls).toEqual([['crying.wav']])
  })

  it('should give the focus back to the story when the dialog closes', () => {
    document.body.innerHTML = '<main tabindex="-1"></main>'
    const event = new Event('closeAutoFocus', { cancelable: true })

    Hook(true).result.current.handleCloseAutoFocus(event)

    expect(event.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(document.querySelector('main'))
  })

  it('should open the dialog again when it is dismissed', async () => {
    const open = jest.fn()
    const { result } = Hook(true)
    result.current.dialogRef.current = { open, close: jest.fn() }

    result.current.handleOpenChange()
    await Promise.resolve()

    expect(open).toHaveBeenCalledTimes(1)
  })
})
