import { render, screen } from '@testing-library/react'

import { StoryHeadingView } from '../StoryHeadingView'

describe('StoryHeadingView', () => {
  it('should name the story by the star number and name', () => {
    render(<StoryHeadingView starName='Tipo número' starNumber={4} />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Estrela 4: Tipo número' }),
    ).toBeInTheDocument()
  })
})
