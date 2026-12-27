import * as Sentry from '@sentry/node'

import type { TelemetryProvider } from '@stardust/core/global/interfaces'
import { AppError } from '@stardust/core/global/errors'

import { ENV } from '@/constants'

function isSentryConfigured(): boolean {
  if (ENV.mode !== 'production') return false
  if (ENV.sentryDsn) return true

  console.warn('SENTRY_DSN is not set; errors will only be logged to the console')
  return false
}

const SAFE_HEADERS = ['accept', 'content-length', 'content-type', 'host', 'user-agent']

// Sentry attaches the request that failed. Secrets may be in its body, cookies, query
// string or any header, so only what is known to be safe is sent.
function keepSafeRequestData(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  const { request } = event
  if (!request) return event

  const headers = Object.entries(request.headers ?? {}).filter(([name]) =>
    SAFE_HEADERS.includes(name.toLowerCase()),
  )
  event.request = {
    method: request.method,
    url: request.url?.split('?')[0],
    headers: Object.fromEntries(headers),
  }

  return event
}

function initializeSentryClient(): Sentry.NodeClient | undefined {
  if (!isSentryConfigured()) return

  const sentry = Sentry.init({
    dsn: ENV.sentryDsn,
    beforeSend: keepSafeRequestData,
  })
  if (!sentry) throw new AppError('Falha ao inicializar o Sentry')

  return sentry
}

export class SentryTelemetryProvider implements TelemetryProvider {
  private readonly sentry?: Sentry.NodeClient

  constructor() {
    this.sentry = initializeSentryClient()
  }

  trackError(error: Error): void {
    if (this.sentry) {
      this.sentry.captureException(error)
      return
    }

    console.error(error)
  }
}
