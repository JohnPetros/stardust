const PRODUCTION_ENV = {
  MODE: 'production',
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'publishable-key',
  DATABASE_URL: 'postgresql://user:password@db.example.com:5432/postgres',
  ONBOARDING_RECEIPT_SECRET: 'a'.repeat(32),
  REDIS_URL: 'redis://cache.example.com:6379',
  DISCORD_WEBHOOK_URL: 'https://discord.com/api/webhooks/1/token',
  S3_ACCOUNT_ID: 'account',
  S3_ACCESS_KEY_ID: 'access-key',
  S3_SECRET_ACCESS_KEY: 'secret-key',
  S3_BUCKET_NAME: 'bucket',
  STARDUST_WEB_URL: 'https://web.example.com',
  GOD_ACCOUNT_IDS: '00000000-0000-4000-8000-000000000002',
  TRUSTED_PROXY_CIDRS: '10.0.0.0/8',
}

const INTEGRATION_VARIABLES = [
  'DROPBOX_REFRESH_TOKEN',
  'DROPBOX_APP_KEY',
  'DROPBOX_APP_SECRET',
  'SENTRY_DSN',
  'POSTHOG_PROJECT_TOKEN',
  'POSTHOG_HOST',
  'POSTHOG_PERSONAL_API_KEY',
  'POSTHOG_PROJECT_ID',
]

describe('ENV', () => {
  const originalEnv = process.env

  function loadEnv(variables: Record<string, string>) {
    process.env = { ...variables }
    let loaded: typeof import('../env') | undefined
    jest.isolateModules(() => {
      loaded = require('../env')
    })
    return loaded?.ENV
  }

  afterEach(() => {
    process.env = originalEnv
  })

  it('should require the production integrations in production mode', () => {
    expect(() => loadEnv(PRODUCTION_ENV)).toThrow('SENTRY_DSN is required')
  })

  it.each(INTEGRATION_VARIABLES)(
    'should name %s when it is the missing integration',
    (name) => {
      const variables = Object.fromEntries(
        INTEGRATION_VARIABLES.filter((key) => key !== name).map((key) => [
          key,
          key === 'POSTHOG_HOST'
            ? 'https://us.i.posthog.com'
            : key === 'SENTRY_DSN'
              ? 'https://key@sentry.io/1'
              : '1',
        ]),
      )

      expect(() => loadEnv({ ...PRODUCTION_ENV, ...variables })).toThrow(
        `${name} is required in production mode`,
      )
    },
  )

  it('should accept production mode without the integrations when they are optional', () => {
    const env = loadEnv({ ...PRODUCTION_ENV, PRODUCTION_INTEGRATIONS_OPTIONAL: 'true' })

    expect(env?.mode).toBe('production')
    expect(env?.sentryDsn).toBeUndefined()
    expect(env?.posthogProjectToken).toBeUndefined()
    expect(env?.dropboxRefreshToken).toBeUndefined()
  })

  it('should still require the trusted proxies when the integrations are optional', () => {
    const { TRUSTED_PROXY_CIDRS: _, ...variables } = PRODUCTION_ENV

    expect(() =>
      loadEnv({ ...variables, PRODUCTION_INTEGRATIONS_OPTIONAL: 'true' }),
    ).toThrow('TRUSTED_PROXY_CIDRS is required in production mode')
  })

  it('should keep the integrations required for any value other than true', () => {
    expect(() =>
      loadEnv({ ...PRODUCTION_ENV, PRODUCTION_INTEGRATIONS_OPTIONAL: 'false' }),
    ).toThrow('SENTRY_DSN is required')
  })
})
