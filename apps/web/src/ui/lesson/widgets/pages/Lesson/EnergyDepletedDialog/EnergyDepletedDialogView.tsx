import type { RefObject } from 'react'

import { Animation } from '@/ui/global/widgets/components/Animation'
import { Button } from '@/ui/global/widgets/components/Button'
import * as Dialog from '@/ui/global/widgets/components/Dialog'
import type { DialogRef } from '@/ui/global/widgets/components/Dialog/types'

type Props = {
  isOpen: boolean
  isRestarting: boolean
  onRestart: () => void
  onLeave: () => void
  dialogRef: RefObject<DialogRef | null>
  handleOpenChange: () => void
  handleCloseAutoFocus: (event: Event) => void
}

export const EnergyDepletedDialogView = ({
  isOpen,
  isRestarting,
  onRestart,
  onLeave,
  dialogRef,
  handleOpenChange,
  handleCloseAutoFocus,
}: Props) => {
  return (
    <Dialog.Container ref={dialogRef} open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Content
        onCloseAutoFocus={handleCloseAutoFocus}
        className='max-w-full p-0 lg:max-w-[488px] lg:p-6'
        animationClassName='flex flex-col items-center gap-6 rounded-xl p-8'
      >
        <Animation name='apollo-crying' size={160} hasLoop />
        <div className='flex flex-col items-center gap-2 text-center'>
          <Dialog.Title className='text-xl font-semibold leading-[1.4] text-theme-text-primary'>
            Puxa, a nave ficou sem energia!
          </Dialog.Title>
          <p className='text-sm text-theme-text-secondary'>
            Ela recua para a órbita do planeta. Recomeçar reinicia a história inteira com
            10 de energia e não mantém as respostas desta tentativa.
          </p>
        </div>
        <div className='flex w-full flex-col gap-3'>
          <Button onClick={onRestart} isLoading={isRestarting}>
            Recomeçar história
          </Button>
          <Button
            onClick={onLeave}
            disabled={isRestarting}
            className='border border-theme-border bg-transparent text-theme-text-primary'
          >
            Sair
          </Button>
        </div>
      </Dialog.Content>
    </Dialog.Container>
  )
}
