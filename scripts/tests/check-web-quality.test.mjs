import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import test from 'node:test'

import {
  buildEnvironment,
  evaluate,
  extractMetrics,
  isPortInUse,
  looksLikeDevelopmentServer,
  median,
  medianMetrics,
  parseArguments,
  runProcess,
  findStandaloneDirectory,
  startProcess,
  stopProcess,
  validateConfig,
  waitForServer,
} from '../check-web-quality.mjs'

test('median handles odd and even sample sizes', () => {
  assert.equal(median([9, 1, 5]), 5)
  assert.equal(median([4, 1, 3, 2]), 2.5)
  assert.throws(() => median([]))
})

test('extractMetrics converts category scores to points and keeps raw metric values', () => {
  const metrics = extractMetrics({
    categories: { performance: { score: 0.514 }, seo: { score: null } },
    audits: {
      'largest-contentful-paint': { numericValue: 5400 },
      'total-blocking-time': { numericValue: 60 },
      'cumulative-layout-shift': { numericValue: 0.001 },
    },
  })

  assert.deepEqual(metrics, {
    performance: 51,
    lcp: 5400,
    tbt: 60,
    cls: 0.001,
  })
})

test('medianMetrics takes the median of each metric across runs', () => {
  assert.deepEqual(
    medianMetrics([
      { performance: 40, lcp: 9000 },
      { performance: 70, lcp: 5000 },
      { performance: 52, lcp: 7000 },
    ]),
    { performance: 52, lcp: 7000 },
  )
})

test('evaluate treats categories as minimums and timings as maximums', () => {
  const failures = evaluate(
    { performance: 49, accessibility: 95, lcp: 2600, cls: 0.05 },
    {
      performance: { min: 50 },
      accessibility: { min: 90 },
      lcp: { max: 2500 },
      cls: { max: 0.1 },
    },
  )

  assert.deepEqual(
    failures.map((failure) => [failure.metric, failure.reason]),
    [
      ['performance', 'below-minimum'],
      ['lcp', 'above-maximum'],
    ],
  )
})

test('evaluate fails a threshold whose metric was not measured', () => {
  const failures = evaluate({}, { tbt: { max: 200 } })

  assert.equal(failures[0].reason, 'missing')
})

test('validateConfig rejects unknown metrics, presets and rules without bounds', () => {
  const errors = validateConfig({
    routes: [
      {
        name: 'home',
        path: '/',
        presets: { tablet: {}, mobile: { speed: { min: 1 }, lcp: {} } },
      },
    ],
  })

  assert.equal(errors.length, 3)
  assert.match(errors.join('\n'), /unknown preset "tablet"/)
  assert.match(errors.join('\n'), /unknown metric "speed"/)
  assert.match(errors.join('\n'), /"min" or "max" is required/)
})

test('validateConfig accepts the shipped shape', () => {
  assert.deepEqual(
    validateConfig({
      routes: [{ name: 'a', path: '/a', presets: { desktop: { lcp: { max: 1 } } } }],
    }),
    [],
  )
})

test('parseArguments reads options and rejects invalid input', () => {
  const options = parseArguments([
    '--base',
    'http://localhost:3100/',
    '--route',
    'galaxies',
    '--runs',
    '1',
  ])

  assert.equal(options.base, 'http://localhost:3100')
  assert.deepEqual(options.routes, ['galaxies'])
  assert.equal(options.runs, 1)
  assert.throws(() => parseArguments(['--runs', '0']), /positive integer/)
  assert.throws(() => parseArguments(['--nope']), /Unknown option/)
  assert.throws(() => parseArguments(['--base']), /requires a value/)
})

// Script tags as served by Next 16.3 with Turbopack, and by a webpack dev server.
test('looksLikeDevelopmentServer accepts the HTML of a dev server', () => {
  const turbopackDev =
    '<script src="/_next/static/chunks/turbopack-apps_web_0ehwoi8._.js"></script>' +
    '<script src="/_next/static/chunks/%5Bturbopack%5D_browser_dev_hmr-client_hmr-client_ts_0tczh4j._.js"></script>'

  assert.equal(looksLikeDevelopmentServer(turbopackDev), true)
  assert.equal(
    looksLikeDevelopmentServer(
      '<script src="/_next/static/development/_buildManifest.js"></script>',
    ),
    true,
  )
  assert.equal(looksLikeDevelopmentServer('new EventSource("/_next/webpack-hmr")'), true)
})

test('looksLikeDevelopmentServer rejects a Turbopack production build', () => {
  const production =
    '<script src="/_next/static/chunks/turbopack-2fqn0bi85dg_9.js" async=""></script>' +
    '<script src="/_next/static/chunks/0vp_react-server-dom-turbopack_1-wr.js"></script>'

  assert.equal(looksLikeDevelopmentServer(production), false)
})

test('parseArguments leaves the base empty so that the script serves its own build', () => {
  assert.equal(parseArguments([]).base, null)
})

test('buildEnvironment fills only what is missing or empty', () => {
  const env = buildEnvironment({
    NEXT_PUBLIC_STARDUST_SERVER_URL: 'http://localhost:4000',
    NEXT_PUBLIC_DISCORD_CHANNEL_URL: '',
    NODE_ENV: 'development',
    NEXT_DIST_DIR: '.next-testing',
  })

  assert.equal(env.NEXT_PUBLIC_STARDUST_SERVER_URL, 'http://localhost:4000')
  assert.equal(env.NEXT_PUBLIC_DISCORD_CHANNEL_URL, 'https://discord.com')
  assert.equal(env.MODE, 'development')
  assert.equal(env.NODE_ENV, 'production')
  assert.equal(env.NEXT_DIST_DIR, '.next')
})

test('findStandaloneDirectory follows the app path recorded by the build', (context) => {
  const app = mkdtempSync(path.join(tmpdir(), 'web-quality-test-'))
  context.after(() => rmSync(app, { recursive: true, force: true }))
  mkdirSync(path.join(app, '.next'))
  writeFileSync(
    path.join(app, '.next', 'required-server-files.json'),
    JSON.stringify({ relativeAppDir: 'nested/apps/web' }),
  )

  assert.equal(
    findStandaloneDirectory(app),
    path.join(app, '.next', 'standalone', 'nested/apps/web'),
  )
})

test('isPortInUse tells a taken port from a free one', async () => {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, 'localhost', resolve))
  const { port } = server.address()

  assert.equal(await isPortInUse(port), true)
  await new Promise((resolve) => server.close(resolve))
  assert.equal(await isPortInUse(port), false)
})

test('runProcess rejects a failing command and one that exceeds its timeout', async () => {
  await runProcess(process.execPath, ['-e', ''])
  await assert.rejects(
    runProcess(process.execPath, ['-e', 'process.exit(3)']),
    /exit code 3/,
  )
  await assert.rejects(
    runProcess(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { timeout: 200 }),
    /SIGKILL/,
  )
})

test('stopProcess also stops what the started process spawned', async () => {
  const parent = startProcess(
    process.execPath,
    [
      '-e',
      `const child = require('node:child_process').spawn(process.execPath,
        ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
      console.log(child.pid)
      setInterval(() => {}, 1000)`,
    ],
    { stdio: ['ignore', 'pipe', 'inherit'] },
  )
  const childPid = Number(
    await new Promise((resolve) => parent.stdout.once('data', resolve)),
  )

  await stopProcess(parent)

  assert.equal(parent.signalCode, 'SIGTERM')
  // The orphan is reaped by the system shortly after it dies.
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      process.kill(childPid, 0)
    } catch (error) {
      assert.equal(error.code, 'ESRCH')
      return
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.fail(`process ${childPid} is still running`)
})

test('waitForServer gives up as soon as the server process stops', async () => {
  const server = startProcess(process.execPath, ['-e', ''], { stdio: 'ignore' })
  await new Promise((resolve) => server.once('exit', resolve))

  await assert.rejects(
    waitForServer('http://localhost:1', server),
    /stopped before answering/,
  )
})
