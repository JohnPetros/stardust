import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps, ReactElement } from 'react'

import { RestartStoryButtonView } from '../RestartStoryButtonView'

type ClickableElement = ReactElement<{ onClick?: (...args: unknown[]) => void }>

type DialogProps = {
  title: string
  body: ReactElement
  action: ClickableElement
  cancel: ClickableElement
  children: ClickableElement
}

// Stand-in for the global confirmation dialog: the trigger opens it and both buttons close it.
jest.mock('@/ui/global/widgets/components/AlertDialog', () => {
  const { cloneElement, useState } = require('react')

  return {
    AlertDialog: ({ title, body, action, cancel, children }: DialogProps) => {
      const [isOpen, setIsOpen] = useState(false)
      const closeAfterClick = (element: ClickableElement) =>
        cloneElement(element, {
          onClick: (...args: unknown[]) => {
            element.props.onClick?.(...args)
            setIsOpen(false)
          },
        })

      return (
        <>
          {cloneElement(children, { onClick: () => setIsOpen(true) })}
          {isOpen && (
            <div role='alertdialog' aria-label={title}>
              <h2>{title}</h2>
              {body}
              {closeAfterClick(action)}
              {closeAfterClick(cancel)}
            </div>
          )}
        </>
      )
    },
  }
})

type Props = ComponentProps<typeof RestartStoryButtonView>

describe('RestartStoryButtonView', () => {
  let onRestart: jest.Mock

  const View = (props: Partial<Props> = {}) =>
    render(<RestartStoryButtonView isBusy={false} onRestart={onRestart} {...props} />)

  beforeEach(() => {
    onRestart = jest.fn()
  })

  it('should ask for confirmation before restarting the story', async () => {
    View()

    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar história' }))

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText('Recomeçar história?')).toBeInTheDocument()
    expect(onRestart).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar' }))

    expect(onRestart).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('should keep the story when the student cancels the restart', async () => {
    View()

    await userEvent.click(screen.getByRole('button', { name: 'Recomeçar história' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onRestart).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('should disable the button while another write is running', () => {
    View({ isBusy: true })

    expect(screen.getByRole('button', { name: 'Recomeçar história' })).toBeDisabled()
  })
})
