import { NextResponse } from 'next/server'

import { CLIENT_ENV } from '@/constants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const isServerHealthy = await getServerHealth()
  return NextResponse.json(
    { status: isServerHealthy ? 'UP' : 'DOWN', server: isServerHealthy ? 'UP' : 'DOWN' },
    { status: isServerHealthy ? 200 : 503, headers: NO_STORE_HEADERS },
  )
}

const SERVER_HEALTH_TIMEOUT_IN_MILLISECONDS = 5_000
const SERVER_HEALTH_CACHE_TTL_IN_MILLISECONDS = 5_000
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

let cachedServerHealth: { expiresAt: number; isHealthy: Promise<boolean> } | null = null

function getServerHealth() {
  const now = Date.now()
  if (!cachedServerHealth || cachedServerHealth.expiresAt <= now) {
    cachedServerHealth = {
      expiresAt: now + SERVER_HEALTH_CACHE_TTL_IN_MILLISECONDS,
      isHealthy: checkServerHealth(),
    }
  }
  return cachedServerHealth.isHealthy
}

async function checkServerHealth() {
  return fetch(`${CLIENT_ENV.stardustServerUrl}/health`, {
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(SERVER_HEALTH_TIMEOUT_IN_MILLISECONDS),
  })
    .then((response) => response.ok)
    .catch(() => false)
}
