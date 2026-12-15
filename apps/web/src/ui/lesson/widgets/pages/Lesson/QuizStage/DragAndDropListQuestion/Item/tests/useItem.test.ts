import { renderHook } from '@testing-library/react'

import { useItem } from '../useItem'

type Params = Parameters<typeof useItem>[0]

describe('useItem', () => {
  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useItem({
        id: 1,
        label: '\t\tretorne x',
        isActive: false,
        isReadOnly: false,
        isVerified: false,
        isCorrect: false,
        ...params,
      }),
    )

  it('should indent the label by its tabs', () => {
    const { result } = Hook()

    expect(result.current.marginLeft).toBe(24)
  })

  it.each([
    [{}, 'gray'],
    [{ isActive: true }, 'blue'],
    [{ isVerified: true }, 'red'],
    [{ isVerified: true, isCorrect: true }, 'green'],
  ])('should color the item of %p as %s', (params, color) => {
    const { result } = Hook(params)

    expect(result.current.labelBackground).toBe(color)
    expect(result.current.iconColor).toBe(color)
  })

  it('should allow dragging an unverified item', () => {
    const { result } = Hook()

    expect(result.current.isDisabled).toBe(false)
  })

  it.each([[{ isReadOnly: true }], [{ isVerified: true }]])(
    'should not drag when locked by %p',
    (params) => {
      const { result } = Hook(params)

      expect(result.current.isDisabled).toBe(true)
      expect(result.current.listeners).toBeUndefined()
    },
  )
})
