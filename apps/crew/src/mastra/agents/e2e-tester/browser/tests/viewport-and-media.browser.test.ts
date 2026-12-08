// Real browser: `pnpm --filter @stardust/crew run test:browser`. Local server only.
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  type BrowserTool,
  BrowserSession,
} from '@/mastra/agents/e2e-tester/browser/browser-session'

const PAGE = `<p id="state"></p>
<script>
const query = matchMedia('(prefers-reduced-motion: reduce)')
const render = () => {
  state.textContent =
    'size=' + innerWidth + 'x' + innerHeight +
    ' motion=' + (query.matches ? 'reduce' : 'no-preference')
}
addEventListener('resize', render)
query.addEventListener('change', render)
render()
</script>`

describe('viewport and media emulation with a real browser', () => {
  let server: Server
  let appUrl: string
  let root: string
  let session: BrowserSession
  const controller = new AbortController()

  async function call(name: string, input: Record<string, unknown> = {}) {
    const tool = session.tools()[name] as unknown as BrowserTool
    const result = (await tool.execute?.(input, {})) as {
      isError?: boolean
      content?: Array<{ text?: string }>
    }

    return {
      failed: Boolean(result.isError),
      text: (result.content ?? []).map((part) => part.text ?? '').join('\n'),
    }
  }

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'viewport-browser-'))
    server = createServer((_request, response) => {
      response.setHeader('content-type', 'text/html')
      response.end(PAGE)
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    appUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    session = await BrowserSession.start(
      {
        caseDirectory: await mkdtemp(join(root, 'case-')),
        signal: controller.signal,
      },
      { allowedOrigin: appUrl },
    )
  })

  afterAll(async () => {
    await session?.close()
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await rm(root, { recursive: true, force: true })
  })

  it('exposes both tools and applies them to the page opened afterwards', async () => {
    expect(Object.keys(session.tools())).toEqual(
      expect.arrayContaining(['browser_resize', 'browser_emulate_media']),
    )

    const resized = await call('browser_resize', { width: 390, height: 844 })
    const emulated = await call('browser_emulate_media', { reducedMotion: 'reduce' })
    await call('browser_navigate', { url: appUrl })

    expect(resized.failed).toBe(false)
    expect(emulated.failed).toBe(false)
    expect((await call('browser_snapshot')).text).toContain('size=390x844 motion=reduce')
  })
})
