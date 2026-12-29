import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

export const ENVIRONMENTS: readonly TerminalEnvironment[] = [
  'staging',
  'production',
  'local',
]

export const DEFAULT_ENVIRONMENT: TerminalEnvironment = 'staging'

export const SERVER_BASE_URLS: Record<TerminalEnvironment, string> = {
  staging: 'https://server-staging.stardust-app.com.br',
  production: 'https://api.stardust-app.com.br',
  local: 'http://localhost:3334',
}

export const REQUEST_TIMEOUT_IN_MILLISECONDS = 30_000

export const PLAN_CHECK_ATTEMPTS = 3

export const PLAN_CHECK_INTERVAL_IN_MILLISECONDS = 2_000
