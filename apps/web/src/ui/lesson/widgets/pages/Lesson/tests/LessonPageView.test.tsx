import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'

import { TextBlock } from '@stardust/core/lesson/structures'

import { LessonPageView } from '../LessonPageView'

jest.mock('@/ui/global/widgets/components/PageTransitionAnimation', () => ({
  PageTransitionAnimation: () => null,
}))

jest.mock('../LessonHeader', () => ({
  LessonHeader: ({ isBusy, onRestart }: { isBusy: boolean; onRestart: () => void }) => (
    <button
      type='button'
      data-testid='lesson-header'
      disabled={isBusy}
      onClick={onRestart}
    />
  ),
}))

jest.mock('../StoryHistory', () => ({
  StoryHistory: ({ starName }: { starName: string }) => (
    <div data-testid='story-history'>{starName}</div>
  ),
}))

const mountHighlight = jest.fn()

jest.mock('../StoryHighlight', () => ({
  StoryHighlight: () => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react')
    useEffect(() => {
      mountHighlight()
    }, [])

    return <div data-testid='story-highlight' />
  },
}))

jest.mock('../StoryQuestion', () => ({
  StoryQuestion: ({
    onVerify,
    onAttemptConflict,
  }: {
    onVerify: () => void
    onAttemptConflict?: () => Promise<void>
  }) => (
    <div data-testid='story-question'>
      <button type='button' onClick={onVerify}>
        question-verify
      </button>
      <button type='button' onClick={() => onAttemptConflict?.()}>
        question-conflict
      </button>
    </div>
  ),
}))

jest.mock('../StoryFooter', () => ({
  StoryFooter: ({
    isBusy,
    feedbackDetail,
  }: {
    isBusy: boolean
    feedbackDetail?: string | null
  }) => (
    <div data-testid='story-footer' data-detail={feedbackDetail ?? ''}>
      {isBusy ? 'busy' : 'ready'}
    </div>
  ),
}))

jest.mock('../EnergyDepletedDialog', () => ({
  EnergyDepletedDialog: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid='energy-dialog' /> : null,
}))

type Props = ComponentProps<typeof LessonPageView>

describe('LessonPageView', () => {
  const View = (props: Partial<Props> = {}) =>
    render(
      <LessonPageView
        starName='Tipo número'
        starNumber={3}
        planet={null}
        audioFiles={{}}
        highlight={null}
        feedbackMessage=''
        isQuestionCurrent={false}
        isTransitionVisible={false}
        isEnergyDialogOpen={false}
        isRestarting={false}
        isCompleting={false}
        onContinue={jest.fn()}
        onVerify={jest.fn()}
        onRetry={jest.fn()}
        onRestart={jest.fn()}
        onLeave={jest.fn()}
        {...props}
      />,
    )

  it('should compose the header, the history and the footer while reading', () => {
    View()

    expect(screen.getByTestId('lesson-header')).toBeInTheDocument()
    expect(screen.getByTestId('story-history')).toHaveTextContent('Tipo número')
    expect(screen.getByTestId('story-footer')).toHaveTextContent('ready')
    expect(screen.queryByTestId('story-question')).not.toBeInTheDocument()
    expect(screen.queryByTestId('story-highlight')).not.toBeInTheDocument()
    expect(screen.queryByTestId('energy-dialog')).not.toBeInTheDocument()
  })

  it('should show the current question in the flow of the story', () => {
    View({ isQuestionCurrent: true })

    expect(screen.getByTestId('story-question')).toBeInTheDocument()
  })

  it('should show the highlight layout when the current block is highlighted', () => {
    View({
      highlight: {
        key: 'attempt:1',
        transitionName: 'story-scene-1',
        textBlock: TextBlock.create({ type: 'default', content: 'A' }),
      },
    })

    expect(screen.getByTestId('story-highlight')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Estrela/ })).toBeInTheDocument()
  })

  it('should remount the highlight only when its key changes', () => {
    mountHighlight.mockClear()
    const textBlock = TextBlock.create({ type: 'default', content: 'A' })
    const view = (key: string) => (
      <LessonPageView
        starName='Tipo número'
        starNumber={3}
        planet={null}
        audioFiles={{}}
        highlight={{ key, transitionName: 'story-scene-1', textBlock }}
        feedbackMessage=''
        isQuestionCurrent={false}
        isTransitionVisible={false}
        isEnergyDialogOpen={false}
        isRestarting={false}
        isCompleting={false}
        onContinue={jest.fn()}
        onVerify={jest.fn()}
        onRetry={jest.fn()}
        onRestart={jest.fn()}
        onLeave={jest.fn()}
      />
    )
    const { rerender } = render(view('attempt:1'))

    rerender(view('attempt:1'))
    expect(mountHighlight).toHaveBeenCalledTimes(1)

    rerender(view('attempt:4'))
    expect(mountHighlight).toHaveBeenCalledTimes(2)
  })

  it('should announce the verification feedback politely', () => {
    View({ feedbackMessage: 'Resposta correta!' })

    expect(screen.getByRole('status')).toHaveTextContent('Resposta correta!')
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('should open the energy dialog and keep the footer busy while completing', () => {
    View({ isEnergyDialogOpen: true, isCompleting: true })

    expect(screen.getByTestId('energy-dialog')).toBeInTheDocument()
    expect(screen.getByTestId('story-footer')).toHaveTextContent('busy')
  })

  it('should restart the story from the header', async () => {
    const onRestart = jest.fn()
    View({ onRestart })

    await userEvent.click(screen.getByTestId('lesson-header'))

    expect(onRestart).toHaveBeenCalledTimes(1)
  })

  it('should disable the restart of the header while restarting', () => {
    View({ isRestarting: true })

    expect(screen.getByTestId('lesson-header')).toBeDisabled()
  })

  it('should disable the restart of the header while completing', () => {
    View({ isCompleting: true })

    expect(screen.getByTestId('lesson-header')).toBeDisabled()
  })

  it('passes verification, conflict handling and feedback detail to the block question', async () => {
    const onVerify = jest.fn()
    const handleAttemptConflict = jest.fn().mockResolvedValue(undefined)

    View({
      isQuestionCurrent: true,
      feedbackDetail: 'A saída esperada é 45',
      onVerify,
      handleAttemptConflict,
    })
    await userEvent.click(screen.getByText('question-verify'))
    await userEvent.click(screen.getByText('question-conflict'))

    expect(onVerify).toHaveBeenCalledTimes(1)
    expect(handleAttemptConflict).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('story-footer')).toHaveAttribute(
      'data-detail',
      'A saída esperada é 45',
    )
  })
})
