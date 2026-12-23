import { fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'

import { BlockAssembliesFaker } from '@stardust/core/lesson/entities/fakers'
import { BlockActivity, BlockAssembly } from '@stardust/core/lesson/structures'

import { BlockWorkspaceView } from '../BlockWorkspaceView'

jest.mock(
  'next/dynamic',
  () => () =>
    function BlocklyCanvasMock({
      activity,
      isReadOnly,
    }: {
      activity?: unknown
      isReadOnly: boolean
    }) {
      return (
        <div data-testid='canvas' data-bank={!!activity} data-readonly={isReadOnly} />
      )
    },
)
jest.mock('@/ui/global/widgets/components/Tooltip', () => ({
  Tooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
jest.mock('@/ui/global/widgets/components/AlertDialog', () => ({
  AlertDialog: ({
    title,
    body,
    action,
    cancel,
  }: {
    title: string
    body: ReactNode
    action: ReactNode
    cancel: ReactNode
  }) => (
    <div role='alertdialog' aria-label={title}>
      {body}
      {action}
      {cancel}
    </div>
  ),
}))

const activity = BlockActivity.create({
  initialAssembly: BlockAssembliesFaker.fakeDto(),
  allowedBlocks: [
    { type: 'number', maxCount: 1 },
    { type: 'show-value' },
    { type: 'create-variable' },
    { type: 'get-variable' },
  ],
})

type Props = ComponentProps<typeof BlockWorkspaceView>

const View = (props?: Partial<Props>) =>
  render(
    <BlockWorkspaceView
      kind='question'
      mode='run'
      assembly={BlockAssembly.create(BlockAssembliesFaker.fakeDto())}
      activity={activity}
      code='var x = 10'
      status='idle'
      canRun
      canVerify
      canRestore
      activeTab='blocks'
      statusMessage={null}
      looseBlockIds={[]}
      restoreDialogRef={{ current: null }}
      consoleRef={{ current: null }}
      onTabChange={jest.fn()}
      onTabKeyDown={jest.fn()}
      onRestoreClick={jest.fn()}
      onRestoreDialogConfirm={jest.fn()}
      onRestoreDialogCancel={jest.fn()}
      onRestoreDialogOpenChange={jest.fn()}
      {...props}
    />,
  )

function getButton(name: string) {
  return screen.getByRole('button', { name })
}

describe('BlockWorkspaceView', () => {
  it('should offer restore, run and verify on an execution question', () => {
    const onRun = jest.fn()
    const onVerify = jest.fn()
    const onRestoreClick = jest.fn()
    View({ onRun, onVerify, onRestoreClick })

    fireEvent.click(getButton('Executar'))
    fireEvent.click(getButton('Verificar resposta'))
    fireEvent.click(getButton('Restaurar montagem inicial'))

    expect(onRun).toHaveBeenCalledTimes(1)
    expect(onVerify).toHaveBeenCalledTimes(1)
    expect(onRestoreClick).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('region', { name: 'Saída' })).toBeInTheDocument()
  })

  it('should not offer to run an assembly question', () => {
    View({ mode: 'assemble' })

    expect(screen.queryByRole('button', { name: 'Executar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Saída' })).not.toBeInTheDocument()
  })

  it('should disable what is not allowed and tell it is verifying', () => {
    View({
      status: 'verifying',
      canRun: false,
      canVerify: false,
      canRestore: false,
      isLocked: true,
    })

    expect(getButton('Verificando…')).toBeDisabled()
    expect(getButton('Executar')).toBeDisabled()
    expect(getButton('Restaurar montagem inicial')).toBeDisabled()
    expect(screen.getByTestId('canvas')).toHaveAttribute('data-readonly', 'true')
  })

  it('should show the status in a polite region', () => {
    View({ status: 'rejected', statusMessage: 'Resposta incorreta' })

    expect(screen.getByRole('status')).toHaveTextContent('Resposta incorreta')
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('should offer to try saving again', () => {
    const onSaveRetry = jest.fn()
    View({ status: 'save', statusMessage: 'falhou', onSaveRetry })

    fireEvent.click(getButton('Tentar novamente'))

    expect(onSaveRetry).toHaveBeenCalledTimes(1)
  })

  it('should hide the bank of an approved assembly', () => {
    View({ status: 'approved', isApproved: true })

    expect(screen.getByTestId('canvas')).toHaveAttribute('data-bank', 'false')
  })

  it('should tell a run in the Saída whatever the header says', () => {
    View({ status: 'approved', isApproved: true, isRunning: true })

    expect(screen.getByRole('region', { name: 'Saída' })).toHaveTextContent(
      'Executando a montagem atual…',
    )
  })

  it('should list in the Console what the program wrote and its error', () => {
    View({ output: { lines: ['10'], errorMessage: 'Bloco mostrar: erro' } })

    const items = screen.getAllByRole('listitem').map((item) => item.textContent)

    expect(items).toEqual(['Bloco mostrar: erro', '10'])
  })

  it('should list only the last lines of a long output, after its error', () => {
    const lines = Array.from({ length: 250 }, (_, index) => `linha ${index + 1}`)
    View({ output: { lines, errorMessage: 'Programa interrompido' } })

    const items = screen.getAllByRole('listitem').map((item) => item.textContent)

    expect(items).toEqual([
      'Programa interrompido',
      'Mostrando as últimas 200 linhas.',
      ...lines.slice(50),
    ])
  })

  it('should show the tabs and the code', () => {
    const onTabChange = jest.fn()
    View({ activeTab: 'code', onTabChange })

    expect(screen.getByRole('tab', { name: 'Código' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('list', { name: 'Código gerado' })).toHaveTextContent(
      '1var x = 10',
    )
    fireEvent.click(screen.getByRole('tab', { name: 'Blocos' }))
    expect(onTabChange).toHaveBeenCalledWith('blocks')
  })

  it('should confirm before discarding the changes', () => {
    const onRestoreDialogConfirm = jest.fn()
    const onRestoreDialogCancel = jest.fn()
    View({ onRestoreDialogConfirm, onRestoreDialogCancel })

    fireEvent.click(getButton('Descartar alterações'))
    fireEvent.click(getButton('Cancelar'))

    expect(
      screen.getByRole('alertdialog', { name: 'Voltar para a montagem inicial?' }),
    ).toBeInTheDocument()
    expect(onRestoreDialogConfirm).toHaveBeenCalledTimes(1)
    expect(onRestoreDialogCancel).toHaveBeenCalledTimes(1)
  })

  it('should offer only to run a runnable example', () => {
    View({ kind: 'example', mode: undefined, activity: undefined, onRun: jest.fn() })

    expect(getButton('Executar')).toBeInTheDocument()
    expect(
      screen.getAllByRole('button', { name: /Executar|Verificar|Restaurar/ }),
    ).toEqual([getButton('Executar')])
  })

  it.each(['example', 'history'] as const)('should offer no action on a %s', (kind) => {
    View({ kind, mode: undefined, activity: undefined })

    expect(
      screen.queryByRole('button', { name: /Executar|Verificar|Restaurar/ }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
})
