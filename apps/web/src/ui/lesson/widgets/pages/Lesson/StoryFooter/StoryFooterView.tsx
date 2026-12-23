import { Animation } from '@/ui/global/widgets/components/Animation'
import { Button } from '@/ui/global/widgets/components/Button'
import type { StoryFooterState } from './useStoryFooter'

const BUTTON_STYLES =
  'px-6 disabled:border disabled:border-theme-border-quiet disabled:bg-theme-surface disabled:text-theme-text-secondary disabled:opacity-100 lg:w-auto'

const LABELS: Record<StoryFooterState, string> = {
  continue: 'Continuar',
  check: 'Verificar resposta',
  disabled: 'Verificar resposta',
  success: 'Continuar',
  danger: 'Tentar novamente',
}

const FEEDBACKS = {
  success: {
    title: 'Resposta correta!',
    text: null,
    animation: 'feedback-success' as const,
    surface: 'bg-theme-success-surface',
    color: 'text-theme-success',
    button: '',
  },
  danger: {
    title: 'Resposta incorreta',
    text: 'A nave perdeu 1 de energia.',
    animation: 'feedback-danger' as const,
    surface: 'bg-theme-danger-surface',
    color: 'text-theme-danger',
    button: 'bg-theme-danger',
  },
}

type Props = {
  state: StoryFooterState
  isBusy: boolean
  /** The activity of a block question holds the verification, not the footer. */
  isBlockQuestion?: boolean
  feedbackDetail?: string | null
  onAction: () => void
}

const Feedback = ({
  tone,
  detail,
}: {
  tone: keyof typeof FEEDBACKS
  detail: string | null
}) => {
  const { title, animation, color, ...feedback } = FEEDBACKS[tone]
  const text = detail ?? feedback.text

  return (
    <div className='flex w-full items-start gap-3 lg:w-[720px] lg:items-center lg:gap-4'>
      <div className='size-10 flex-none lg:size-12 [&_div]:!size-full'>
        <Animation name={animation} size={48} hasLoop={false} />
      </div>
      <div>
        <p className={`text-lg leading-normal ${color}`}>{title}</p>
        {text && <p className='text-sm text-theme-text-primary'>{text}</p>}
      </div>
    </div>
  )
}

export const StoryFooterView = ({
  state,
  isBusy,
  isBlockQuestion = false,
  feedbackDetail = null,
  onAction,
}: Props) => {
  const tone = state === 'success' || state === 'danger' ? state : null
  const containerStyles = tone
    ? `flex-col items-stretch gap-3 p-4 lg:items-center lg:px-10 ${FEEDBACKS[tone].surface}`
    : 'h-[76px] items-center justify-center border-t border-theme-border-quiet bg-theme-background px-4 lg:h-[88px] lg:px-10'

  return (
    <footer data-state={state} className={`flex w-full flex-none ${containerStyles}`}>
      {tone && <Feedback tone={tone} detail={feedbackDetail} />}
      <Button
        onClick={onAction}
        disabled={state === 'disabled'}
        isLoading={isBusy}
        className={`${BUTTON_STYLES} ${tone ? FEEDBACKS[tone].button : ''}`}
      >
        {isBlockQuestion && state === 'disabled' ? LABELS.continue : LABELS[state]}
      </Button>
    </footer>
  )
}
