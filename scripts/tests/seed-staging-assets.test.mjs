import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { STAGING_ASSETS_BUCKET, buildStagingUploadPlan } from '../seed-staging-assets.mjs'

const script = fileURLToPath(new URL('../seed-staging-assets.mjs', import.meta.url))
const webp = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([4, 0, 0, 0]),
  Buffer.from('WEBPVP8 '),
])
const mp4 = (brand) =>
  Buffer.concat([
    Buffer.from([0, 0, 0, 16]),
    Buffer.from(`ftyp${brand}`),
    Buffer.from([0, 0, 0, 0]),
  ])
const auroraVideo = mp4('isom')
const provisionalVideo = mp4('mp42')
const videoKeys = [
  'videos/planets/planet-aurora-presentation.mp4',
  'videos/planets/planet-provisional-presentation.mp4',
  'videos/galaxies/galaxy-provisional-closing.mp4',
]
const lottieKeys = [
  'lotties/galaxies/first-galaxy.json',
  'lotties/galaxies/second-galaxy.json',
]
const storyLottieKeys = [
  'lotties/story/first-scene.json',
  'lotties/story/second-scene.json',
  'lotties/story/question-scene.json',
]
const storyBlock = (fileName) => ({
  type: 'lottie',
  content: 'Cena',
  lottie: { fileName, highlightedBlocksCount: 1 },
})
const sceneQuestion = (file) => ({
  type: 'block-execution',
  scene: { kind: 'lottie', file },
})
const lottie = (name) => Buffer.from(JSON.stringify({ nm: name, layers: [] }))
const stagingEnv = {
  S3_ACCOUNT_ID: 'abc123',
  S3_ACCESS_KEY_ID: 'fixture-key-id',
  S3_SECRET_ACCESS_KEY: 'fixture-secret',
  CDN_URL: 'https://cdn-staging.example.test',
}

let directory
let sources
const fileNames = Array.from(
  { length: 10 },
  (_, index) => `planet-fixture-${index}-image.webp`,
)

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
  const galaxiesDirectory = await createLottiesDirectory('galaxies', {
    'first-galaxy': lottie('first'),
    'second-galaxy': lottie('second'),
  })
  const storiesDirectory = await createLottiesDirectory('stories', {
    'first-scene': lottie('first scene'),
    'second-scene': lottie('second scene'),
    'question-scene': lottie('question scene'),
  })
  await writeFile(
    join(directory, 'catalog.json'),
    JSON.stringify({
      tables: {
        planets: [
          ...fileNames.map((image) => ({ image })),
          { image: 'planet-test.image.svg' },
        ],
        // The last galaxy reuses the first animation, which must be uploaded once.
        galaxies: [
          { slug: 'first-galaxy', animation: 'first-galaxy.json' },
          { slug: 'second-galaxy', animation: 'second-galaxy.json' },
          { slug: 'previous-trail', animation: 'first-galaxy.json' },
        ],
        // Two stars share the first scene, and a question reuses it: it must be uploaded once.
        stars: [
          {
            texts: [{ type: 'default', content: 'Fala' }, storyBlock('first-scene.json')],
          },
          { texts: null },
          {
            texts: [storyBlock('second-scene.json'), storyBlock('first-scene.json')],
            questions: [
              sceneQuestion('question-scene.json'),
              sceneQuestion('first-scene.json'),
              // An image scene and a question without a scene add no Lottie.
              { type: 'block-assembly', scene: { kind: 'image', file: 'panel.jpg' } },
              { type: 'selection' },
            ],
          },
        ],
      },
    }),
  )
  sources = {
    catalogUrl: pathToFileURL(join(directory, 'catalog.json')),
    imagesDirectory: pathToFileURL(`${images}/`),
    videosDirectory: videos,
    galaxiesDirectory,
    storiesDirectory,
  }
})

async function createLottiesDirectory(name, files) {
  const lotties = join(directory, name)
  for (const [slug, body] of Object.entries(files)) {
    await mkdir(join(lotties, slug), { recursive: true })
    await writeFile(join(lotties, slug, 'lottie.json'), body)
  }
  return pathToFileURL(`${lotties}/`)
}

async function writeCatalog(name, galaxies, overrides = {}) {
  const catalog = JSON.parse(await readFile(join(directory, 'catalog.json'), 'utf8'))
  const path = join(directory, name)
  await writeFile(
    path,
    JSON.stringify({ tables: { ...catalog.tables, galaxies, ...overrides } }),
  )
  return pathToFileURL(path)
}

async function createVideosDirectory(name, files) {
  const videos = join(directory, name)
  await mkdir(join(videos, 'planets'), { recursive: true })
  for (const [file, body] of Object.entries(files))
    await writeFile(join(videos, file), body)
  return pathToFileURL(`${videos}/`)
}

after(() => rm(directory, { recursive: true, force: true }))

test('the upload plan has exactly the ten planet WebP keys, the three video keys and one Lottie per distinct galaxy animation and story or question scene file', async () => {
  const plan = await buildStagingUploadPlan(stagingEnv, sources)
  assert.deepEqual(
    plan.items.map((item) => item.key),
    [
      ...fileNames.map((name) => `images/planets/${name}`),
      ...videoKeys,
      ...lottieKeys,
      ...storyLottieKeys,
    ],
  )
  assert.ok(
    plan.items
      .slice(0, 10)
      .every((item) => item.contentType === 'image/webp' && item.body.equals(webp)),
  )
  const videos = plan.items.slice(10, 13)
  assert.ok(videos.every((item) => item.contentType === 'video/mp4'))
  // Aurora has its own file; both provisional names share the provisional clip.
  assert.deepEqual(
    videos.map((item) => item.body),
    [auroraVideo, provisionalVideo, provisionalVideo],
  )
  const lotties = plan.items.slice(13)
  assert.ok(lotties.every((item) => item.contentType === 'application/json'))
  assert.deepEqual(
    lotties.map((item) => item.body),
    [
      lottie('first'),
      lottie('second'),
      lottie('first scene'),
      lottie('second scene'),
      lottie('question scene'),
    ],
  )
  assert.equal(plan.endpoint, 'https://abc123.r2.cloudflarestorage.com')
  assert.equal(plan.cdnBase, 'https://cdn-staging.example.test')
  assert.equal(plan.bucket, 'stardust-bucket-staging')
})

test('the upload always targets the staging bucket, whatever S3_BUCKET_NAME says', async () => {
  for (const bucket of ['stardust-bucket-prod', 'stardust-bucket-production']) {
    const plan = await buildStagingUploadPlan(
      { ...stagingEnv, S3_BUCKET_NAME: bucket },
      sources,
    )
    assert.equal(plan.bucket, STAGING_ASSETS_BUCKET, bucket)
  }
})

test('every guard refuses before a plan, and so before any R2 call, exists', async () => {
  const cases = {
    'missing credentials': { S3_ACCESS_KEY_ID: undefined },
    'missing secret': { S3_SECRET_ACCESS_KEY: '' },
    'production mode': { MODE: 'production' },
    'insecure CDN URL': { CDN_URL: 'http://cdn-staging.example.test' },
  }
  for (const [name, override] of Object.entries(cases)) {
    await assert.rejects(
      buildStagingUploadPlan({ ...stagingEnv, ...override }, sources),
      Error,
      name,
    )
  }
  await assert.rejects(
    buildStagingUploadPlan(stagingEnv, {
      ...sources,
      catalogUrl: pathToFileURL(join(directory, 'missing.json')),
    }),
    /Asset catalog required/,
  )
  await assert.rejects(
    buildStagingUploadPlan(stagingEnv, {
      ...sources,
      imagesDirectory: pathToFileURL(join(directory, 'empty/')),
    }),
    /Missing catalog image/,
  )
})

test('a missing or non-MP4 video refuses before a plan exists', async () => {
  const cases = [
    [
      'without-aurora',
      { 'provisional.mp4': provisionalVideo },
      /Missing seed video: planets\/planet-aurora-presentation\.mp4/,
    ],
    [
      'without-provisional',
      { 'planets/planet-aurora-presentation.mp4': auroraVideo },
      /Missing seed video: provisional\.mp4/,
    ],
    [
      'invalid-aurora',
      {
        'planets/planet-aurora-presentation.mp4': webp,
        'provisional.mp4': provisionalVideo,
      },
      /Invalid MP4 video: planets\/planet-aurora-presentation\.mp4/,
    ],
    [
      'invalid-provisional',
      {
        'planets/planet-aurora-presentation.mp4': auroraVideo,
        'provisional.mp4': Buffer.alloc(0),
      },
      /Invalid MP4 video: provisional\.mp4/,
    ],
  ]
  for (const [name, files, refusal] of cases) {
    const videosDirectory = await createVideosDirectory(name, files)
    await assert.rejects(
      buildStagingUploadPlan(stagingEnv, { ...sources, videosDirectory }),
      refusal,
      name,
    )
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
  assert.deepEqual(
    lotties.map((item) => item.key),
    ['lotties/galaxies/second-galaxy.json', 'lotties/galaxies/first-galaxy.json'],
  )
  assert.deepEqual(
    lotties.map((item) => item.body),
    [lottie('second'), lottie('first')],
  )
})

test('a missing galaxy catalog, a bad animation name or a missing or invalid Lottie refuses before a plan exists', async () => {
  const first = { slug: 'first-galaxy', animation: 'first-galaxy.json' }
  const cases = [
    ['without-galaxies', undefined, sources.galaxiesDirectory, /Galaxy catalog required/],
    ['empty-galaxies', [], sources.galaxiesDirectory, /Galaxy catalog required/],
    [
      'bad-name',
      [{ slug: 'x', animation: '../escape.json' }],
      sources.galaxiesDirectory,
      /Invalid galaxy animation/,
    ],
    [
      'missing-animation',
      [{ slug: 'x' }],
      sources.galaxiesDirectory,
      /Invalid galaxy animation/,
    ],
    [
      'missing-file',
      [first, { slug: 'third-galaxy', animation: 'third-galaxy.json' }],
      sources.galaxiesDirectory,
      /Missing galaxy Lottie: third-galaxy\.json/,
    ],
    [
      'not-json',
      [first],
      await createLottiesDirectory('galaxies-not-json', {
        'first-galaxy': Buffer.from('not json'),
      }),
      /Invalid galaxy Lottie: first-galaxy\.json/,
    ],
    [
      'no-layers',
      [first],
      await createLottiesDirectory('galaxies-no-layers', {
        'first-galaxy': Buffer.from('{"nm":"x"}'),
      }),
      /Invalid galaxy Lottie: first-galaxy\.json/,
    ],
  ]
  for (const [name, galaxies, galaxiesDirectory, refusal] of cases) {
    const catalogUrl = await writeCatalog(`catalog-${name}.json`, galaxies)
    await assert.rejects(
      buildStagingUploadPlan(stagingEnv, { ...sources, catalogUrl, galaxiesDirectory }),
      refusal,
      name,
    )
  }
})

test('a catalog without story Lotties adds no story item', async () => {
  const catalog = JSON.parse(await readFile(join(directory, 'catalog.json'), 'utf8'))
  const catalogUrl = await writeCatalog(
    'catalog-without-story-lotties.json',
    catalog.tables.galaxies,
    {
      stars: [{ texts: [{ type: 'default', content: 'Fala' }] }, { texts: null }],
    },
  )
  const plan = await buildStagingUploadPlan(stagingEnv, { ...sources, catalogUrl })
  assert.ok(plan.items.every((item) => !item.key.startsWith('lotties/story/')))
})

test('a missing star catalog, a bad story file name or a missing or invalid story Lottie refuses before a plan exists', async () => {
  const stars = (...fileNames) => [{ texts: fileNames.map(storyBlock) }]
  const cases = [
    ['without-stars', undefined, sources.storiesDirectory, /Star catalog required/],
    ['empty-stars', [], sources.storiesDirectory, /Star catalog required/],
    [
      'bad-story-name',
      stars('../escape.json'),
      sources.storiesDirectory,
      /Invalid story animation/,
    ],
    [
      'missing-story-data',
      [{ texts: [{ type: 'lottie', content: 'Cena' }] }],
      sources.storiesDirectory,
      /Invalid story animation/,
    ],
    [
      'missing-story-file',
      stars('first-scene.json', 'third-scene.json'),
      sources.storiesDirectory,
      /Missing story Lottie: third-scene\.json/,
    ],
    [
      'story-not-json',
      stars('first-scene.json'),
      await createLottiesDirectory('stories-not-json', {
        'first-scene': Buffer.from('not json'),
      }),
      /Invalid story Lottie: first-scene\.json/,
    ],
    [
      'story-no-layers',
      stars('first-scene.json'),
      await createLottiesDirectory('stories-no-layers', {
        'first-scene': Buffer.from('{"nm":"x"}'),
      }),
      /Invalid story Lottie: first-scene\.json/,
    ],
  ]
  const { galaxies } = JSON.parse(
    await readFile(join(directory, 'catalog.json'), 'utf8'),
  ).tables
  for (const [name, starRecords, storiesDirectory, refusal] of cases) {
    const catalogUrl = await writeCatalog(`catalog-${name}.json`, galaxies, {
      stars: starRecords,
    })
    await assert.rejects(
      buildStagingUploadPlan(stagingEnv, { ...sources, catalogUrl, storiesDirectory }),
      refusal,
      name,
    )
  }
})

test('a bad, missing or invalid question scene Lottie refuses before a plan exists', async () => {
  const stars = (file) => [{ texts: null, questions: [sceneQuestion(file)] }]
  const cases = [
    [
      'scene-bad-name',
      stars('../escape.json'),
      sources.storiesDirectory,
      /Invalid story animation/,
    ],
    [
      'scene-without-file',
      stars(undefined),
      sources.storiesDirectory,
      /Invalid story animation/,
    ],
    [
      'scene-missing-file',
      stars('third-scene.json'),
      sources.storiesDirectory,
      /Missing story Lottie: third-scene\.json/,
    ],
    [
      'scene-not-json',
      stars('question-scene.json'),
      await createLottiesDirectory('scenes-not-json', {
        'question-scene': Buffer.from('not json'),
      }),
      /Invalid story Lottie: question-scene\.json/,
    ],
    [
      'scene-no-layers',
      stars('question-scene.json'),
      await createLottiesDirectory('scenes-no-layers', {
        'question-scene': Buffer.from('{"nm":"x"}'),
      }),
      /Invalid story Lottie: question-scene\.json/,
    ],
  ]
  const { galaxies } = JSON.parse(
    await readFile(join(directory, 'catalog.json'), 'utf8'),
  ).tables
  for (const [name, starRecords, storiesDirectory, refusal] of cases) {
    const catalogUrl = await writeCatalog(`catalog-${name}.json`, galaxies, {
      stars: starRecords,
    })
    await assert.rejects(
      buildStagingUploadPlan(stagingEnv, { ...sources, catalogUrl, storiesDirectory }),
      refusal,
      name,
    )
  }
})

test('the script exits non-zero without printing credentials when a guard refuses', () => {
  const result = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    timeout: 15000,
    env: { PATH: process.env.PATH, ...stagingEnv, MODE: 'production' },
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Staging asset seed failed/)
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /fixture-secret|fixture-key-id/)
})

test('the script never lists, deletes or changes policies', async () => {
  const source = await readFile(script, 'utf8')
  assert.doesNotMatch(
    source,
    /DeleteObject|ListObjects|PutBucketPolicy|DeleteBucket|GetBucketPolicy/,
  )
  assert.match(source, /PutObjectCommand/)
})
