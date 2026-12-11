import { NextResponse } from 'next/server'

import { CLIENT_ENV } from '@/constants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const isServerHealthy = await checkServerHealth()
  return NextResponse.json(
    { status: isServerHealthy ? 'UP' : 'DOWN', server: isServerHealthy ? 'UP' : 'DOWN' },
    { status: isServerHealthy ? 200 : 503, headers: NO_STORE_HEADERS },
  )
}

const SERVER_HEALTH_TIMEOUT_IN_MILLISECONDS = 5_000
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' }

async function checkServerHealth() {
  return fetch(`${CLIENT_ENV.stardustServerUrl}/health`, {
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(SERVER_HEALTH_TIMEOUT_IN_MILLISECONDS),
  })
    .then((response) => response.ok)
    .catch(() => false)
}
