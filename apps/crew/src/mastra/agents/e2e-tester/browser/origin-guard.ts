export const ORIGIN_GUARD_PROBE_URL = 'http://origin-guard.invalid/ready'
export const ORIGIN_GUARD_READY_TITLE = 'origin-guard-ready'

// Kept as text: Playwright MCP loads it from a file with `require`, and a bundler may rewrite
// the body of a serialized function. It must stay self-contained CommonJS.
const GUARD_BODY = `
const guardedContexts = new WeakSet()
// The first tab is intercepted before it can navigate. No other tab can promise that.
let primaryPage
let primaryClaimed = false

const isForeign = (url) => url !== PROBE_URL && new URL(url).origin !== ALLOWED_ORIGIN

// Request routing never sees redirect hops, so the first tab also watches documents over CDP.
const interceptRedirects = async (page) => {
  const session = await page.context().newCDPSession(page)
  const { frameTree } = await session.send('Page.getFrameTree')
  session.on('Fetch.requestPaused', ({ requestId, frameId, request }) => {
    const blocked = frameId === frameTree.frame.id && isForeign(request.url)
    const command = blocked
      ? session.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' })
      : session.send('Fetch.continueRequest', { requestId })
    command.catch(() => {})
  })
  await session.send('Fetch.enable', {
    patterns: [{ urlPattern: '*', resourceType: 'Document' }],
  })
}

// A synthesized hop escapes the browser's redirect limit, so each chain is capped. The map
// holds, for each address about to be opened, how many hops led to it.
const MAX_REDIRECT_HOPS = 20
const chainLengths = new Map()
const withoutHash = (url) => url.split('#')[0]

// Other tabs resolve one hop at a time: an allowed redirect becomes a new, checked navigation.
// Waiting for CDP here would deadlock, because Chromium holds those commands until it commits.
const openOneHop = async (route, request) => {
  const address = withoutHash(request.url())
  const hops = chainLengths.get(address) ?? 0
  chainLengths.delete(address)
  const response = await route.fetch({ maxRedirects: 0 })
  const location = response.headers().location
  if (response.status() < 300 || response.status() >= 400 || !location) {
    return route.fulfill({ response })
  }
  const target = new URL(location, request.url())
  if (isForeign(target.href)) return route.abort('blockedbyclient')
  if (hops >= MAX_REDIRECT_HOPS) return route.abort('failed')
  chainLengths.set(withoutHash(target.href), hops + 1)
  const href = target.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  return route.fulfill({
    contentType: 'text/html',
    body: '<meta http-equiv="refresh" content="0;url=' + href + '">',
  })
}

const frameOf = (request) => {
  try {
    return request.frame()
  } catch {
    // The first navigation of a new tab has no frame yet: treat it as top-level.
    return null
  }
}

const handleRoute = async (route) => {
  const request = route.request()
  if (!request.isNavigationRequest()) return route.fallback()
  const frame = frameOf(request)
  if (frame && frame.parentFrame()) return route.fallback()
  if (request.url() === PROBE_URL) {
    return route.fulfill({ contentType: 'text/html', body: READY_PAGE })
  }
  if (isForeign(request.url())) return route.abort('blockedbyclient')
  if (frame && frame.page() === primaryPage) return route.fallback()
  try {
    return await openOneHop(route, request)
  } catch {
    // A network failure must not look like a blocked navigation.
    return route.abort('failed')
  }
}

// Playwright MCP calls this for every new tab. A failure here fails the tool call.
exports.default = async ({ page }) => {
  const context = page.context()
  if (!guardedContexts.has(context)) {
    await context.route('**/*', handleRoute)
    guardedContexts.add(context)
  }
  if (!primaryClaimed) {
    primaryClaimed = true
    await interceptRedirects(page)
    primaryPage = page
  }
}
`

/** Source of the Playwright MCP init page that keeps top-level documents in one origin. */
export function buildOriginGuardSource(allowedOrigin: string): string {
  return [
    "'use strict'",
    `const ALLOWED_ORIGIN = ${JSON.stringify(new URL(allowedOrigin).origin)}`,
    `const PROBE_URL = ${JSON.stringify(ORIGIN_GUARD_PROBE_URL)}`,
    `const READY_PAGE = ${JSON.stringify(`<title>${ORIGIN_GUARD_READY_TITLE}</title>`)}`,
    GUARD_BODY,
  ].join('\n')
}
