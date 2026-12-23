import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'

import { BlockSceneCardView } from '../BlockSceneCardView'

jest.mock('@/ui/global/widgets/components/Animation', () => ({
  Animation: () => <div data-testid='animation' />,
}))

const View = (props?: Partial<ComponentProps<typeof BlockSceneCardView>>) =>
  render(
    <BlockSceneCardView
      kind='lottie'
      src='panel.json'
      description='Painel da nave'
      caption='O painel mostra o combustível.'
      status='idle'
      value={null}
      loadKey={0}
      animationRef={{ current: null }}
      onLoad={jest.fn()}
      onLoadError={jest.fn()}
      onRetry={jest.fn()}
      {...props}
    />,
  )

describe('BlockSceneCardView', () => {
  it('should be an image named by its description, with a visible caption', () => {
    View()

    expect(screen.getByRole('img', { name: 'Painel da nave' })).toBeInTheDocument()
    expect(screen.getByTestId('animation')).toBeInTheDocument()
    expect(screen.getByText('O painel mostra o combustível.')).toBeVisible()
  })

  it('should announce the value of the reaction', () => {
    View({ status: 'reacting', value: '45' })

    expect(screen.getByText('45')).toHaveAttribute('aria-live', 'polite')
  })

  it('should show an image scene', () => {
    const onLoad = jest.fn()
    const onLoadError = jest.fn()
    const { container } = View({ kind: 'image', src: 'panel.png', onLoad, onLoadError })
    const image = container.querySelector('img') as HTMLImageElement

    fireEvent.load(image)
    fireEvent.error(image)

    expect(image).toHaveAttribute('src', 'panel.png')
    expect(onLoad).toHaveBeenCalled()
    expect(onLoadError).toHaveBeenCalled()
  })

  it('should offer to load the scene again when it fails', () => {
    const onRetry = jest.fn()
    View({ status: 'failed', onRetry })

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(screen.getByText('Não foi possível carregar a cena')).toBeInTheDocument()
    expect(screen.getByText('Painel da nave')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
