import { renderHook } from '@testing-library/react'

import { TextBlocksFaker } from '@stardust/core/lesson/entities/fakers'

import type { TextBlockEditorItem } from '../../../types'
import { useTextBlockCard } from '../useTextBlockCard'

describe('useTextBlockCard', () => {
  const Hook = (type: TextBlockEditorItem['type']) => {
    const item: TextBlockEditorItem = {
      ...TextBlocksFaker.fakeDto({ type }),
      id: 'block-id',
      type,
    }

    return renderHook(() => useTextBlockCard({ item, hasStoredAudioFile: false }))
  }

  it('should flag a lottie block and disable audio, picture and execution', () => {
    const { result } = Hook('lottie')

    expect(result.current.isLottie).toBe(true)
    expect(result.current.canHaveAudio).toBe(false)
    expect(result.current.canShowPictureField).toBe(false)
    expect(result.current.canShowRunnableField).toBe(false)
  })

  it('should flag a blocks block and disable audio, picture and execution', () => {
    const { result } = Hook('blocks')

    expect(result.current.isBlocks).toBe(true)
    expect(result.current.isLottie).toBe(false)
    expect(result.current.canHaveAudio).toBe(false)
    expect(result.current.canShowPictureField).toBe(false)
    expect(result.current.canShowRunnableField).toBe(false)
  })

  it('should keep the controls of a common block', () => {
    const { result } = Hook('default')

    expect(result.current.isLottie).toBe(false)
    expect(result.current.isBlocks).toBe(false)
    expect(result.current.canHaveAudio).toBe(true)
    expect(result.current.canShowPictureField).toBe(true)
    expect(result.current.canShowRunnableField).toBe(false)
  })
})
