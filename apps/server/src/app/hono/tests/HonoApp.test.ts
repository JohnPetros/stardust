import * as Sentry from '@sentry/node'
import { serve as serveInngest } from 'inngest/hono'
import { mock } from 'ts-jest-mocker'
import { ENV } from '@/constants'
import { DrizzleClient, type DrizzleDatabase } from '@/database/drizzle/DrizzleClient'

import { HonoApp } from '../HonoApp'

jest.mock('inngest/hono', () => ({
  serve: jest.fn((options: { client?: unknown }) => {
    return (context: { json: (body: unknown) => Response }) =>
      context.json({
        has_client: Boolean(options.client),
      })
  }),
}))

jest.mock('@sentry/node', () => ({
  init: jest.fn(() => ({})),
  captureException: jest.fn(),
}))

describe('Hono App', () => {
  beforeEach(() => {
    jest.spyOn(DrizzleClient, 'getInstance').mockReturnValue(mock<DrizzleDatabase>())
  })
  afterEach(() => {
    jest.restoreAllMocks()
  })
  it('should pass the Inngest client to the serve handler', async () => {
    const app = new HonoApp()

    app.registerMiddlewares()
    app.registerInngestRoute()

    const response = await app.hono.request('/inngest', {
      method: 'GET',
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      has_client: true,
    })
    expect(serveInngest).toHaveBeenCalledWith(
      expect.objectContaining({
        client: expect.anything(),
      }),
    )
  })

  describe('telemetry in production', () => {
    const originalEnvironment = { mode: ENV.mode, sentryDsn: ENV.sentryDsn }

    beforeEach(() => {
      Object.assign(ENV, { mode: 'production', sentryDsn: 'https://key@sentry.test/1' })
    })

    afterEach(() => {
      Object.assign(ENV, originalEnvironment)
    })

    const sendEvent = (request?: Sentry.ErrorEvent['request']) => {
      new HonoApp()
      const [options] = jest.mocked(Sentry.init).mock.calls.at(-1) ?? []
      const event = { type: undefined, request }

      return options?.beforeSend?.(event, {}) as Sentry.ErrorEvent
    }

    it('should remove the headers that carry secrets', () => {
      const event = sendEvent({
        headers: { authorization: 'a', cookie: 'b', accept: 'application/json' },
        data: { name: 'Lógica' },
      })

      expect(event.request).toEqual({
        headers: { accept: 'application/json' },
        data: { name: 'Lógica' },
      })
    })

    it('should remove a body that carries a password', () => {
      const event = sendEvent({ data: { password: 'a-marked-password' } })

      expect(event.request).toEqual({})
    })

    it('should keep an event without a request', () => {
      expect(sendEvent()).toEqual({ type: undefined, request: undefined })
    })
  })
})
