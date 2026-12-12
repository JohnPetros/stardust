import { render, waitFor } from '@testing-library/react'

import { ClientProviders } from '..'

const mockClientEnv: Record<string, string | undefined> = {}
const mockPostHogInit = jest.fn()

jest.mock('@/constants', () => {
  const constants = jest.requireActual('@/constants')
  return {
    ...constants,
    get CLIENT_ENV() {
      return { ...constants.CLIENT_ENV, ...mockClientEnv }
    },
  }
})

jest.mock('posthog-js', () => ({
  __esModule: true,
  default: { init: (...args: unknown[]) => mockPostHogInit(...args) },
}))

jest.mock('../ClientProvidersView', () => ({
  ClientProvidersView: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

describe('ClientProviders analytics', () => {
  const Widget = () =>
    render(
      <ClientProviders accountDto={null} accessToken={null}>
        content
      </ClientProviders>,
    )

  beforeEach(() => {
    mockPostHogInit.mockReset()
    Object.assign(mockClientEnv, {
      posthogProjectToken: 'phc_test',
      posthogHost: 'https://posthog.example.com',
    })
  })

  it.each(['production', 'staging'])('should initialize PostHog in %s', async (mode) => {
    mockClientEnv.mode = mode

    Widget()

    await waitFor(() =>
      expect(mockPostHogInit).toHaveBeenCalledWith(
        'phc_test',
        expect.objectContaining({ api_host: 'https://posthog.example.com' }),
      ),
    )
  })

  it.each(['development', 'testing'])(
    'should not initialize PostHog in %s',
    async (mode) => {
      mockClientEnv.mode = mode

      Widget()

      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(mockPostHogInit).not.toHaveBeenCalled()
    },
  )
})
