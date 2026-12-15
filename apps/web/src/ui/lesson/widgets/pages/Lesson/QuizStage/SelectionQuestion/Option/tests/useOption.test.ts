import { act, renderHook } from '@testing-library/react'

import { useOption } from '../useOption'

type Params = Parameters<typeof useOption>[0]

describe('useOption', () => {
  let onSelect: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useOption({
        label: '87.5',
        state: 'idle',
        isDisabled: false,
        onSelect,
        ...params,
      }),
    )

  beforeEach(() => {
    onSelect = jest.fn()
  })

  it('should select an enabled option', () => {
    const { result } = Hook()

    act(() => result.current.handleSelect())

    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('should not select a locked option', () => {
    const { result } = Hook({ state: 'incorrect', isDisabled: true })

    act(() => result.current.handleSelect())

    expect(onSelect).not.toHaveBeenCalled()
    expect(result.current.appearance).toBe('incorrect')
  })

  it('should treat an idle disabled option as locked', () => {
    const { result } = Hook({ isDisabled: true })

    expect(result.current.appearance).toBe('locked')
  })

  it.each([
    ['87.5', false],
    ['combustivel + distancia', false],
    ['verdadeiro', false],
    ['escreva("Olá mundo")', false],
    ['Um erro, porque não é possível somar 75 com 12.5', true],
  ])('should tell whether "%s" is prose', (label, isProse) => {
    const { result } = Hook({ label })

    expect(result.current.isProse).toBe(isProse)
  })
})
