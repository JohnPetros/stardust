import type { ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'

import { BlockAssembliesFaker } from '@stardust/core/lesson/entities/fakers'
import { BlockAssembly } from '@stardust/core/lesson/structures'

import { BlockExampleView } from '../BlockExampleView'

jest.mock(
  'next/dynamic',
  () => () =>
    function BlocklyCanvasMock() {
      return <div data-testid='canvas' />
    },
)
jest.mock('@/ui/global/widgets/components/AlertDialog', () => ({
  AlertDialog: () => null,
}))

const View = (props?: Partial<ComponentProps<typeof BlockExampleView>>) =>
  render(
    <BlockExampleView
      assembly={BlockAssembly.create(BlockAssembliesFaker.fakeDto())}
      code='var x = 10'
      status='idle'
      output={{ lines: [], errorMessage: null }}
      errorBlockId={null}
      isLocked={false}
      isRunnable
      onRun={jest.fn()}
      {...props}
    />,
  )

jest.mock('@/ui/global/widgets/components/Tooltip', () => ({
  Tooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

describe('BlockExampleView', () => {
  it('should show only the assembly of an example that does not run', () => {
    View({ isRunnable: false })

    expect(screen.getByTestId('canvas')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Blocos' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Executar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Saída' })).not.toBeInTheDocument()
  })

  it('should run a runnable example and show its output', () => {
    const onRun = jest.fn()
    View({ onRun, output: { lines: ['10'], errorMessage: null } })

    fireEvent.click(screen.getByRole('button', { name: 'Executar' }))

    expect(onRun).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('region', { name: 'Saída' })).toHaveTextContent('10')
    expect(
      screen.queryByRole('button', { name: 'Verificar resposta' }),
    ).not.toBeInTheDocument()
  })

  it('should not run again while it is running', () => {
    View({ status: 'running', isLocked: true })

    expect(screen.getByRole('button', { name: 'Executar' })).toBeDisabled()
  })
})
