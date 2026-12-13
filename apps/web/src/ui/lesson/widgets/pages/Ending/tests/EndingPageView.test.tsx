import { createRef, forwardRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { NavigationProvider } from '@stardust/core/global/interfaces'

import type { VideoDialogProps } from '@/ui/global/widgets/components/VideoDialog'
import { type Props, EndingPageView } from '../EndingPageView'

jest.mock('@/ui/global/widgets/components/VideoDialog', () => ({
  VideoDialog: (props: VideoDialogProps) =>
    props.isOpen ? (
      <div role='dialog' data-video-url={props.videoUrl}>
        <h2>{props.header.kind === 'plain' ? props.header.title : props.header.name}</h2>
        <p>{props.note}</p>
        <button type='button' onClick={props.onSkip}>
          {props.skipLabel}
        </button>
        <button type='button' onClick={props.onClose}>
          Fechar diálogo
        </button>
        <button type='button' onClick={props.onEnded}>
          fim do vídeo
        </button>
        <button type='button' onClick={props.errorPrimaryAction?.onClick}>
          {props.errorPrimaryAction?.label}
        </button>
      </div>
    ) : null,
}))

jest.mock('@/ui/global/widgets/components/Animation', () => ({
  Animation: () => null,
}))

jest.mock('@/ui/global/widgets/components/AnimatedProgressBar', () => ({
  AnimatedProgressBar: forwardRef(() => <div data-testid='progress-bar' />),
}))

describe('EndingPageView', () => {
  const View = (props?: Partial<Props>) => {
    const handlers = {
      onClosingVideoExit: jest.fn(),
      onProgressBarAnimationEnd: jest.fn(),
      onSkipTextButtonClick: jest.fn(),
    }

    render(
      <EndingPageView
        progressBarRef={createRef()}
        activeThankIndex={0}
        lastThankIndex={3}
        videoUrl='https://cdn.test/videos/galaxies/closing.mp4'
        isClosingVideoVisible={true}
        navigationProvider={{ refresh: jest.fn() } as unknown as NavigationProvider}
        {...handlers}
        {...props}
      />,
    )

    return handlers
  }

  const queryThanks = () => screen.queryByText(/Parabéns por ter chegado aqui/)

  it('should present the closing video before the thanks', () => {
    View()

    expect(screen.getByRole('dialog')).toHaveAttribute(
      'data-video-url',
      'https://cdn.test/videos/galaxies/closing.mp4',
    )
    expect(screen.getByRole('heading', { name: 'Encerramento' })).toBeInTheDocument()
    expect(
      screen.getByText('Depois do vídeo, você segue para os agradecimentos.'),
    ).toBeInTheDocument()
    expect(queryThanks()).not.toBeInTheDocument()
    expect(screen.queryByTestId('progress-bar')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument()
  })

  it.each([
    'Pular para os agradecimentos',
    'Fechar diálogo',
    'fim do vídeo',
    'Ir para os agradecimentos',
  ])('should leave the closing video on "%s"', async (name) => {
    const { onClosingVideoExit } = View()

    await userEvent.click(screen.getByRole('button', { name }))

    expect(onClosingVideoExit).toHaveBeenCalledTimes(1)
  })

  it('should show the thanks after the closing video is left', async () => {
    const { onSkipTextButtonClick } = View({ isClosingVideoVisible: false })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(queryThanks()).toBeInTheDocument()
    expect(screen.getByTestId('progress-bar')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(onSkipTextButtonClick).toHaveBeenCalledTimes(1)
  })

  it('should show the thanks right away when there is no video', () => {
    View({ videoUrl: null, isClosingVideoVisible: false })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(queryThanks()).toBeInTheDocument()
  })

  it('should lead back to the space on the last thank', () => {
    View({ videoUrl: null, isClosingVideoVisible: false, activeThankIndex: 3 })

    expect(screen.queryByTestId('progress-bar')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continuar' })).toHaveAttribute(
      'href',
      '/space',
    )
  })
})
