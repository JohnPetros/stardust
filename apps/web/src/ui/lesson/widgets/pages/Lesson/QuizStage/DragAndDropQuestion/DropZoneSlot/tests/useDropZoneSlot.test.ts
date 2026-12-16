import { renderHook } from '@testing-library/react'

import { useDropZoneSlot } from '../useDropZoneSlot'

describe('useDropZoneSlot', () => {
  const Hook = (isVerified: boolean, isCorrect: boolean) =>
    renderHook(() => useDropZoneSlot({ index: 1, hasItem: false, isVerified, isCorrect }))

  it.each([
    [false, false, 'border-gray-100'],
    [true, false, 'border-red-700'],
    [true, true, 'border-green-400'],
  ])('should use verified %p and correct %p as %s', (isVerified, isCorrect, color) => {
    const { result } = Hook(isVerified, isCorrect)

    expect(result.current.borderColor).toBe(color)
  })
})
