import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const root = fileURLToPath(new URL('../../', import.meta.url))
const seed = 'apps/server/src/database/seed.ts'

function runSeed(argumentsList, overrides = {}) {
  const password = randomBytes(16).toString('hex')
  return spawnSync(process.execPath, ['--import', 'tsx', seed, ...argumentsList], {
    cwd: root,
    encoding: 'utf8',
    timeout: 15000,
    env: {
      PATH: process.env.PATH,
      DATABASE_URL: 'postgresql://postgres@127.0.0.1:1/postgres',
      WEB_APP_E2E_EMAIL: 'explorer@example.test',
      WEB_APP_E2E_PASSWORD: password,
      STUDIO_APP_E2E_EMAIL: 'studio@example.test',
      STUDIO_APP_E2E_PASSWORD: password,
      GOD_ACCOUNT_IDS: '00000000-0000-4000-8000-000000000002',
      ...overrides,
    },
  })
}

test('seed preflight validates the snapshot without connecting to a database', () => {
  const result = runSeed(['--check'])
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /19 planets, 82 stars, 27 challenges/)
  assert.match(result.stdout, /No database changes/)
  // The local Explorer stays fresh: only the staging seed gives it progress.
  assert.doesNotMatch(result.stdout, /Staging Explorer progress/)
})

test('seed refuses remote databases and connection parameter overrides before connecting', () => {
  for (const DATABASE_URL of [
    'postgresql://postgres@staging.example.test:5432/postgres',
    'postgresql://postgres@127.0.0.1:54322/postgres?host=staging.example.test',
    'postgresql://postgres@127.0.0.1:54322/another_database',
  ]) {
    const result = runSeed([], { DATABASE_URL })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /remote reset is forbidden/)
  }
})

test('seed refuses production mode even with a loopback database', () => {
  const result = runSeed([], { MODE: 'production' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /remote reset is forbidden/)
})

test('seed uses fixed accounts without E2E credentials', () => {
  const result = runSeed(['--check'], {
    STUDIO_APP_E2E_PASSWORD: '', WEB_APP_E2E_PASSWORD: '',
    STUDIO_APP_E2E_EMAIL: '', WEB_APP_E2E_EMAIL: '',
  })
  assert.equal(result.status, 0, result.stderr)
})

test('seed requires the fixed Studio UUID in the admin allowlist', () => {
  const result = runSeed(['--check'], { GOD_ACCOUNT_IDS: '00000000-0000-4000-8000-000000000003' })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /fixed local Studio seed UUID/)
})

test('seed help works without credentials and unknown arguments fail without connecting', () => {
  const help = runSeed(['--help'], { DATABASE_URL: '', WEB_APP_E2E_PASSWORD: '' })
  assert.equal(help.status, 0, help.stderr)
  assert.match(help.stdout, /replaces local application data and Auth users/)
  const invalid = runSeed(['--remote'])
  assert.equal(invalid.status, 1)
  assert.match(invalid.stderr, /Unknown seed argument/)
})

const STAGING_URL =
  'postgresql://postgres.rxffdkvohnabhaicsakw:secret@aws-0-us-east-1.pooler.supabase.com:5432/postgres'
const stagingEnvironment = {
  DATABASE_URL: STAGING_URL,
  GOD_ACCOUNT_IDS: '',
  USER_EXPLORER_PASSWORD: 'explorer-staging-password',
  SEED_ADMIN_USER_PASSWORD: 'admin-staging-password',
}

test('staging seed preflight accepts only the staging project with account passwords', () => {
  const accepted = runSeed(['--environment', 'staging', '--check'], stagingEnvironment)
  assert.equal(accepted.status, 0, accepted.stderr)
  assert.match(accepted.stdout, /No database changes/)
  // Test galaxy (2 stars) + first planet of the trail (4 stars) + 1 star of the second planet.
  assert.match(accepted.stdout, /Staging Explorer progress: 7 completed stars, 3 opened planets\./)

  const refusals = [
    { USER_EXPLORER_PASSWORD: '', SEED_ADMIN_USER_PASSWORD: '' },
    {
      DATABASE_URL:
        'postgresql://postgres.oofacaphsxarurlefvbz:secret@aws-0-us-east-2.pooler.supabase.com:5432/postgres',
    },
    {
      DATABASE_URL:
        'postgresql://postgres.aukqejqsiqsqowafpppb:secret@aws-0-sa-east-1.pooler.supabase.com:5432/postgres',
    },
    {
      DATABASE_URL:
        'postgresql://postgres.rveubqzvfbqbcpmuevnm:secret@aws-0-sa-east-1.pooler.supabase.com:5432/postgres',
    },
    { DATABASE_URL: 'postgresql://postgres:secret@db.otherprojectref.supabase.co:5432/postgres' },
    { DATABASE_URL: 'postgresql://postgres@127.0.0.1:54322/postgres' },
    { MODE: 'production' },
  ]
  for (const override of refusals) {
    const result = runSeed(['--environment', 'staging', '--check'], {
      ...stagingEnvironment,
      ...override,
    })
    assert.equal(result.status, 1, JSON.stringify(Object.keys(override)))
    assert.doesNotMatch(result.stderr + result.stdout, /explorer-staging-password|secret@/)
  }
})

test('local environment keeps the loopback guard and rejects an unknown environment', () => {
  const remote = runSeed(['--environment', 'local', '--check'], { DATABASE_URL: STAGING_URL })
  assert.equal(remote.status, 1)
  assert.match(remote.stderr, /remote reset is forbidden/)
  const unknown = runSeed(['--environment', 'production', '--check'])
  assert.equal(unknown.status, 1)
  assert.match(unknown.stderr, /Unknown seed environment/)
})
