import { AlertDialog } from '@/ui/global/widgets/components/AlertDialog'
import { Button } from '@/ui/global/widgets/components/Button'
import { Icon } from '@/ui/global/widgets/components/Icon'

// Same look as the other header buttons (exit and notes).
const BUTTON_STYLES =
  'flex size-[44px] flex-none items-center justify-center rounded-theme border border-transparent text-theme-text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme-action disabled:opacity-50 lg:size-8 lg:border-theme-border'

type Props = {
  isBusy: boolean
  onRestart: () => void
}

export const RestartStoryButtonView = ({ isBusy, onRestart }: Props) => {
  return (
    <AlertDialog
      type='asking'
      title='Recomeçar história?'
      shouldPlayAudio={false}
      body={
        <p className='mt-2 text-center text-sm text-theme-text-secondary'>
          A história volta ao começo com 10 de energia e não mantém as respostas desta
          tentativa.
        </p>
      }
      action={<Button onClick={onRestart}>Recomeçar</Button>}
      cancel={
        <Button className='border border-theme-border bg-transparent text-theme-text-primary'>
          Cancelar
        </Button>
      }
    >
      <button
        type='button'
        aria-label='Recomeçar história'
        disabled={isBusy}
        className={BUTTON_STYLES}
      >
        <Icon name='reload' size={18} />
      </button>
    </AlertDialog>
  )
}
