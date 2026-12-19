import { render, screen } from '@testing-library/react'

import { TextBlocksFaker } from '@stardust/core/lesson/entities/fakers'

import { StoryHighlightView } from '../StoryHighlightView'

jest.mock('../../StoryLottie', () => ({
  StoryLottie: (props: { textBlock: { content: string }; isHighlighted?: boolean }) => (
    <div data-testid='story-lottie' data-highlighted={props.isHighlighted}>
      {props.textBlock.content}
    </div>
  ),
}))

describe('StoryHighlightView', () => {
  it('should show the Lottie of the received block highlighted', () => {
    const textBlock = TextBlocksFaker.fake({ type: 'lottie', content: 'Olhe o painel.' })

    render(
      <StoryHighlightView
        textBlock={textBlock}
        transitionName='story-scene-1'
        hasEntrance
      />,
    )

    expect(screen.getByRole('region', { name: 'Conteúdo em destaque' })).toContainElement(
      screen.getByTestId('story-lottie'),
    )
    expect(screen.getByTestId('story-lottie')).toHaveTextContent('Olhe o painel.')
    expect(screen.getByTestId('story-lottie')).toHaveAttribute('data-highlighted', 'true')
  })

  it('should enter from transparent', () => {
    const textBlock = TextBlocksFaker.fake({ type: 'lottie' })

    render(
      <StoryHighlightView
        textBlock={textBlock}
        transitionName='story-scene-1'
        hasEntrance
      />,
    )

    expect(screen.getByRole('region', { name: 'Conteúdo em destaque' })).toHaveStyle({
      opacity: '0',
    })
  })

  it('should not fade in when a view transition brings it', () => {
    const textBlock = TextBlocksFaker.fake({ type: 'lottie' })

    render(
      <StoryHighlightView
        textBlock={textBlock}
        transitionName='story-scene-1'
        hasEntrance={false}
      />,
    )

    expect(screen.getByRole('region', { name: 'Conteúdo em destaque' })).not.toHaveStyle({
      opacity: '0',
    })
  })
})
