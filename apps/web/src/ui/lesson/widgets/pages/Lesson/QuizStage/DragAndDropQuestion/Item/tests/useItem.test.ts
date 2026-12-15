import { renderHook } from '@testing-library/react'

import { useItem } from '../useItem'

type Params = Parameters<typeof useItem>[0]

describe('useItem', () => {
  const Hook = (params?: Partial<Params>) =>
    renderHook(() =>
      useItem({
        index: 1,
        originalDropZoneIndex: 100,
        label: 'um',
        isActive: false,
        isInSlot: false,
        isReadOnly: false,
        isVerified: false,
        isCorrect: false,
        ...params,
      }),
    )

  it('should size the item by its label', () => {
    const { result } = Hook()

    expect(result.current.style.width).toBe('3.5rem')
    expect(result.current.isDisabled).toBe(false)
  })

  it.each([
    [{ isInSlot: true, isVerified: true }, 'text-red-700', 'border-red-700'],
    [
      { isInSlot: true, isVerified: true, isCorrect: true },
      'text-green-400',
      'border-green-400',
    ],
    [{ isVerified: true, isCorrect: true }, 'text-gray-100', 'border-gray-10 p-1'],
    [
      { isActive: true, isInSlot: true },
      'text-gray-100',
      'border-none bg-transparent p-0',
    ],
  ])('should style the item of %p', (params, textColor, border) => {
    const { result } = Hook(params)

    expect(result.current.textColor).toBe(textColor)
    expect(result.current.border).toBe(border)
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
