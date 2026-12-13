'use client'

import type { AccountDto } from '@stardust/core/auth/entities/dtos'
import type { ReactNode } from 'react'
import { useEffect } from 'react'

import { CLIENT_ENV } from '@/constants'
import { markAnalyticsProviderAsInitialized } from '@/provision/analytics/useAnalyticsProvider'
import { ClientProvidersView } from './ClientProvidersView'

type ClientProps = {
  accountDto: AccountDto | null
  accessToken: string | null
  children: ReactNode
}

function checkTestingMode() {
  return (
    CLIENT_ENV.mode === 'testing' ||
    (typeof window !== 'undefined' && window.location.port === '3100')
  )
}

export const ClientProviders = ({ accountDto, accessToken, children }: ClientProps) => {
  const isTestingMode = checkTestingMode()

  useEffect(() => {
    // Analytics only runs in deployed environments, never in development or testing.
    if (CLIENT_ENV.mode !== 'production' && CLIENT_ENV.mode !== 'staging') return

    const { posthogProjectToken, posthogHost } = CLIENT_ENV
    if (!posthogProjectToken || !posthogHost) return

    let isCancelled = false

    async function initializePostHog(token: string, host: string) {
      const { default: posthog } = await import('posthog-js')
      if (isCancelled) return

      posthog.init(token, {
        api_host: host,
        autocapture: true,
        capture_pageview: true,
        bootstrap: accountDto?.id
          ? {
              distinctID: accountDto.id,
              isIdentifiedID: true,
            }
          : undefined,
        session_recording: {
          maskAllInputs: true,
        },
        loaded(client) {
          client.register({
            platform: 'web',
            environment: CLIENT_ENV.mode,
          })

          if (accountDto?.id && accountDto.email) {
            client.identify(accountDto.id, {
              email: accountDto.email,
            })
          }

          markAnalyticsProviderAsInitialized(client)
        },
      })
    }

    void initializePostHog(posthogProjectToken, posthogHost)

    return () => {
      isCancelled = true
    }
  }, [accountDto?.email, accountDto?.id])

  const viewProps = { isTestingMode, accountDto, accessToken }

  return <ClientProvidersView {...viewProps}>{children}</ClientProvidersView>
}
