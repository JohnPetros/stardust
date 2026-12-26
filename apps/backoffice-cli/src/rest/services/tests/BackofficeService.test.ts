import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

import { MethodNotImplementedError } from '@stardust/core/global/errors'
import { Id, Name } from '@stardust/core/global/structures'

import { AxiosRestClient } from '@/rest/axios'
import { BackofficeService } from '../BackofficeService'

type Request = { method?: string; url?: string; session?: string; body: string }

/** The service over the real client, against a local server that records each request. */
describe('Backoffice Service', () => {
  const requests: Request[] = []
  let reply: (response: ServerResponse) => void
  let url: string

  const json = (status: number, body?: unknown) => (response: ServerResponse) => {
    response.writeHead(status)
    response.end(typeof body === 'string' ? body : JSON.stringify(body))
  }
  const server = createServer((request: IncomingMessage, response) => {
    let body = ''
    request.on('data', (chunk) => {
      body += chunk
    })
    request.on('end', () => {
      const session = request.headers['x-backoffice-session'] as string | undefined
      requests.push({ method: request.method, url: request.url, session, body })
      reply(response)
    })
  })

  const createService = (timeoutInMilliseconds = 2_000) => {
    const client = AxiosRestClient({ timeoutInMilliseconds })
    client.setBaseUrl(url)
    client.setHeader('X-Backoffice-Session', 'code-1')

    return { client, service: BackofficeService(client) }
  }

  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterAll(() => {
    server.closeAllConnections()
    server.close()
  })

  beforeEach(() => {
    requests.length = 0
    reply = json(200, { ok: true })
  })

  it('should send each operation to its route', async () => {
    const { service } = createService()
    const id = Id.create('00000000-0000-4000-8000-000000000001')
    const credentials = {
      email: { value: 'admin@stardust.dev' },
      password: { value: 'secret' },
    } as never

    await service.openSession(
      { value: 'admin@stardust.dev' } as never,
      { value: 'secret' } as never,
    )
    await service.closeSession()
    await service.fetchGalaxyTree()
    await service.previewStarRename(id, Name.create('Tipos'))
    await service.previewStarRestore(id, id)
    await service.applyPlan(id, { type: 'star-rename' } as never, credentials)
    await service.applyPlan(id, { type: 'star-rename' } as never)
    const response = await service.fetchPlan(id)

    expect(requests.map(({ method, url }) => `${method} ${url}`)).toEqual([
      'POST /backoffice/sessions',
      'DELETE /backoffice/sessions/current',
      'GET /backoffice/galaxies',
      'POST /backoffice/star-renames/preview',
      'POST /backoffice/star-renames/preview',
      `POST /backoffice/plans/${id.value}/apply`,
      `POST /backoffice/plans/${id.value}/apply`,
      `GET /backoffice/plans/${id.value}`,
    ])
    expect(requests.every(({ session }) => session === 'code-1')).toBe(true)
    expect(JSON.parse(requests[5]?.body ?? '').credentials).toEqual({
      email: 'admin@stardust.dev',
      password: 'secret',
    })
    expect(response.body).toEqual({ ok: true })
  })

  it('should send the query only once, and the other methods as asked', async () => {
    const { client } = createService()
    client.setAuthorization('token')
    client.setQueryParam('id', ['1', '2'])

    await client.put('/a', { value: 1 })
    client.setQueryParam('page', '2')
    client.clearQueryParams()
    await client.patch('/b')

    expect(requests.map(({ url }) => url)).toEqual(['/a?id=1&id=2', '/b'])
    await expect(client.getFile('/c')).rejects.toBeInstanceOf(MethodNotImplementedError)
    await expect(client.postFormData('/c', {} as never)).rejects.toBeInstanceOf(
      MethodNotImplementedError,
    )
  })

  it.each([
    ['a message', { message: 'não pode' }, 'não pode'],
    ['several issues', { message: [{ message: 'a' }, { message: 'b' }] }, 'a; b'],
    [
      'field errors',
      { fieldErrors: [{ name: 'name', messages: ['curto', 'vazio'] }] },
      'name: curto, vazio',
    ],
    ['no message', {}, 'com o status HTTP 400'],
    ['no JSON', '<html></html>', 'com o status HTTP 400'],
  ])('should keep a refusal that has %s', async (_, body, expected) => {
    reply = json(400, body)

    const response = await createService().service.fetchGalaxyTree()

    expect(response.isFailure).toBe(true)
    expect(response.errorMessage).toContain(expected)
  })

  it('should accept an answer without a body', async () => {
    reply = json(204, '')

    const response = await createService().service.closeSession()

    expect(response.isFailure).toBe(false)
  })

  it.each<[string, (response: ServerResponse) => void]>([
    ['drops the connection', (response) => response.destroy()],
    ['sends what is not JSON', json(200, '<html></html>')],
    ['redirects', (response) => response.writeHead(302, { Location: '/other' }).end()],
    ['does not answer', () => undefined],
    [
      'never ends the answer',
      (response) => {
        response.writeHead(200)
        const timer = setInterval(() => response.write(' '), 20)
        response.on('close', () => clearInterval(timer))
      },
    ],
  ])('should report a Server that %s as unreachable', async (_, answer) => {
    reply = answer

    await expect(createService(100).service.fetchGalaxyTree()).rejects.toMatchObject({
      code: 'UNREACHABLE',
      message: `O Server não respondeu (${url}).`,
    })
    expect(requests).toHaveLength(1)
  })

  it('should not send the session code through a proxy', async () => {
    const previous = { ...process.env }
    delete process.env.NO_PROXY
    delete process.env.no_proxy
    process.env.HTTP_PROXY = process.env.http_proxy = 'http://127.0.0.1:9'

    const response = await createService().service.fetchGalaxyTree()

    process.env = previous
    expect(response.isFailure).toBe(false)
  })
})
