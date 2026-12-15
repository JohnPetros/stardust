import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps, ReactElement } from 'react'

import { LessonHeaderView } from '../LessonHeaderView'

jest.mock('@/ui/global/widgets/components/AnimatedProgressBar', () => ({
  AnimatedProgressBar: ({ value }: { value: number }) => (
    <div role='progressbar' aria-valuenow={value} />
  ),
}))

jest.mock('../RestartStoryButton', () => ({
  RestartStoryButton: ({
    isBusy,
    onRestart,
  }: {
    isBusy: boolean
    onRestart: () => void
  }) => (
    <button
      type='button'
      aria-label='Recomeçar história'
      disabled={isBusy}
      onClick={onRestart}
    />
  ),
}))

jest.mock('@/ui/global/widgets/components/NotesDrawer', () => ({
  NotesDrawer: ({ children }: { children: ReactElement }) => children,
}))

type Props = ComponentProps<typeof LessonHeaderView>

describe('LessonHeaderView', () => {
  let onLeave: jest.Mock
  let onRestart: jest.Mock

  const View = (props: Partial<Props> = {}) =>
    render(
      <LessonHeaderView
        planet={{ name: 'Trívia', image: '/planet.png', concept: 'Tipos de dados' }}
        progress={60}
        passedBlocksCount={3}
        blocksCount={5}
        livesCount={9}
        isMobile={false}
        isBusy={false}
        onLeave={onLeave}
        onRestart={onRestart}
        {...props}
      />,
    )

  beforeEach(() => {
    onLeave = jest.fn()
    onRestart = jest.fn()
  })

  it('should show the planet, the progress and the energy on desktop', () => {
    View()

    expect(screen.getByText('Trívia')).toBeInTheDocument()
    expect(screen.getByText('Tipos de dados')).toBeInTheDocument()
    expect(screen.getByText('3 de 5')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '60')
    expect(screen.getByText('Energia')).toBeInTheDocument()
    expect(screen.getByText('9')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir anotações' })).toBeInTheDocument()
  })

  it('should omit the planet when the star has none', () => {
    View({ planet: null })

    expect(screen.queryByText('Trívia')).not.toBeInTheDocument()
    expect(screen.getByText('3 de 5')).toBeInTheDocument()
  })

  it('should hide the planet and the count on mobile', () => {
    View({ isMobile: true })

    expect(screen.queryByText('Trívia')).not.toBeInTheDocument()
    expect(screen.queryByText('3 de 5')).not.toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(screen.getByText('9')).toBeInTheDocument()
  })

  it('should leave the story at once, without a dialog or an audio button', async () => {
    View()

    await userEvent.click(screen.getByRole('button', { name: 'Sair da história' }))

    expect(onLeave).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /áudio/i })).not.toBeInTheDocument()
  })

  it('should offer the restart of the story and hand it to the page', async () => {
    View()

    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar história' }))

    expect(onRestart).toHaveBeenCalledTimes(1)
  })

  it('should disable the restart while another write is running', () => {
    View({ isBusy: true })

    expect(screen.getByRole('button', { name: 'Recomeçar história' })).toBeDisabled()
  })
})
