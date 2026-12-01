import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  buildOriginGuardSource,
  ORIGIN_GUARD_PROBE_URL,
  ORIGIN_GUARD_READY_TITLE,
} from '@/mastra/agents/e2e-tester/browser/origin-guard'

const ORIGIN = 'https://staging.example.test'
const FOREIGN = 'https://elsewhere.example.test'

type Handler = (route: unknown) => Promise<unknown>
type Pause = {
  requestId: string
  frameId: string
  request: { url: string }
}
type InitPage = (options: { page: unknown }) => Promise<void>

function fakeSession(failing?: string) {
  let onPause: ((event: Pause) => void) | undefined
  const send = vi.fn(async (method: string, _params?: unknown) => {
    if (method === failing) throw new Error(`${method} failed`)

    return method === 'Page.getFrameTree' ? { frameTree: { frame: { id: 'main' } } } : {}
  })

  return {
    send,
    on: vi.fn((_event: string, listener: (event: Pause) => void) => {
      onPause = listener
    }),
    pause: (url: string, frameId = 'main') =>
      onPause?.({ requestId: 'request-1', frameId, request: { url } }),
  }
}

function fakeContext(session = fakeSession()) {
  let handler: Handler | undefined
  const context = {
    route: vi.fn(async (_pattern: string, registered: Handler) => {
      handler = registered
    }),
    newCDPSession: vi.fn(async () => session),
  }
  const createPage = () => ({ context: () => context })

  return {
    context,
    session,
    createPage,
    handle: (route: unknown) => {
      if (!handler) throw new Error('no route was registered')

      return handler(route)
    },
  }
}

type RouteOptions = {
  url: string
  page?: unknown
  isNavigation?: boolean
  isIframe?: boolean
  response?: { status: number; location?: string }
}

function fakeRoute(options: RouteOptions) {
  const { url, page, isNavigation = true, isIframe = false } = options
  const response = options.response
    ? {
        status: () => options.response?.status ?? 200,
        headers: () => ({ location: options.response?.location }),
      }
    : undefined
  const request = {
    url: () => url,
    isNavigationRequest: () => isNavigation,
    frame: () => {
      // Playwright throws for the first navigation of a new tab.
      if (!page) throw new Error('Frame for this navigation request is not available')

      return { page: () => page, parentFrame: () => (isIframe ? {} : null) }
    },
  }

  return {
    response,
    request: () => request,
    fallback: vi.fn(async () => undefined),
    abort: vi.fn(async (_reason: string) => undefined),
    fulfill: vi.fn(async (_options: Record<string, unknown>) => undefined),
    fetch: vi.fn(async (_options: Record<string, unknown>) => {
      if (!response) throw new Error('network failed')

      return response
    }),
  }
}

describe('origin guard', () => {
  let directory: string

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'origin-guard-test-'))
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
  })

  // Each test requires a new file, so the module state of the guard starts clean.
  async function loadGuard(origin = ORIGIN): Promise<InitPage> {
    const path = join(directory, 'origin-guard.cjs')
    await writeFile(path, buildOriginGuardSource(origin))

    return createRequire(import.meta.url)(path).default as InitPage
  }

  async function install() {
    const initPage = await loadGuard()
    const browser = fakeContext()
    const firstPage = browser.createPage()
    await initPage({ page: firstPage })

    return { ...browser, initPage, firstPage, secondPage: browser.createPage() }
  }

  it('keeps only the origin of the allowed URL, serialized as a string', () => {
    const source = buildOriginGuardSource(`${ORIGIN}/space?q="x"`)

    expect(source).toContain(`const ALLOWED_ORIGIN = "${ORIGIN}"`)
  })

  it('routes each context once and watches the documents of the first tab only', async () => {
    const guard = await install()

    await guard.initPage({ page: guard.secondPage })

    expect(guard.context.route).toHaveBeenCalledTimes(1)
    expect(guard.context.route).toHaveBeenCalledWith('**/*', expect.any(Function))
    expect(guard.context.newCDPSession).toHaveBeenCalledTimes(1)
    expect(guard.context.newCDPSession).toHaveBeenCalledWith(guard.firstPage)
    expect(guard.session.send).toHaveBeenCalledWith('Fetch.enable', {
      patterns: [{ urlPattern: '*', resourceType: 'Document' }],
    })
  })

  it('routes an isolated context too, without claiming a second first tab', async () => {
    const guard = await install()
    const isolated = fakeContext()

    await guard.initPage({ page: isolated.createPage() })

    expect(isolated.context.route).toHaveBeenCalledTimes(1)
    expect(isolated.context.newCDPSession).not.toHaveBeenCalled()
  })

  it.each(['first', 'second', 'new'] as const)(
    'aborts a top-level navigation to another origin from the %s tab',
    async (tab) => {
      const guard = await install()
      const page = { first: guard.firstPage, second: guard.secondPage, new: undefined }
      const route = fakeRoute({ url: `${FOREIGN}/x`, page: page[tab] })

      await guard.handle(route)

      expect(route.abort).toHaveBeenCalledWith('blockedbyclient')
      expect(route.fallback).not.toHaveBeenCalled()
      expect(route.fetch).not.toHaveBeenCalled()
    },
  )

  it('lets the first tab navigate inside the origin', async () => {
    const guard = await install()
    const route = fakeRoute({ url: `${ORIGIN}/space`, page: guard.firstPage })

    await guard.handle(route)

    expect(route.fallback).toHaveBeenCalledTimes(1)
    expect(route.fetch).not.toHaveBeenCalled()
  })

  it('leaves iframes and requests that are not navigations untouched', async () => {
    const guard = await install()
    const iframe = fakeRoute({ url: FOREIGN, page: guard.firstPage, isIframe: true })
    const resource = fakeRoute({
      url: FOREIGN,
      page: guard.firstPage,
      isNavigation: false,
    })

    await guard.handle(iframe)
    await guard.handle(resource)

    expect(iframe.fallback).toHaveBeenCalledTimes(1)
    expect(resource.fallback).toHaveBeenCalledTimes(1)
    expect(iframe.abort).not.toHaveBeenCalled()
    expect(resource.abort).not.toHaveBeenCalled()
  })

  it('answers the readiness probe', async () => {
    const guard = await install()
    const route = fakeRoute({ url: ORIGIN_GUARD_PROBE_URL, page: guard.firstPage })

    await guard.handle(route)

    expect(route.fulfill).toHaveBeenCalledWith({
      contentType: 'text/html',
      body: `<title>${ORIGIN_GUARD_READY_TITLE}</title>`,
    })
  })

  it.each(['second', 'new'] as const)(
    'resolves one hop for the %s tab and returns a final response as it is',
    async (tab) => {
      const guard = await install()
      const route = fakeRoute({
        url: `${ORIGIN}/landed`,
        page: tab === 'second' ? guard.secondPage : undefined,
        response: { status: 200 },
      })

      await guard.handle(route)

      expect(route.fetch).toHaveBeenCalledWith({ maxRedirects: 0 })
      expect(route.fulfill).toHaveBeenCalledWith({ response: route.response })
      expect(route.fallback).not.toHaveBeenCalled()
    },
  )

  it.each([301, 302, 303, 307, 308])(
    'aborts a %i redirect to another origin in a new tab',
    async (status) => {
      const guard = await install()
      const route = fakeRoute({
        url: `${ORIGIN}/redirect`,
        response: { status, location: `${FOREIGN}/x` },
      })

      await guard.handle(route)

      expect(route.abort).toHaveBeenCalledWith('blockedbyclient')
      expect(route.fulfill).not.toHaveBeenCalled()
    },
  )

  it('turns an allowed redirect into a new navigation, with the address escaped', async () => {
    const guard = await install()
    const route = fakeRoute({
      url: `${ORIGIN}/redirect`,
      response: { status: 302, location: '/landed?a=1&b="2"' },
    })

    await guard.handle(route)

    expect(route.fulfill).toHaveBeenCalledWith({
      contentType: 'text/html',
      body: `<meta http-equiv="refresh" content="0;url=${ORIGIN}/landed?a=1&amp;b=%222%22">`,
    })
  })

  it('reports a hop that cannot be resolved as a failure, not as a block', async () => {
    const guard = await install()
    const route = fakeRoute({ url: `${ORIGIN}/landed` })

    await guard.handle(route)

    expect(route.abort).toHaveBeenCalledWith('failed')
    expect(route.abort).toHaveBeenCalledTimes(1)
  })

  const redirectInside = (from = '/loop', to = from) =>
    fakeRoute({
      url: `${ORIGIN}${from}`,
      response: { status: 302, location: to },
    })

  async function followLoop(guard: Awaited<ReturnType<typeof install>>, hops: number) {
    const routes = Array.from({ length: hops }, () => redirectInside())

    for (const route of routes) await guard.handle(route)

    return routes
  }

  it.each([
    ['one address', ['/loop', '/loop']],
    ['two addresses', ['/ping', '/pong']],
    ['an address with a hash', ['/loop', '/loop#top']],
  ])('stops a redirect loop of a new tab over %s after 20 hops', async (_title, loop) => {
    const guard = await install()
    const routes = Array.from({ length: 21 }, (_item, hop) =>
      redirectInside(loop[hop % 2].split('#')[0], loop[(hop + 1) % 2]),
    )

    for (const route of routes) await guard.handle(route)

    for (const route of routes.slice(0, 20)) expect(route.abort).not.toHaveBeenCalled()
    expect(routes[20].abort).toHaveBeenCalledWith('failed')
    expect(routes[20].fulfill).not.toHaveBeenCalled()
  })

  it('counts each redirect chain on its own', async () => {
    const guard = await install()
    await followLoop(guard, 20)
    const other = redirectInside('/other', '/landed')

    await guard.handle(other)

    expect(other.abort).not.toHaveBeenCalled()
  })

  it.each([
    ['a final response', { status: 200 }],
    ['a redirect to another origin', { status: 302, location: `${FOREIGN}/x` }],
    ['a network failure', undefined],
  ])('forgets a chain that ends in %s', async (_title, response) => {
    const guard = await install()
    await followLoop(guard, 19)
    await guard.handle(fakeRoute({ url: `${ORIGIN}/loop`, response }))

    const routes = await followLoop(guard, 20)

    for (const route of routes) expect(route.abort).not.toHaveBeenCalled()
  })

  it.each([
    ['fails a document of the first tab from another origin', FOREIGN, 'main', true],
    ['continues a document of the origin', `${ORIGIN}/space`, 'main', false],
    ['continues a document of an iframe', FOREIGN, 'child', false],
    ['continues the readiness probe', ORIGIN_GUARD_PROBE_URL, 'main', false],
  ])('over CDP %s', async (_title, url, frameId, blocked) => {
    const guard = await install()

    guard.session.pause(url, frameId)

    expect(guard.session.send).toHaveBeenLastCalledWith(
      blocked ? 'Fetch.failRequest' : 'Fetch.continueRequest',
      blocked
        ? { requestId: 'request-1', errorReason: 'BlockedByClient' }
        : { requestId: 'request-1' },
    )
  })

  it.each(['Page.getFrameTree', 'Fetch.enable'])(
    'fails the installation and never trusts the tab when %s fails',
    async (method) => {
      const initPage = await loadGuard()
      const browser = fakeContext(fakeSession(method))
      const page = browser.createPage()

      await expect(initPage({ page })).rejects.toThrow(`${method} failed`)

      const route = fakeRoute({
        url: `${ORIGIN}/space`,
        page,
        response: { status: 200 },
      })
      await browser.handle(route)

      expect(route.fallback).not.toHaveBeenCalled()
      expect(route.fetch).toHaveBeenCalledWith({ maxRedirects: 0 })
    },
  )

  it('fails the installation when the context cannot be routed', async () => {
    const initPage = await loadGuard()
    const browser = fakeContext()
    browser.context.route.mockRejectedValueOnce(new Error('route failed'))

    await expect(initPage({ page: browser.createPage() })).rejects.toThrow('route failed')
  })
})
