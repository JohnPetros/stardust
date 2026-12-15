import { renderHook } from '@testing-library/react'

import { useInput } from '../useInput'

describe('useInput', () => {
  const Hook = (isVerified: boolean, isCorrect: boolean) =>
    renderHook(() => useInput({ answer: 'var', isVerified, isCorrect }))

  it('should size the input by the expected answer', () => {
    const { result } = Hook(false, false)

    expect(result.current.width).toBe('5.8ch')
  })

  it.each([
    [false, false, 'gray'],
    [true, false, 'red'],
    [true, true, 'green'],
  ])('should use verified %p and correct %p as %s', (isVerified, isCorrect, color) => {
    const { result } = Hook(isVerified, isCorrect)

    expect(result.current.background).toBe(color)
  })
})
