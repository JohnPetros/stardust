/** @jest-environment node */
import { GET } from '../route'

jest.mock('@/constants', () => ({
  CLIENT_ENV: { stardustServerUrl: 'http://upstream.test' },
}))
const fetchMock = jest.fn()

describe('GET /api/health', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    global.fetch = fetchMock
  })

  it('reports UP when the Server health check succeeds', async () => {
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
    fetchMock.mockResolvedValueOnce(Response.json({ status: 'DOWN' }, { status: 503 }))

    const response = await GET()

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: 'DOWN', server: 'DOWN' })
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('reports DOWN when the Server cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network'))

    const response = await GET()

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ status: 'DOWN', server: 'DOWN' })
  })
})
