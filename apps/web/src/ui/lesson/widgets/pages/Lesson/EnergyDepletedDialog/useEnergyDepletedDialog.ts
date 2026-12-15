import { useEffect, useRef } from 'react'

import type { DialogRef } from '@/ui/global/widgets/components/Dialog/types'

type Params = {
  isOpen: boolean
  playAudio: (fileName: string) => void
}

export function useEnergyDepletedDialog({ isOpen, playAudio }: Params) {
  const dialogRef = useRef<DialogRef>(null)
  const hasSounded = useRef(false)

  // Only the opening sounds: the context may re-render while the dialog stays open.
  useEffect(() => {
    if (isOpen && !hasSounded.current) playAudio('crying.wav')
    hasSounded.current = isOpen
  }, [isOpen, playAudio])

  // Without energy there is no story to go back to: Escape and outside clicks are undone.
  function handleOpenChange() {
    queueMicrotask(() => dialogRef.current?.open())
  }

  // The dialog has no trigger to give the focus back to, so it returns to the story.
  function handleCloseAutoFocus(event: Event) {
    event.preventDefault()
    document.querySelector<HTMLElement>('main')?.focus()
  }

  return { dialogRef, handleOpenChange, handleCloseAutoFocus }
}
