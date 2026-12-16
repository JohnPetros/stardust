import { render, screen } from '@testing-library/react'

import { TextBlocksFaker } from '@stardust/core/lesson/entities/fakers'

import { StoryHighlightView } from '../StoryHighlightView'

jest.mock('../../StoryBlock', () => ({
  StoryBlock: (props: {
    textBlock: { content: string }
    audioFile?: string
    isHighlighted?: boolean
  }) => (
    <div data-testid='story-block' data-highlighted={props.isHighlighted}>
      {props.textBlock.content} {props.audioFile}
    </div>
  ),
}))

describe('StoryHighlightView', () => {
  it('should show the current block highlighted with its narration', () => {
    const textBlock = TextBlocksFaker.fake({ type: 'default', content: 'Olhe o painel.' })

    render(<StoryHighlightView textBlock={textBlock} audioFile='bloco.mp3' />)

    expect(screen.getByRole('region', { name: 'Conteúdo em destaque' })).toContainElement(
      screen.getByTestId('story-block'),
    )
    expect(screen.getByTestId('story-block')).toHaveTextContent(
      'Olhe o painel. bloco.mp3',
    )
    expect(screen.getByTestId('story-block')).toHaveAttribute('data-highlighted', 'true')
  })
})
