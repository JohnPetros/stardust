import { createRef, type ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { type Props, VideoDialogView } from '../VideoDialogView'

jest.mock('@/ui/global/widgets/components/Dialog', () => ({
  Container: ({
    children,
    open,
    onOpenChange,
  }: {
    children: ReactNode
    open: boolean
    onOpenChange: (isOpen: boolean) => void
  }) =>
    open ? (
      <div>
        <button type='button' onClick={() => onOpenChange(false)}>
          dismiss
        </button>
        <button type='button' onClick={() => onOpenChange(true)}>
          keep open
        </button>
        {children}
      </div>
    ) : null,
  Content: ({ children }: { children: ReactNode }) => <div role='dialog'>{children}</div>,
  Title: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
}))

describe('VideoDialogView', () => {
  const planetHeader: Props['header'] = {
    kind: 'planet',
    imageUrl: '/images/trivia.png',
    name: 'Trívia',
    concept: 'Tipos de dados',
  }

  const View = (props?: Partial<Props>) => {
    const handlers = {
      onSkip: jest.fn(),
      onClose: jest.fn(),
      onCanPlay: jest.fn(),
      onVideoError: jest.fn(),
      onVideoEnded: jest.fn(),
      onTimeUpdate: jest.fn(),
      onTogglePlay: jest.fn(),
      onToggleSound: jest.fn(),
      onRetry: jest.fn(),
      onReplay: jest.fn(),
    }

    render(
      <VideoDialogView
        isOpen
        videoUrl='/videos/trivia.mp4'
        header={planetHeader}
        note='A primeira estrela de Trívia já está disponível.'
        skipLabel='Pular vídeo'
        errorPrimaryAction={null}
        videoRef={createRef<HTMLVideoElement>()}
        state='playing'
        isMuted={false}
        isPaused={false}
        currentTime={12}
        duration={45}
        {...handlers}
        {...props}
      />,
    )

    return handlers
  }

  const getVideo = () => screen.getByLabelText(/^Vídeo de (apresentação de|encerramento)/)

  const button = (name: string) => screen.getByRole('button', { name })

  const queryButton = (name: string) => screen.queryByRole('button', { name })

  it('should render nothing while closed', () => {
    View({ isOpen: false })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should render the planet header and the video source', () => {
    View()

    expect(screen.getByRole('heading', { name: 'Trívia' })).toBeInTheDocument()
    expect(screen.getByText('Tipos de dados · vídeo de apresentação')).toBeInTheDocument()
    expect(screen.getByRole('dialog').querySelector('img')).toHaveAttribute('alt', '')
    expect(getVideo()).toHaveAttribute('src', '/videos/trivia.mp4')
    expect(getVideo()).toHaveAttribute('playsinline')
    expect(getVideo()).toHaveAttribute('preload', 'auto')
  })

  it('should omit the concept of a planet without one', () => {
    View({ header: { ...planetHeader, kind: 'planet', concept: null } })

    expect(screen.getByText('Vídeo de apresentação')).toBeInTheDocument()
  })

  it('should render the closing header without artwork', () => {
    View({ header: { kind: 'plain', title: 'Encerramento' } })

    expect(screen.getByRole('heading', { name: 'Encerramento' })).toBeInTheDocument()
    expect(screen.getByText('Vídeo de encerramento da trilha')).toBeInTheDocument()
    expect(screen.getByRole('dialog').querySelector('img')).not.toBeInTheDocument()
  })

  it('should report the events of the video', () => {
    const handlers = View()

    fireEvent.canPlay(getVideo())
    fireEvent.error(getVideo())
    fireEvent.ended(getVideo())
    fireEvent.timeUpdate(getVideo())

    expect(handlers.onCanPlay).toHaveBeenCalledTimes(1)
    expect(handlers.onVideoError).toHaveBeenCalledTimes(1)
    expect(handlers.onVideoEnded).toHaveBeenCalledTimes(1)
    expect(handlers.onTimeUpdate).toHaveBeenCalledTimes(1)
  })

  it('should render the playing controls with times and progress', async () => {
    const user = userEvent.setup()
    const handlers = View()

    expect(screen.getByText('0:12')).toBeInTheDocument()
    expect(screen.getByText('0:45')).toBeInTheDocument()
    expect(screen.getByTestId('video-progress').style.width).toMatch(/^26\.6/)
    expect(screen.getByTestId('video-track')).toHaveAttribute('aria-hidden', 'true')
    expect(button('Silenciar vídeo')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.queryByText('Som desligado')).not.toBeInTheDocument()

    await user.click(button('Pausar'))
    await user.click(button('Silenciar vídeo'))

    expect(handlers.onTogglePlay).toHaveBeenCalledTimes(1)
    expect(handlers.onToggleSound).toHaveBeenCalledTimes(1)
  })

  it('should offer to resume a paused video', () => {
    View({ isPaused: true })

    expect(button('Reproduzir')).toBeEnabled()
    expect(queryButton('Pausar')).not.toBeInTheDocument()
  })

  it('should skip and close from the dialog actions', async () => {
    const user = userEvent.setup()
    const handlers = View()

    expect(
      screen.getByText('A primeira estrela de Trívia já está disponível.'),
    ).toBeInTheDocument()

    await user.click(button('Pular vídeo'))

    expect(handlers.onSkip).toHaveBeenCalledTimes(1)
    expect(handlers.onClose).not.toHaveBeenCalled()

    await user.click(button('Fechar diálogo'))
    await user.click(button('dismiss'))
    await user.click(button('keep open'))

    expect(handlers.onClose).toHaveBeenCalledTimes(2)
  })

  it('should give every control a 44 px target and a visible focus', () => {
    View()

    for (const name of ['Fechar diálogo', 'Pausar', 'Silenciar vídeo']) {
      expect(button(name)).toHaveClass(
        'h-theme-control',
        'w-[var(--theme-control-height)]',
        'focus-visible:outline-theme-action',
      )
    }
    expect(button('Pular vídeo')).toHaveClass('h-theme-control')
  })

  it('should omit the footer note when there is none', () => {
    View({ note: null })

    expect(screen.queryByText(/primeira estrela/)).not.toBeInTheDocument()
    expect(button('Pular vídeo')).toBeInTheDocument()
  })

  it('should keep only skip and close active while loading', () => {
    View({ state: 'loading', isPaused: true, currentTime: 0, duration: 0 })

    expect(screen.getByRole('status')).toHaveTextContent('Carregando vídeo…')
    expect(button('Reproduzir')).toBeDisabled()
    expect(screen.getByTestId('video-track')).toHaveClass('opacity-40')
    expect(screen.getByTestId('video-progress').style.width).toBe('0%')
    for (const time of screen.getAllByText('0:00')) {
      expect(time).toHaveClass('invisible')
    }
    expect(button('Pular vídeo')).toBeEnabled()
    expect(button('Fechar diálogo')).toBeEnabled()
    expect(button('Silenciar vídeo')).toBeEnabled()
  })

  it('should label a video playing without sound', () => {
    View({ state: 'muted', isMuted: true })

    expect(screen.getByText('Som desligado')).toBeInTheDocument()
    expect(button('Silenciar vídeo')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Pausar')).toBeInTheDocument()
  })

  it('should offer an explicit play action with reduced motion', async () => {
    const user = userEvent.setup()
    const handlers = View({ state: 'reduced', isPaused: true, currentTime: 0 })

    expect(screen.getByTestId('video-progress').style.width).toBe('0%')
    expect(button('Reproduzir')).toBeEnabled()

    await user.click(button('Reproduzir vídeo'))

    expect(handlers.onTogglePlay).toHaveBeenCalledTimes(1)
  })

  it('should offer to watch again and to close when the video ends', async () => {
    const user = userEvent.setup()
    const handlers = View({ state: 'ended', isPaused: true, currentTime: 45 })

    expect(queryButton('Pular vídeo')).not.toBeInTheDocument()
    expect(screen.getByTestId('video-progress').style.width).toBe('100%')

    await user.click(button('Assistir de novo'))
    await user.click(button('Reiniciar vídeo'))
    await user.click(button('Fechar'))

    expect(handlers.onReplay).toHaveBeenCalledTimes(1)
    expect(handlers.onTogglePlay).toHaveBeenCalledTimes(1)
    expect(handlers.onClose).toHaveBeenCalledTimes(1)
  })

  it('should offer retry and close when the planet video fails', async () => {
    const user = userEvent.setup()
    const handlers = View({ state: 'error', note: null })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o vídeo',
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'O planeta continua aberto e a primeira estrela, disponível.',
    )
    expect(
      screen.getByText('Você pode fechar e rever o vídeo depois, pelo planeta.'),
    ).toBeInTheDocument()
    expect(getVideo()).toHaveClass('invisible')
    expect(queryButton('Silenciar vídeo')).not.toBeInTheDocument()
    expect(queryButton('Pular vídeo')).not.toBeInTheDocument()

    await user.click(button('Tentar novamente'))
    await user.click(button('Fechar'))

    expect(handlers.onRetry).toHaveBeenCalledTimes(1)
    expect(handlers.onClose).toHaveBeenCalledTimes(1)
  })

  it('should offer the primary action first when the closing video fails', async () => {
    const user = userEvent.setup()
    const onClick = jest.fn()
    View({
      state: 'error',
      header: { kind: 'plain', title: 'Encerramento' },
      errorPrimaryAction: { label: 'Ir para os agradecimentos', onClick },
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Você pode seguir para os agradecimentos mesmo assim.',
    )
    expect(
      screen.getByText(
        'O vídeo continua disponível para rever depois, pelo encerramento.',
      ),
    ).toBeInTheDocument()
    expect(button('Ir para os agradecimentos')).toHaveClass('bg-theme-action')
    expect(button('Tentar novamente')).toHaveClass('bg-transparent')

    await user.click(button('Ir para os agradecimentos'))

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
