/** @jest-environment node */
jest.mock('@/constants', () => ({
  CLIENT_ENV: { stardustServerUrl: 'http://upstream.test' },
}))
const fetchMock = jest.fn()

async function loadGet() {
  jest.resetModules()
  const { GET } = await import('../route')
  return GET
}

describe('GET /api/health', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers({ now: new Date('2026-12-11T12:00:00Z'), doNotFake: ['nextTick'] })
    global.fetch = fetchMock
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('reports UP when the Server health check succeeds', async () => {
    const GET = await loadGet()
    fetchMock.mockResolvedValueOnce(Response.json({ status: 'UP' }))

    const response = await GET()

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'UP', server: 'UP' })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(fetchMock).toHaveBeenCalledWith(
      'http://upstream.test/health',
      expect.objectContaining({ cache: 'no-store', redirect: 'manual' }),
    )
  })

  it('reports DOWN when the Server health check fails', async () => {
    const GET = await loadGet()
    fetchMock.mockResolvedValueOnce(Response.json({ status: 'DOWN' }, { status: 503 }))

    const response = await GET()

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: 'DOWN', server: 'DOWN' })
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('reports DOWN when the Server cannot be reached', async () => {
    const GET = await loadGet()
    fetchMock.mockRejectedValueOnce(new Error('network'))

    const response = await GET()

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: 'DOWN', server: 'DOWN' })
  })

  it('reuses the Server health result for 5 seconds', async () => {
    const GET = await loadGet()
    fetchMock
      .mockResolvedValueOnce(Response.json({ status: 'UP' }))
      .mockResolvedValueOnce(Response.json({ status: 'DOWN' }, { status: 503 }))

    await GET()
    jest.advanceTimersByTime(4_999)
    const cachedResponse = await GET()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(cachedResponse.status).toBe(200)

    jest.advanceTimersByTime(1)
    const refreshedResponse = await GET()

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(refreshedResponse.status).toBe(503)
  })

  it('shares one Server health check between concurrent requests', async () => {
    const GET = await loadGet()
    fetchMock.mockResolvedValueOnce(Response.json({ status: 'UP' }))

    const responses = await Promise.all([GET(), GET(), GET()])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200])
  })
})
