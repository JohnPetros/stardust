import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { buildStagingUploadPlan } from '../seed-staging-assets.mjs'

const script = fileURLToPath(new URL('../seed-staging-assets.mjs', import.meta.url))
const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.from([4, 0, 0, 0]), Buffer.from('WEBPVP8 ')])
const mp4 = (brand) => Buffer.concat([Buffer.from([0, 0, 0, 16]), Buffer.from(`ftyp${brand}`), Buffer.from([0, 0, 0, 0])])
const auroraVideo = mp4('isom')
const provisionalVideo = mp4('mp42')
const videoKeys = [
  'videos/planets/planet-aurora-presentation.mp4',
  'videos/planets/planet-provisional-presentation.mp4',
  'videos/galaxies/galaxy-provisional-closing.mp4',
]
const lottieKeys = ['lotties/galaxies/first-galaxy.json', 'lotties/galaxies/second-galaxy.json']
const lottie = (name) => Buffer.from(JSON.stringify({ nm: name, layers: [] }))
const stagingEnv = {
  S3_ACCOUNT_ID: 'abc123',
  S3_BUCKET_NAME: 'stardust-staging',
  S3_ACCESS_KEY_ID: 'fixture-key-id',
  S3_SECRET_ACCESS_KEY: 'fixture-secret',
  ASSETS_BUCKET_STAGING: 'stardust-staging',
  ASSETS_BUCKET_PRODUCTION: 'stardust-production',
  CDN_STAGING_URL: 'https://cdn-staging.example.test',
}

let directory
let sources
const fileNames = Array.from({ length: 10 }, (_, index) => `planet-fixture-${index}-image.webp`)

before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'seed-staging-assets-'))
  const images = join(directory, 'images')
  await mkdir(images)
  for (const name of fileNames) await writeFile(join(images, name), webp)
  await writeFile(join(images, 'planet-test.image.svg'), '<svg></svg>')
  const videos = await createVideosDirectory('videos', {
    'planets/planet-aurora-presentation.mp4': auroraVideo,
    'provisional.mp4': provisionalVideo,
  })
  const galaxiesDirectory = await createGalaxiesDirectory('galaxies', {
    'first-galaxy': lottie('first'),
    'second-galaxy': lottie('second'),
  })
  await writeFile(
    join(directory, 'catalog.json'),
    JSON.stringify({
      tables: {
        planets: [...fileNames.map((image) => ({ image })), { image: 'planet-test.image.svg' }],
        // The last galaxy reuses the first animation, which must be uploaded once.
        galaxies: [
          { slug: 'first-galaxy', animation: 'first-galaxy.json' },
          { slug: 'second-galaxy', animation: 'second-galaxy.json' },
          { slug: 'previous-trail', animation: 'first-galaxy.json' },
        ],
      },
    }),
  )
  sources = {
    catalogUrl: pathToFileURL(join(directory, 'catalog.json')),
    imagesDirectory: pathToFileURL(`${images}/`),
    videosDirectory: videos,
    galaxiesDirectory,
  }
})

async function createGalaxiesDirectory(name, files) {
  const galaxies = join(directory, name)
  for (const [slug, body] of Object.entries(files)) {
    await mkdir(join(galaxies, slug), { recursive: true })
    await writeFile(join(galaxies, slug, 'lottie.json'), body)
  }
  return pathToFileURL(`${galaxies}/`)
}

async function writeCatalog(name, galaxies) {
  const catalog = JSON.parse(await readFile(join(directory, 'catalog.json'), 'utf8'))
  const path = join(directory, name)
  await writeFile(path, JSON.stringify({ tables: { ...catalog.tables, galaxies } }))
  return pathToFileURL(path)
}

async function createVideosDirectory(name, files) {
  const videos = join(directory, name)
  await mkdir(join(videos, 'planets'), { recursive: true })
  for (const [file, body] of Object.entries(files)) await writeFile(join(videos, file), body)
  return pathToFileURL(`${videos}/`)
}

after(() => rm(directory, { recursive: true, force: true }))

test('the upload plan has exactly the ten planet WebP keys, the three video keys and one Lottie per distinct galaxy animation', async () => {
  const plan = await buildStagingUploadPlan(stagingEnv, sources)
  assert.deepEqual(plan.items.map((item) => item.key), [
    ...fileNames.map((name) => `images/planets/${name}`),
    ...videoKeys,
    ...lottieKeys,
  ])
  assert.ok(plan.items.slice(0, 10).every((item) => item.contentType === 'image/webp' && item.body.equals(webp)))
  const videos = plan.items.slice(10, 13)
  assert.ok(videos.every((item) => item.contentType === 'video/mp4'))
  // Aurora has its own file; both provisional names share the provisional clip.
  assert.deepEqual(videos.map((item) => item.body), [auroraVideo, provisionalVideo, provisionalVideo])
  const lotties = plan.items.slice(13)
  assert.ok(lotties.every((item) => item.contentType === 'application/json'))
  assert.deepEqual(lotties.map((item) => item.body), [lottie('first'), lottie('second')])
  assert.equal(plan.endpoint, 'https://abc123.r2.cloudflarestorage.com')
  assert.equal(plan.cdnBase, 'https://cdn-staging.example.test')
})

test('every guard refuses before a plan, and so before any R2 call, exists', async () => {
  const cases = {
    'missing credentials': { S3_ACCESS_KEY_ID: undefined },
    'missing secret': { S3_SECRET_ACCESS_KEY: '' },
    'bucket differs from the staging bucket': { S3_BUCKET_NAME: 'another-bucket' },
    'bucket is the production bucket': { S3_BUCKET_NAME: 'stardust-production', ASSETS_BUCKET_STAGING: 'stardust-production' },
    'production mode': { MODE: 'production' },
    'missing production bucket variable': { ASSETS_BUCKET_PRODUCTION: undefined },
    'insecure CDN URL': { CDN_STAGING_URL: 'http://cdn-staging.example.test' },
  }
  for (const [name, override] of Object.entries(cases)) {
    await assert.rejects(buildStagingUploadPlan({ ...stagingEnv, ...override }, sources), Error, name)
  }
  await assert.rejects(
    buildStagingUploadPlan(stagingEnv, { ...sources, catalogUrl: pathToFileURL(join(directory, 'missing.json')) }),
    /Asset catalog required/,
  )
  await assert.rejects(
    buildStagingUploadPlan(stagingEnv, { ...sources, imagesDirectory: pathToFileURL(join(directory, 'empty/')) }),
    /Missing catalog image/,
  )
})

test('a missing or non-MP4 video refuses before a plan exists', async () => {
  const cases = [
    ['without-aurora', { 'provisional.mp4': provisionalVideo }, /Missing seed video: planets\/planet-aurora-presentation\.mp4/],
    ['without-provisional', { 'planets/planet-aurora-presentation.mp4': auroraVideo }, /Missing seed video: provisional\.mp4/],
    [
      'invalid-aurora',
      { 'planets/planet-aurora-presentation.mp4': webp, 'provisional.mp4': provisionalVideo },
      /Invalid MP4 video: planets\/planet-aurora-presentation\.mp4/,
    ],
    [
      'invalid-provisional',
      { 'planets/planet-aurora-presentation.mp4': auroraVideo, 'provisional.mp4': Buffer.alloc(0) },
      /Invalid MP4 video: provisional\.mp4/,
    ],
  ]
  for (const [name, files, refusal] of cases) {
    const videosDirectory = await createVideosDirectory(name, files)
    await assert.rejects(buildStagingUploadPlan(stagingEnv, { ...sources, videosDirectory }), refusal, name)
  }
})

test('each Lottie is read from the folder named after its animation, not after the galaxy slug', async () => {
  // No folder named "alpha" or "beta" exists: only the animation folders do.
  const catalogUrl = await writeCatalog('catalog-slug-differs.json', [
    { slug: 'alpha', animation: 'second-galaxy.json' },
    { slug: 'beta', animation: 'first-galaxy.json' },
  ])
  const plan = await buildStagingUploadPlan(stagingEnv, { ...sources, catalogUrl })
  const lotties = plan.items.filter((item) => item.key.startsWith('lotties/galaxies/'))
  assert.deepEqual(lotties.map((item) => item.key), ['lotties/galaxies/second-galaxy.json', 'lotties/galaxies/first-galaxy.json'])
  assert.deepEqual(lotties.map((item) => item.body), [lottie('second'), lottie('first')])
})

test('a missing galaxy catalog, a bad animation name or a missing or invalid Lottie refuses before a plan exists', async () => {
  const first = { slug: 'first-galaxy', animation: 'first-galaxy.json' }
  const cases = [
    ['without-galaxies', undefined, sources.galaxiesDirectory, /Galaxy catalog required/],
    ['empty-galaxies', [], sources.galaxiesDirectory, /Galaxy catalog required/],
    ['bad-name', [{ slug: 'x', animation: '../escape.json' }], sources.galaxiesDirectory, /Invalid galaxy animation/],
    ['missing-animation', [{ slug: 'x' }], sources.galaxiesDirectory, /Invalid galaxy animation/],
    [
      'missing-file',
      [first, { slug: 'third-galaxy', animation: 'third-galaxy.json' }],
      sources.galaxiesDirectory,
      /Missing galaxy Lottie: third-galaxy\.json/,
    ],
    [
      'not-json',
      [first],
      await createGalaxiesDirectory('galaxies-not-json', { 'first-galaxy': Buffer.from('not json') }),
      /Invalid galaxy Lottie: first-galaxy\.json/,
    ],
    [
      'no-layers',
      [first],
      await createGalaxiesDirectory('galaxies-no-layers', { 'first-galaxy': Buffer.from('{"nm":"x"}') }),
      /Invalid galaxy Lottie: first-galaxy\.json/,
    ],
  ]
  for (const [name, galaxies, galaxiesDirectory, refusal] of cases) {
    const catalogUrl = await writeCatalog(`catalog-${name}.json`, galaxies)
    await assert.rejects(buildStagingUploadPlan(stagingEnv, { ...sources, catalogUrl, galaxiesDirectory }), refusal, name)
  }
})

test('the script exits non-zero without printing credentials when a guard refuses', () => {
  const result = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    timeout: 15000,
    env: { PATH: process.env.PATH, ...stagingEnv, S3_BUCKET_NAME: 'stardust-production' },
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Staging asset seed failed/)
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /fixture-secret|fixture-key-id/)
})

test('the script never lists, deletes or changes policies', async () => {
  const source = await readFile(script, 'utf8')
  assert.doesNotMatch(source, /DeleteObject|ListObjects|PutBucketPolicy|DeleteBucket|GetBucketPolicy/)
  assert.match(source, /PutObjectCommand/)
})
