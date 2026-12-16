import { act, renderHook } from '@testing-library/react'

import { useCheckbox } from '../useCheckbox'

type Params = Parameters<typeof useCheckbox>[0]

describe('useCheckbox', () => {
  let onCheck: jest.Mock

  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useCheckbox({
        isChecked: true,
        isReadOnly: false,
        isVerified: false,
        isCorrect: false,
        onCheck,
        ...params,
      }),
    )

  beforeEach(() => {
    onCheck = jest.fn()
  })

  it.each([
    [{ isChecked: false }, 'gray'],
    [{}, 'blue'],
    [{ isVerified: true }, 'red'],
    [{ isVerified: true, isCorrect: true }, 'green'],
  ])('should style the option as %p → %s', (params, style) => {
    const { result } = Hook(params)

    expect(result.current.style).toBe(style)
  })

  it('should check an unlocked option', () => {
    const { result } = Hook()

    act(() => result.current.handleCheckedChange())

    expect(onCheck).toHaveBeenCalledTimes(1)
  })

  it.each([[{ isReadOnly: true }], [{ isVerified: true }]])(
    'should not change when locked by %p',
    (params) => {
      const { result } = Hook(params)

      act(() => result.current.handleCheckedChange())

      expect(result.current.isLocked).toBe(true)
      expect(onCheck).not.toHaveBeenCalled()
    },
  )

  it('should click the checkbox when Space is pressed', () => {
    const { result } = Hook()
    const click = jest.fn()
    result.current.checkboxRef.current = { click } as unknown as HTMLButtonElement

    act(() => result.current.handleKeydown({ key: ' ' } as never))
    act(() => result.current.handleKeydown({ key: 'Enter' } as never))

    expect(click).toHaveBeenCalledTimes(1)
  })
})
