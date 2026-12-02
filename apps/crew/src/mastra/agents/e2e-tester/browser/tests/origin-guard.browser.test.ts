// Real browser: `pnpm --filter @stardust/crew run test:browser`. Local servers only.
import { execFileSync } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { strFromU8, unzipSync } from 'fflate'
import { chromium } from 'playwright-core'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import {
  type BrowserTool,
  BrowserSession,
} from '@/mastra/agents/e2e-tester/browser/browser-session'
import { TraceSanitizer } from '@/mastra/agents/e2e-tester/browser/trace-sanitizer'

const SESSION_COOKIE = 'session-cookie-value-0123456789'
const SETTLE_MS = 1_000

type Outcome = { failed: boolean; text: string }

describe('origin guard with a real browser', () => {
  const externalRequests: string[] = []
  const servers: Server[] = []
  let appUrl: string
  let externalUrl: string
  let root: string
  let session: BrowserSession
  let controller: AbortController
  let browsersBefore: number

  function countBrowserProcesses(): number {
    const executable = chromium.executablePath()

    return execFileSync('ps', ['-eo', 'args'])
      .toString()
      .split('\n')
      .filter((line) => line.startsWith(executable)).length
  }

  async function listen(
    handler: (url: string, cookie: string, response: ServerResponse) => void,
  ): Promise<string> {
    const server = createServer((request, response) =>
      handler(request.url ?? '/', request.headers.cookie ?? '', response),
    )
    servers.push(server)
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))

    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  }

  function renderPage(): string {
    return `<h1>APP</h1>
<a href="${externalUrl}/link">link</a>
<a href="${externalUrl}/blank" target="_blank">blank</a>
<button onclick="window.open('${externalUrl}/popup')">popup</button>
<button onclick="location.href='${externalUrl}/script'">script</button>
<form action="${externalUrl}/form"><button>form</button></form>
<a href="/redirect">redirect</a>
<a href="/chain">chain</a>
<a href="/redirect" target="_blank">redirectblank</a>
<a href="/chain" target="_blank">chainblank</a>
<form action="/form-redirect" method="post"><button>postredirect</button></form>
<a href="/same">same</a>
<a href="/same" target="_blank">sameblank</a>
<form action="/form-redirect" method="post" target="_blank"><button>postblank</button></form>
<button onclick="window.open('/landed')">samepopup</button>
<iframe src="${externalUrl}/iframe"></iframe>`
  }

  async function call(
    name: string,
    input: Record<string, unknown> = {},
  ): Promise<Outcome> {
    const tool = session.tools()[name] as unknown as BrowserTool

    try {
      const result = (await tool.execute?.(input, {})) as {
        isError?: boolean
        content?: Array<{ text?: string }>
      }

      return {
        failed: Boolean(result.isError),
        text: (result.content ?? []).map((part) => part.text ?? '').join('\n'),
      }
    } catch (error) {
      return { failed: true, text: (error as Error).message }
    }
  }

  async function snapshot(): Promise<string> {
    return (await call('browser_snapshot')).text
  }

  async function listTabs(): Promise<string> {
    return (await call('browser_tabs', { action: 'list' })).text
  }

  // The worker redirects out of the origin, a path that never reaches the application server.
  function renderWorkerPage(): string {
    return `<h1 id="state">loading</h1>
<a href="/worker-redirect">worker</a>
<a href="/worker-redirect-blank" target="_blank">workerblank</a>
<script>
const ready = () => { state.textContent = 'controlled' }
navigator.serviceWorker.addEventListener('controllerchange', ready)
navigator.serviceWorker.register('/sw.js').then(() => {
  if (navigator.serviceWorker.controller) ready()
})
</script>`
  }

  function buildWorkerScript(): string {
    return `self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(clients.claim()))
self.addEventListener('fetch', (event) => {
  const path = new URL(event.request.url).pathname
  if (path.startsWith('/worker-redirect')) {
    event.respondWith(Response.redirect('${externalUrl}' + path, 302))
  }
})`
  }

  async function click(label: string): Promise<void> {
    const ref = new RegExp(`(?:link|button) "${label}" \\[ref=(\\w+)\\]`).exec(
      await snapshot(),
    )?.[1]

    expect(ref, `no element "${label}" in the snapshot`).toBeDefined()

    await call('browser_click', { element: label, target: ref })
    await sleep(SETTLE_MS)
  }

  async function startSession(storageStatePath?: string): Promise<BrowserSession> {
    return BrowserSession.start(
      {
        caseDirectory: await mkdtemp(join(root, 'case-')),
        storageStatePath,
        signal: controller.signal,
      },
      { allowedOrigin: appUrl },
    )
  }

  beforeAll(async () => {
    browsersBefore = countBrowserProcesses()
    root = await mkdtemp(join(tmpdir(), 'origin-guard-browser-'))
    externalUrl = await listen((url, _cookie, response) => {
      if (url !== '/favicon.ico') externalRequests.push(url)
      response.setHeader('content-type', 'text/html')
      response.end('<h1>EXTERNAL</h1>')
    })
    appUrl = await listen((url, cookie, response) => {
      const redirects: Record<string, string> = {
        '/redirect': `${externalUrl}/redirect`,
        '/chain': '/chain-2',
        '/chain-2': `${externalUrl}/chain`,
        '/same': '/landed',
        '/form-redirect': `${externalUrl}/form-redirect`,
      }
      const location = redirects[url]

      if (location) {
        response.writeHead(302, { location })
        response.end()
        return
      }

      if (url === '/sw.js') {
        response.setHeader('content-type', 'text/javascript')
        response.end(buildWorkerScript())
        return
      }

      response.setHeader('content-type', 'text/html')

      if (url === '/worker') {
        response.end(renderWorkerPage())
        return
      }

      if (url === '/whoami') {
        response.end(
          `<h1>${cookie.includes(SESSION_COOKIE) ? 'KNOWN' : 'ANONYMOUS'}</h1>`,
        )
        return
      }

      response.setHeader('set-cookie', `sid=${SESSION_COOKIE}; Path=/; HttpOnly`)
      response.end(url === '/landed' ? '<h1>LANDED</h1>' : renderPage())
    })
  })

  beforeEach(async () => {
    controller = new AbortController()
    session = await startSession()
    externalRequests.length = 0
    await call('browser_navigate', { url: appUrl })
  })

  afterEach(async () => {
    await session.close()
  })

  afterAll(async () => {
    for (const server of servers) {
      server.closeAllConnections()
      server.close()
    }
    await rm(root, { recursive: true, force: true })
    await sleep(SETTLE_MS)

    expect(countBrowserProcesses()).toBeLessThanOrEqual(browsersBefore)
  })

  const documentRequests = () => externalRequests.filter((url) => url !== '/iframe')

  it('loads an external iframe and shows link addresses without opening them', async () => {
    await sleep(SETTLE_MS)

    // Positive control of the leftover check made after the suite.
    expect(countBrowserProcesses()).toBeGreaterThan(browsersBefore)
    expect(externalRequests).toContain('/iframe')
    expect(await snapshot()).toContain(`${externalUrl}/link`)
    expect(documentRequests()).toEqual([])
  })

  it.each(['link', 'script', 'form', 'redirect', 'chain', 'postredirect'])(
    'blocks leaving the origin in the same tab through "%s"',
    async (label) => {
      await click(label)

      expect(await snapshot()).toContain('ERR_BLOCKED_BY_CLIENT')
      expect(documentRequests()).toEqual([])
    },
  )

  it.each(['blank', 'popup', 'redirectblank', 'chainblank', 'postblank'])(
    'blocks leaving the origin in a new tab through "%s"',
    async (label) => {
      await click(label)

      const tabs = await listTabs()
      expect(tabs).toMatch(/^- 1: /m)
      expect(tabs).not.toContain(externalUrl)
      expect(documentRequests()).toEqual([])
    },
  )

  it('blocks the redirect of a tab opened by the agent, isolated or not', async () => {
    await call('browser_tabs', { action: 'new', url: `${appUrl}/redirect` })
    await call('browser_tabs', {
      action: 'new',
      url: `${appUrl}/chain`,
      isolatedContext: 'isolated',
    })
    await sleep(SETTLE_MS)

    const tabs = await listTabs()
    expect(tabs).toMatch(/^- 2: /m)
    expect(tabs).not.toContain(externalUrl)
    expect(documentRequests()).toEqual([])
  })

  it.each(['link', 'redirect', 'chain', 'postredirect', 'script'])(
    'blocks leaving the origin from a second tab already loaded through "%s"',
    async (label) => {
      await call('browser_tabs', { action: 'new', url: appUrl })
      await call('browser_tabs', { action: 'select', index: 1 })
      expect(await listTabs()).toMatch(/^- 1: \(current\)/m)

      await click(label)

      expect(await snapshot()).toContain('ERR_BLOCKED_BY_CLIENT')
      expect(documentRequests()).toEqual([])
    },
  )

  it.each(['worker', 'workerblank'])(
    'blocks a service worker redirect out of the origin through "%s"',
    async (label) => {
      await call('browser_navigate', { url: `${appUrl}/worker` })
      await sleep(SETTLE_MS)
      expect(await snapshot()).toContain('controlled')

      await click(label)

      if (label === 'workerblank') {
        await call('browser_tabs', { action: 'select', index: 1 })
        expect(await listTabs()).toMatch(/^- 1: \(current\)/m)
      }
      expect(await snapshot()).toContain('ERR_BLOCKED_BY_CLIENT')
      expect(await listTabs()).not.toContain(externalUrl)
      expect(documentRequests()).toEqual([])
    },
  )

  it.each(['external', 'isolated', 'data', 'file'])(
    'refuses a %s address given to the tab tool',
    async (kind) => {
      const url = {
        external: `${externalUrl}/tab`,
        isolated: `${externalUrl}/isolated`,
        data: 'data:text/html,<h1>DATA</h1>',
        file: 'file:///etc/hostname',
      }[kind]

      const outcome = await call('browser_tabs', {
        action: 'new',
        url,
        ...(kind === 'isolated' ? { isolatedContext: 'isolated' } : {}),
      })

      expect(outcome.failed).toBe(true)
      expect(outcome.text).toContain('Navigation blocked')
      expect(documentRequests()).toEqual([])
    },
  )

  it('follows a redirect inside the origin in the same tab', async () => {
    await click('same')

    expect(await snapshot()).toContain('LANDED')
  })

  it.each(['sameblank', 'samepopup'])(
    'reaches the destination inside the origin through "%s"',
    async (label) => {
      await click(label)
      await call('browser_tabs', { action: 'select', index: 1 })

      expect(await snapshot()).toContain('LANDED')
    },
  )

  it('keeps working and blocking in the same tab after a blocked navigation', async () => {
    await click('link')
    expect(await snapshot()).toContain('ERR_BLOCKED_BY_CLIENT')

    await call('browser_navigate_back')
    expect(await snapshot()).toContain('APP')

    await click('redirect')
    expect(await snapshot()).toContain('ERR_BLOCKED_BY_CLIENT')
    expect(documentRequests()).toEqual([])
  })

  it('applies the storage state of an authenticated case', async () => {
    await session.close()
    const storageStatePath = join(root, 'storage-state.json')
    await writeFile(
      storageStatePath,
      JSON.stringify({
        cookies: [
          {
            name: 'sid',
            value: SESSION_COOKIE,
            domain: '127.0.0.1',
            path: '/',
            expires: -1,
            httpOnly: true,
            secure: false,
            sameSite: 'Lax',
          },
        ],
        origins: [],
      }),
    )
    session = await startSession(storageStatePath)

    await call('browser_navigate', { url: `${appUrl}/whoami` })

    expect(await snapshot()).toContain('KNOWN')
  })

  it('keeps a publishable trace, without the cookie, for a case with a new tab', async () => {
    await session.startTracing()
    await call('browser_navigate', { url: appUrl })
    await click('sameblank')
    const traceDirectory = await session.stopTracing()

    const result = await new TraceSanitizer().sanitize({
      traceDirectory,
      secretValues: [SESSION_COOKIE],
    })

    expect(result.status).toBe('sanitized')
    if (result.status !== 'sanitized') return
    for (const data of Object.values(unzipSync(new Uint8Array(result.zip)))) {
      expect(strFromU8(data)).not.toContain(SESSION_COOKIE)
    }
  })
})
