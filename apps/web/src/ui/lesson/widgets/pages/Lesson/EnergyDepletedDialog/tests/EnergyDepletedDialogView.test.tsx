import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'

import { EnergyDepletedDialogView } from '../EnergyDepletedDialogView'

jest.mock('@/ui/global/widgets/components/Animation', () => ({
  Animation: ({ name }: { name: string }) => <div data-testid={`animation:${name}`} />,
}))

type Props = ComponentProps<typeof EnergyDepletedDialogView>

describe('EnergyDepletedDialogView', () => {
  let onRestart: jest.Mock
  let onLeave: jest.Mock

  const View = (props: Partial<Props> = {}) =>
    render(
      <EnergyDepletedDialogView
        isOpen
        isRestarting={false}
        onRestart={onRestart}
        onLeave={onLeave}
        dialogRef={{ current: null }}
        handleOpenChange={jest.fn()}
        handleCloseAutoFocus={jest.fn()}
        {...props}
      />,
    )

  beforeEach(() => {
    onRestart = jest.fn()
    onLeave = jest.fn()
  })

  it('should not render while the ship has energy', () => {
    View({ isOpen: false })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('should explain the depleted energy and keep the focus inside', () => {
    View()

    const dialog = screen.getByRole('dialog', {
      name: 'Puxa, a nave ficou sem energia!',
    })

    expect(screen.getByTestId('animation:apollo-crying')).toBeInTheDocument()
    expect(dialog).toContainElement(document.activeElement as HTMLElement)
  })

  it('should restart the story or leave it', async () => {
    View()

    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar história' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))

    expect(onRestart).toHaveBeenCalledTimes(1)
    expect(onLeave).toHaveBeenCalledTimes(1)
  })

  it('should report an attempt to dismiss it with Escape', async () => {
    const handleOpenChange = jest.fn()
    View({ handleOpenChange })

    await userEvent.keyboard('{Escape}')
    await act(async () => {})

    expect(handleOpenChange).toHaveBeenCalled()
    expect(onLeave).not.toHaveBeenCalled()
  })

  it('should block both actions while restarting', () => {
    View({ isRestarting: true })

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled()
    }
  })
})
