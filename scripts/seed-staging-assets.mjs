import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const PLANET_IMAGE_COUNT = 10
// The only R2 bucket this script writes to. It is fixed here, not read from the environment,
// so no configuration can point the upload at a production bucket.
export const STAGING_ASSETS_BUCKET = 'stardust-bucket-staging'
const PLANET_IMAGE_PATTERN = /^planet-[a-z0-9-]+-image\.webp$/
// The shared provisional clip is uploaded under both provisional catalog names.
const VIDEOS = [
  {
    key: 'videos/planets/planet-aurora-presentation.mp4',
    file: 'planets/planet-aurora-presentation.mp4',
  },
  { key: 'videos/planets/planet-provisional-presentation.mp4', file: 'provisional.mp4' },
  { key: 'videos/galaxies/galaxy-provisional-closing.mp4', file: 'provisional.mp4' },
]
const defaultCatalogUrl = new URL(
  '../apps/server/src/database/seeders/data/seed-catalog.json',
  import.meta.url,
)
const defaultImagesDirectory = new URL(
  '../apps/server/src/database/seeders/assets/images/planets/',
  import.meta.url,
)
const defaultVideosDirectory = new URL(
  '../apps/server/src/database/seeders/assets/videos/',
  import.meta.url,
)
const defaultGalaxiesDirectory = new URL(
  '../packages/studio/public/projects/galaxies/',
  import.meta.url,
)
const defaultStoriesDirectory = new URL(
  '../packages/studio/public/projects/story/',
  import.meta.url,
)
const LOTTIE_FILE_PATTERN = /^([a-z0-9-]+)\.json$/

class GuardError extends Error {}

function refuse(message) {
  throw new GuardError(message)
}

function isWebp(body) {
  return (
    body.toString('ascii', 0, 4) === 'RIFF' && body.toString('ascii', 8, 12) === 'WEBP'
  )
}

function isMp4(body) {
  return body.toString('ascii', 4, 8) === 'ftyp'
}

/** Reads `<directory>/<name>/lottie.json` for `<name>.json`; `kind` only names it in refusals. */
async function readLottieItem(fileName, { directory, folder, kind }) {
  const match = LOTTIE_FILE_PATTERN.exec(fileName ?? '')
  if (!match) refuse(`Invalid ${kind} animation`)
  let body
  try {
    body = await readFile(new URL(`${match[1]}/lottie.json`, directory))
  } catch {
    refuse(`Missing ${kind} Lottie: ${fileName}`)
  }
  let lottie
  try {
    lottie = JSON.parse(body.toString())
  } catch {
    refuse(`Invalid ${kind} Lottie: ${fileName}`)
  }
  if (!Array.isArray(lottie?.layers)) refuse(`Invalid ${kind} Lottie: ${fileName}`)
  return { key: `lotties/${folder}/${fileName}`, body, contentType: 'application/json' }
}

/** Reads the Lottie of each distinct galaxy animation referenced by the catalog. */
async function buildGalaxyLottieItems(galaxies, directory) {
  if (!Array.isArray(galaxies) || galaxies.length === 0) refuse('Galaxy catalog required')
  const items = []
  for (const animation of new Set(galaxies.map((galaxy) => galaxy?.animation))) {
    items.push(
      await readLottieItem(animation, { directory, folder: 'galaxies', kind: 'galaxy' }),
    )
  }
  return items
}

/** Reads the Lottie of each distinct file used by the story blocks and question scenes; a catalog may have none. */
async function buildStoryLottieItems(stars, directory) {
  if (!Array.isArray(stars) || stars.length === 0) refuse('Star catalog required')
  const blocks = stars
    .flatMap((star) => star?.texts ?? [])
    .filter((block) => block?.type === 'lottie')
  const scenes = stars
    .flatMap((star) => star?.questions ?? [])
    .map((question) => question?.scene)
    .filter((scene) => scene?.kind === 'lottie')
  const fileNames = [
    ...blocks.map((block) => block.lottie?.fileName),
    ...scenes.map((scene) => scene.file),
  ]
  const items = []
  for (const fileName of new Set(fileNames)) {
    items.push(
      await readLottieItem(fileName, { directory, folder: 'story', kind: 'story' }),
    )
  }
  return items
}

/**
 * Validates every guard before any call to R2 and builds the upload plan.
 * Never reads or prints credential values.
 * @param {Record<string, string | undefined>} environment
 * @param {{ catalogUrl?: URL, imagesDirectory?: URL, videosDirectory?: URL, galaxiesDirectory?: URL, storiesDirectory?: URL }} [sources]
 */
export async function buildStagingUploadPlan(
  environment,
  {
    catalogUrl = defaultCatalogUrl,
    imagesDirectory = defaultImagesDirectory,
    videosDirectory = defaultVideosDirectory,
    galaxiesDirectory = defaultGalaxiesDirectory,
    storiesDirectory = defaultStoriesDirectory,
  } = {},
) {
  if (environment.MODE === 'production' || environment.NODE_ENV === 'production') {
    refuse('Staging asset upload cannot run in production mode')
  }
  const {
    S3_ACCOUNT_ID: accountId,
    S3_ACCESS_KEY_ID: accessKeyId,
    S3_SECRET_ACCESS_KEY: secretAccessKey,
    CDN_URL: cdnUrl,
  } = environment
  if (!accountId || !accessKeyId || !secretAccessKey)
    refuse('R2 staging credentials required')
  if (!/^[A-Za-z0-9]+$/.test(accountId)) refuse('Invalid R2 account')
  let cdn
  try {
    cdn = new URL(cdnUrl ?? '')
  } catch {
    refuse('Staging CDN URL required')
  }
  if (
    cdn.protocol !== 'https:' ||
    cdn.username ||
    cdn.password ||
    cdn.search ||
    cdn.hash
  ) {
    refuse('Invalid staging CDN URL')
  }

  let catalog
  try {
    catalog = JSON.parse(await readFile(catalogUrl, 'utf8'))
  } catch {
    refuse('Asset catalog required')
  }
  const planets = catalog?.tables?.planets
  if (!Array.isArray(planets)) refuse('Asset catalog required')
  const files = [
    ...new Set(
      planets
        .map((planet) => planet.image)
        .filter((image) => typeof image === 'string' && image.endsWith('.webp')),
    ),
  ].sort()
  if (
    files.length !== PLANET_IMAGE_COUNT ||
    !files.every((file) => PLANET_IMAGE_PATTERN.test(file))
  ) {
    refuse(`Catalog must reference exactly ${PLANET_IMAGE_COUNT} WebP planet images`)
  }
  const items = []
  for (const file of files) {
    let body
    try {
      body = await readFile(new URL(file, imagesDirectory))
    } catch {
      refuse('Missing catalog image')
    }
    if (!isWebp(body)) refuse('Invalid WebP image')
    items.push({ key: `images/planets/${file}`, body, contentType: 'image/webp' })
  }
  for (const { key, file } of VIDEOS) {
    let body
    try {
      body = await readFile(new URL(file, videosDirectory))
    } catch {
      refuse(`Missing seed video: ${file}`)
    }
    if (!isMp4(body)) refuse(`Invalid MP4 video: ${file}`)
    items.push({ key, body, contentType: 'video/mp4' })
  }
  items.push(
    ...(await buildGalaxyLottieItems(catalog.tables?.galaxies, galaxiesDirectory)),
  )
  items.push(...(await buildStoryLottieItems(catalog.tables?.stars, storiesDirectory)))

  const base = cdn.origin + cdn.pathname.replace(/\/+$/, '')
  return {
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    bucket: STAGING_ASSETS_BUCKET,
    accessKeyId,
    secretAccessKey,
    cdnBase: base,
    items,
  }
}

/** Uploads the planet images, the catalog videos and the galaxy and story Lotties with idempotent PutObject calls only: no list, delete or policy calls. */
async function uploadAssets(plan) {
  const require = createRequire(new URL('../apps/server/package.json', import.meta.url))
  const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')
  const client = new S3Client({
    endpoint: plan.endpoint,
    region: 'auto',
    credentials: { accessKeyId: plan.accessKeyId, secretAccessKey: plan.secretAccessKey },
  })
  try {
    for (const { key, body, contentType } of plan.items) {
      await client.send(
        new PutObjectCommand({
          Bucket: plan.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          CacheControl: 'no-cache',
        }),
      )
    }
  } finally {
    client.destroy()
  }
  for (const { key, body } of plan.items) {
    const response = await fetch(`${plan.cdnBase}/${key}`)
    const received = Buffer.from(await response.arrayBuffer())
    if (!response.ok || !received.equals(body))
      throw new GuardError('Public asset verification failed')
  }
}

async function seedStagingAssets() {
  const plan = await buildStagingUploadPlan(process.env)
  await uploadAssets(plan)
  console.log(
    `Uploaded ${plan.items.length} planet images, videos and galaxy and story Lotties to the staging bucket; verified each one through the staging CDN.`,
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedStagingAssets().catch((error) => {
    console.error(
      `Staging asset seed failed: ${error instanceof GuardError ? error.message : 'R2 upload failed'}`,
    )
    process.exitCode = 1
  })
}
