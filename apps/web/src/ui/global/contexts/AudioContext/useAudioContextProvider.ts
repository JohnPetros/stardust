import { useMemo, useState } from 'react'

import { COOKIES } from '@/constants'
import type { AudioContextValue } from './types'
import { useCookieActions } from '../../hooks/useCookieActions'

export function useAudioContextProvider(isDefaultAudioDisabled: boolean) {
  const { setCookie, deleteCookie } = useCookieActions()
  const [isAudioDisabled, setIsAudioDisabled] = useState(isDefaultAudioDisabled)

  const contextValue: AudioContextValue = useMemo(() => {
    async function playAudio(audioFile: string) {
      if (isAudioDisabled) return

      try {
        await new Audio(`/audios/${audioFile}`).play()
      } catch {
        // The browser blocks sounds before the first interaction with the page. They are
        // only a complement, so the screen goes on without them.
      }
    }

    async function toggleAudioDisability() {
      if (isAudioDisabled) {
        await deleteCookie(COOKIES.isAudioDisabled.key)
        setIsAudioDisabled(false)
      } else {
        await setCookie({ key: COOKIES.isAudioDisabled.key, value: 'true' })
        setIsAudioDisabled(true)
      }
    }

    return {
      isAudioDisabled,
      playAudio,
      toggleAudioDisability,
    }
  }, [isAudioDisabled, setCookie, deleteCookie])

  return contextValue
}
