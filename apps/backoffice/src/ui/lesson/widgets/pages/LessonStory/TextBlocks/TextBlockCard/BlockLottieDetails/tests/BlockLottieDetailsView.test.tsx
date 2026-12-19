import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'

import { BlockLottieDetailsView } from '../BlockLottieDetailsView'

describe('BlockLottieDetailsView', () => {
  const View = (props?: Partial<ComponentProps<typeof BlockLottieDetailsView>>) =>
    render(
      <BlockLottieDetailsView
        description='Um foguete decolando'
        lottie={{
          fileName: 'rocket.json',
          caption: 'Decolagem',
          highlightedBlocksCount: 2,
        }}
        {...props}
      />,
    )

  it('should render the lottie data and the read only notice', () => {
    View()

    expect(screen.getByText('rocket.json')).toBeInTheDocument()
    expect(screen.getByText('Um foguete decolando')).toBeInTheDocument()
    expect(screen.getByText('Decolagem')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(
      screen.getByText('Este bloco só pode ser movido ou removido.'),
    ).toBeInTheDocument()
  })

  it('should render a placeholder when there is no caption', () => {
    View({ lottie: { fileName: 'rocket.json', highlightedBlocksCount: 0 } })

    expect(screen.getByText('Sem legenda')).toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument()
  })
})
