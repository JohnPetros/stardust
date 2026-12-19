import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'

import { StoryLottieView } from '../StoryLottieView'

jest.mock('@/ui/global/widgets/components/Animation', () => ({
  Animation: (props: {
    src: string
    size: string
    hasLoop: boolean
    isStatic: boolean
    staticFrame: string
    onLoad: () => void
    onLoadError: () => void
  }) => (
    <div
      data-testid='animation'
      data-src={props.src}
      data-size={props.size}
      data-loop={props.hasLoop}
      data-static={props.isStatic}
      data-frame={props.staticFrame}
    >
      <button type='button' onClick={props.onLoad}>
        load
      </button>
      <button type='button' onClick={props.onLoadError}>
        fail
      </button>
    </div>
  ),
}))

type Props = ComponentProps<typeof StoryLottieView>

const DESCRIPTION = 'O Panda <b>entra</b> no hangar.'

describe('StoryLottieView', () => {
  const View = (props: Partial<Props> = {}) =>
    render(
      <StoryLottieView
        src='https://cdn.local/lotties/story/hangar.json'
        description={DESCRIPTION}
        caption='Hangar da nave'
        isHighlighted
        status='ready'
        loadKey={0}
        isStatic={false}
        boxRef={{ current: null }}
        descriptionRef={{ current: null }}
        isDescriptionScrollable={false}
        hasTextBelow={false}
        announcement=''
        onLoad={jest.fn()}
        onLoadError={jest.fn()}
        onRetry={jest.fn()}
        onDescriptionScroll={jest.fn()}
        {...props}
      />,
    )

  it('should name the image after the description, as plain text', () => {
    View()

    const box = screen.getByRole('img', { name: DESCRIPTION })

    expect(box).not.toHaveAttribute('aria-busy')
    expect(box).toHaveAttribute('tabindex', '-1')
    expect(screen.getByText('Hangar da nave')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.queryByText('Tentar novamente')).not.toBeInTheDocument()
  })

  it('should play the animation once inside the box', () => {
    View()

    const animation = screen.getByTestId('animation')

    expect(animation).toHaveAttribute(
      'data-src',
      'https://cdn.local/lotties/story/hangar.json',
    )
    expect(animation).toHaveAttribute('data-size', 'fill')
    expect(animation).toHaveAttribute('data-loop', 'false')
    expect(animation).toHaveAttribute('data-static', 'false')
    expect(animation).toHaveAttribute('data-frame', 'last')
  })

  it('should report the load and the failure of the animation', async () => {
    const onLoad = jest.fn()
    const onLoadError = jest.fn()
    View({ onLoad, onLoadError })

    await userEvent.click(screen.getByRole('button', { name: 'load', hidden: true }))
    await userEvent.click(screen.getByRole('button', { name: 'fail', hidden: true }))

    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(onLoadError).toHaveBeenCalledTimes(1)
  })

  it('should mark the empty box as busy while loading, keeping the caption', () => {
    View({ status: 'loading' })

    expect(screen.getByRole('img', { name: DESCRIPTION })).toHaveAttribute(
      'aria-busy',
      'true',
    )
    expect(screen.getByText('Hangar da nave')).toBeInTheDocument()
  })

  it('should leave no space for a missing caption', () => {
    const { container } = View({ caption: undefined })

    expect(screen.queryByText('Hangar da nave')).not.toBeInTheDocument()
    expect(container.querySelectorAll('p')).toHaveLength(1)
  })

  it('should show the failure with the description and a retry', async () => {
    const onRetry = jest.fn()
    View({
      status: 'error',
      announcement: 'Não foi possível carregar a animação',
      onRetry,
    })

    const box = screen.getByRole('group')

    expect(box).not.toHaveAttribute('aria-label')
    expect(box).toHaveTextContent('Não foi possível carregar a animação')
    expect(box).toHaveTextContent(DESCRIPTION)
    expect(box).not.toContainElement(screen.getByRole('status'))
    expect(screen.getByRole('status')).toHaveTextContent(
      'Não foi possível carregar a animação',
    )
    expect(screen.getByText('Hangar da nave')).toBeInTheDocument()
    expect(screen.queryByTestId('animation')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it('should not take focus on a description that fits', () => {
    View({ status: 'error' })

    const description = screen.getByText(DESCRIPTION)

    expect(description).not.toHaveAttribute('tabindex')
    expect(description.className).not.toContain('mask-image')
  })

  it('should focus and fade a cut description, and report its scroll', async () => {
    const onDescriptionScroll = jest.fn()
    View({
      status: 'error',
      isDescriptionScrollable: true,
      hasTextBelow: true,
      onDescriptionScroll,
    })

    const description = screen.getByText(DESCRIPTION)
    await userEvent.tab()

    expect(description).toHaveFocus()
    expect(description.className).toContain('mask-image')

    description.dispatchEvent(new Event('scroll'))

    expect(onDescriptionScroll).toHaveBeenCalled()
  })

  it('should size the box for the highlight and for the history', () => {
    const { unmount } = View()

    expect(screen.getByRole('img').className).toContain('lg:aspect-[752/441]')
    unmount()

    View({ isHighlighted: false })

    expect(screen.getByRole('img').className).toContain('lg:h-[300px]')
  })
})
