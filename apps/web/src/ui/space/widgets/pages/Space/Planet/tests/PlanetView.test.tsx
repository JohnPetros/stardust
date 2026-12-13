import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { PlanetsFaker } from '@stardust/core/space/entities/fakers'
import { Planet } from '@stardust/core/space/entities'

import { type Props, PlanetView } from '../PlanetView'

jest.mock('../Star', () => ({
  Star: ({ name }: { name: { value: string } }) => (
    <div data-testid='star'>{name.value}</div>
  ),
}))

jest.mock('../PlanetLock', () => ({
  PlanetLock: ({ planetState, isJustOpened, onOpeningEnd }: any) => (
    <div
      data-testid='planet-lock'
      data-state={planetState}
      data-just-opened={String(isJustOpened)}
      onTransitionEnd={onOpeningEnd}
    />
  ),
}))

jest.mock('@/ui/global/widgets/components/VideoDialog', () => ({
  VideoDialog: (props: any) => (
    <div
      role='dialog'
      aria-label={props.header.name}
      data-video-url={props.videoUrl}
      data-image-url={props.header.imageUrl}
      data-kind={props.header.kind}
      data-concept={props.header.concept}
      data-note={props.note ?? 'none'}
      data-error-action={props.errorPrimaryAction ? 'some' : 'none'}
    >
      <button type='button' onClick={props.onSkip}>
        {props.skipLabel}
      </button>
      <button type='button' onClick={props.onClose}>
        Fechar
      </button>
    </div>
  ),
}))

describe('PlanetView', () => {
  const planet = Planet.create(PlanetsFaker.fakeDto())
  const onOpen = jest.fn()
  const onOpeningEnd = jest.fn()
  const onReplay = jest.fn()
  const onVideoDialogClose = jest.fn()

  const View = (props?: Partial<Props>) => {
    const currentItemRef = { current: null }

    const element = (overrides?: Partial<Props>) => (
      <PlanetView
        planetId={planet.id}
        name='Aurora'
        concept='Introdução'
        image='/planet.svg'
        state='opened'
        stars={planet.stars}
        completedStarsCount={1}
        starsCount={4}
        previousPlanetName={null}
        isOpenable={false}
        isOpening={false}
        isJustOpened={false}
        isCurrent={false}
        isAnimated={false}
        currentItemRef={currentItemRef}
        videoUrl='https://cdn.stardust.dev/videos/planets/planet-aurora.mp4'
        videoDialog={{ isOpen: false, isFirstOpening: false }}
        isReplayable={false}
        buttonId={`planet-${planet.id.value}`}
        onOpen={onOpen}
        onOpeningEnd={onOpeningEnd}
        onReplay={onReplay}
        onVideoDialogClose={onVideoDialogClose}
        {...props}
        {...overrides}
      />
    )
    const { rerender, container } = render(element())

    return {
      currentItemRef,
      container,
      rerender: (overrides: Partial<Props>) => rerender(element(overrides)),
    }
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('should render the name, the concept, the progress and the stars of an opened planet', () => {
    View()

    expect(screen.getByText('Aurora')).toBeInTheDocument()
    expect(screen.getByText('Introdução')).toBeInTheDocument()
    expect(screen.getByText('1 de 4 estrelas concluídas')).toBeInTheDocument()
    expect(screen.getByText('1 de 4 concluídas')).toBeInTheDocument()
    expect(screen.getByText('Aberto')).toHaveTextContent('Aberto ·')
    expect(screen.getAllByTestId('star')).toHaveLength(planet.stars.length)
  })

  it('should not be a button when the opened planet has no video to replay', () => {
    View({ state: 'opened', isReplayable: false, videoUrl: null })

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByText('Rever vídeo')).not.toBeInTheDocument()
  })

  it('should make the whole plate of an opened planet the single replay button', async () => {
    const user = userEvent.setup()
    View({ state: 'opened', isReplayable: true })

    const button = screen.getByRole('button', { name: 'Rever vídeo de Aurora' })
    await user.click(button)

    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(button).toHaveAttribute('id', `planet-${planet.id.value}`)
    expect(button).not.toHaveAttribute('aria-busy')
    expect(button).toContainElement(screen.getByText('Aberto'))
    expect(button).toContainElement(screen.getByText('Rever vídeo'))
    expect(button.querySelectorAll('button')).toHaveLength(0)
    expect(onReplay).toHaveBeenCalledTimes(1)
    expect(onOpen).not.toHaveBeenCalled()
  })

  it('should keep the same button and lock when the planet becomes opened', () => {
    const view = View({ state: 'liberated', isOpenable: true })
    const button = screen.getByRole('button', { name: 'Abrir planeta Aurora' })
    const lock = screen.getByTestId('planet-lock')

    view.rerender({ state: 'opened', isOpenable: false, isReplayable: true })

    expect(screen.getByRole('button', { name: 'Rever vídeo de Aurora' })).toBe(button)
    expect(screen.getByTestId('planet-lock')).toBe(lock)
  })

  it('should neither offer replay nor mark as opened a planet that is not opened', () => {
    View({ state: 'locked', previousPlanetName: 'Trívia' })

    expect(screen.queryByText('Aberto')).not.toBeInTheDocument()
    expect(screen.queryByText('Rever vídeo')).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should not render the video dialog while it is closed', () => {
    View({ isReplayable: true })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should not render the video dialog without a video', () => {
    View({ videoUrl: null, videoDialog: { isOpen: true, isFirstOpening: true } })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should present the planet video outside the map, with the first star note', () => {
    const view = View({ videoDialog: { isOpen: true, isFirstOpening: true } })

    const dialog = screen.getByRole('dialog', { name: 'Aurora' })
    expect(view.container).not.toContainElement(dialog)
    expect(dialog).toHaveAttribute('data-kind', 'planet')
    expect(dialog).toHaveAttribute('data-concept', 'Introdução')
    expect(dialog).toHaveAttribute('data-image-url', '/planet.svg')
    expect(dialog).toHaveAttribute(
      'data-video-url',
      'https://cdn.stardust.dev/videos/planets/planet-aurora.mp4',
    )
    expect(dialog).toHaveAttribute(
      'data-note',
      'A primeira estrela de Aurora já está disponível.',
    )
    expect(dialog).toHaveAttribute('data-error-action', 'none')
  })

  it('should omit the note when the video is replayed', () => {
    View({ videoDialog: { isOpen: true, isFirstOpening: false } })

    expect(screen.getByRole('dialog')).toHaveAttribute('data-note', 'none')
  })

  it('should close the dialog both when skipping and when closing it', async () => {
    const user = userEvent.setup()
    View({ videoDialog: { isOpen: true, isFirstOpening: true } })

    await user.click(screen.getByRole('button', { name: 'Pular vídeo' }))
    await user.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(onVideoDialogClose).toHaveBeenCalledTimes(2)
  })

  it('should hand the opening end handler to the lock', () => {
    View({ state: 'opened', isJustOpened: true })

    act(() => {
      screen
        .getByTestId('planet-lock')
        .dispatchEvent(new Event('transitionend', { bubbles: true }))
    })

    expect(onOpeningEnd).toHaveBeenCalledTimes(1)
  })

  it('should render a single button with the next step and the open label when liberated', async () => {
    const user = userEvent.setup()
    View({ state: 'liberated', isOpenable: true })

    const button = screen.getByRole('button', { name: 'Abrir planeta Aurora' })
    await user.click(button)

    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByText('Próximo passo')).toBeInTheDocument()
    expect(button).toHaveAttribute('aria-busy', 'false')
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('should mark the button as busy while the planet is opening', () => {
    View({ state: 'liberated', isOpenable: true, isOpening: true })

    expect(screen.getByRole('button', { name: 'Abrir planeta Aurora' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })

  it('should tell which planet must be completed when the planet is locked', () => {
    View({ state: 'locked', previousPlanetName: 'Trívia', isOpenable: false })

    expect(screen.getByText(/Conclua Trívia para liberar/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should serve the art of the animated planet as is, so its frames are kept', () => {
    const image = 'https://cdn.stardust.dev/images/planets/planet-aurora-image.webp'
    View({ image, isAnimated: true })

    const art = document.querySelector(`img[src="${image}"]`)
    expect(art).toBeInTheDocument()
  })

  it('should send the art of the other planets through the image optimizer', () => {
    const image = 'https://cdn.stardust.dev/images/planets/planet-aurora-image.webp'
    View({ image, isAnimated: false })

    expect(document.querySelector(`img[src="${image}"]`)).not.toBeInTheDocument()
    expect(document.querySelector('img[src*="/_next/image"]')).toBeInTheDocument()
  })

  it('should pass the state and the just opened flag to the lock', () => {
    View({ state: 'opened', isJustOpened: true })

    expect(screen.getByTestId('planet-lock')).toHaveAttribute('data-state', 'opened')
    expect(screen.getByTestId('planet-lock')).toHaveAttribute('data-just-opened', 'true')
  })

  it('should attach the current item ref only when the planet is the current item', () => {
    expect(View({ isCurrent: true }).currentItemRef.current).toBeInstanceOf(
      HTMLDivElement,
    )
    expect(View({ isCurrent: false }).currentItemRef.current).toBeNull()
  })

  it('should show the progress of the previous planet on the locked plaque without a button', () => {
    View({
      state: 'locked',
      previousPlanetName: 'Trívia',
      completedStarsCount: 0,
      isOpenable: false,
    })

    expect(screen.getByText(/Conclua Trívia para liberar · 0 de 4/)).toBeInTheDocument()
    expect(screen.queryByText('Próximo passo')).not.toBeInTheDocument()
  })

  it('should render the open label as part of the single button when liberated', () => {
    View({ state: 'liberated', isOpenable: true })

    const button = screen.getByRole('button', { name: 'Abrir planeta Aurora' })
    expect(button).toContainElement(screen.getByText('Abrir planeta'))
    expect(button.querySelectorAll('button')).toHaveLength(0)
  })
})
