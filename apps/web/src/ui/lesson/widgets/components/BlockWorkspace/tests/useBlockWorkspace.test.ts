import { act, renderHook } from '@testing-library/react'

import { BlockAssembliesFaker } from '@stardust/core/lesson/entities/fakers'
import { BlockAssembly } from '@stardust/core/lesson/structures'

import { type Params, useBlockWorkspace } from '../useBlockWorkspace'

describe('useBlockWorkspace', () => {
  const dialog = { open: jest.fn(), close: jest.fn() }
  const consoleMock = { open: jest.fn(), close: jest.fn() }
  const assembly = BlockAssembly.create(BlockAssembliesFaker.fakeDto())

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useBlockWorkspace({
        kind: 'question',
        status: 'idle',
        assembly,
        restoreDialogRef: { current: dialog },
        consoleRef: { current: consoleMock },
        ...params,
      }),
    )

  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['a run', { isRunning: true }],
    ['an output', { output: { lines: ['10'], errorMessage: null } }],
    ['an error', { output: { lines: [], errorMessage: 'erro' } }],
  ])('should open the Console on %s', (_, params) => {
    Hook(params)

    expect(consoleMock.open).toHaveBeenCalled()
  })

  it('should keep the Console closed before a run', () => {
    Hook({ output: { lines: [], errorMessage: null } })

    expect(consoleMock.open).not.toHaveBeenCalled()
  })

  it('should start on the blocks and change the tab', () => {
    const { result } = Hook()

    expect(result.current.activeTab).toBe('blocks')
    act(() => result.current.handleTabChange('code'))

    expect(result.current.activeTab).toBe('code')
  })

  it('should move between the tabs with the arrows', () => {
    const { result } = Hook()
    const focus = jest.fn()
    const preventDefault = jest.fn()
    const event = {
      key: 'ArrowRight',
      preventDefault,
      currentTarget: { querySelector: () => ({ focus }) },
    }

    act(() => result.current.handleTabKeyDown(event as never))

    expect(result.current.activeTab).toBe('code')
    expect(focus).toHaveBeenCalledTimes(1)
    act(() => result.current.handleTabKeyDown({ ...event, key: 'ArrowLeft' } as never))
    expect(result.current.activeTab).toBe('blocks')
    act(() => result.current.handleTabKeyDown({ ...event, key: 'Enter' } as never))
    expect(preventDefault).toHaveBeenCalledTimes(2)
  })

  it('should ask before restoring a changed assembly', () => {
    const onRestore = jest.fn()
    const onRestoreConfirm = jest.fn()
    const { result } = Hook({ hasChanges: true, onRestore, onRestoreConfirm })

    act(() => result.current.handleRestoreClick())

    expect(result.current.isRestoreDialogOpen).toBe(true)
    expect(dialog.open).toHaveBeenCalledTimes(1)
    expect(onRestore).not.toHaveBeenCalled()
    act(() => result.current.handleRestoreConfirm())
    expect(onRestoreConfirm).toHaveBeenCalledTimes(1)
    expect(result.current.isRestoreDialogOpen).toBe(false)
  })

  it('should keep the assembly when the restore is cancelled', () => {
    const onRestoreConfirm = jest.fn()
    const { result } = Hook({ hasChanges: true, onRestoreConfirm })

    act(() => result.current.handleRestoreClick())
    act(() => result.current.handleRestoreCancel())

    expect(onRestoreConfirm).not.toHaveBeenCalled()
    expect(dialog.close).toHaveBeenCalledTimes(1)
  })

  it('should restore at once when nothing changed', () => {
    const onRestore = jest.fn()
    const { result } = Hook({ hasChanges: false, onRestore })

    act(() => result.current.handleRestoreClick())

    expect(onRestore).toHaveBeenCalledTimes(1)
    expect(dialog.open).not.toHaveBeenCalled()
  })

  it.each([
    ['idle', undefined, null],
    ['running', undefined, 'Executando… os blocos voltam a ser editáveis ao terminar.'],
    ['approved', undefined, 'Resposta aprovada'],
    ['rejected', undefined, 'Resposta incorreta'],
    ['verifying', undefined, 'Montagem bloqueada durante a verificação'],
    ['save', undefined, 'Não foi possível salvar seu progresso'],
    ['waiting', undefined, 'A verificação aguarda a cena. A nave não perdeu energia.'],
    ['technical', 'run', 'Não foi possível executar.'],
    ['technical', 'verify', 'Não foi possível verificar. A nave não perdeu energia.'],
  ] as const)(
    'should describe the %s status (%s)',
    (status, technicalAction, message) => {
      const { result } = Hook({ status, technicalAction })

      expect(result.current.statusMessage).toBe(message)
    },
  )

  it('should outline the blocks outside the main stack when they are loose', () => {
    const loose = BlockAssembly.create({
      stacks: [
        [{ id: 'loose-1', type: 'number', fields: { value: 1 } }],
        [
          { id: 'main-1', type: 'show-text', fields: { text: 'a' } },
          { id: 'main-2', type: 'show-text', fields: { text: 'b' } },
        ],
      ],
    })

    const { result } = Hook({ status: 'loose', assembly: loose })

    expect(result.current.looseBlockIds).toEqual(['loose-1'])
    expect(result.current.statusMessage).toBe(
      'Encaixe os blocos soltos na sequência principal antes de verificar',
    )
  })

  it('should only tell the approval in the history', () => {
    const { result } = Hook({ kind: 'history' })

    expect(result.current.statusMessage).toBe('Resposta aprovada')
  })
})
