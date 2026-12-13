import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import postgres from 'postgres'

const enabled = process.env.STARDUST_LOCAL_MIGRATION_TEST === '1'
const migrationsDirectory = fileURLToPath(
  new URL('../../apps/server/src/database/drizzle/migrations/', import.meta.url),
)
const catalogPath = fileURLToPath(
  new URL(
    '../../apps/server/src/database/seeders/data/seed-catalog.json',
    import.meta.url,
  ),
)
const LOGICA_ID = '7a0c1f4e-6c1b-4f2e-9a51-2d3b8e1c0a01'
const AURORA_ID = '8f63bbe8-1a61-5e02-8203-02b2cced2c0e'
const NEW_GALAXY_ID = '7a0c1f4e-6c1b-4f2e-9a51-2d3b8e1c0f01'
const NEW_PLANET_ID = '7a0c1f4e-6c1b-4f2e-9a51-2d3b8e1c0f02'
const PLANET_DEFAULT = 'planet-provisional-presentation.mp4'
const GALAXY_DEFAULT = 'galaxy-provisional-closing.mp4'
const AURORA_VIDEO = 'planet-aurora-presentation.mp4'

function readStatements(name) {
  return readFileSync(`${migrationsDirectory}${name}.sql`, 'utf8')
    .split('--> statement-breakpoint')
    .map((statement) => statement.trim())
    .filter((statement) => statement.replace(/^--.*$/gm, '').trim().length > 0)
}

function readInverseStatements() {
  return readFileSync(
    `${migrationsDirectory}0011_set_aurora_presentation_video.sql`,
    'utf8',
  )
    .split(/\r?\n/)
    .filter((line) => line.startsWith('-- inverse> '))
    .map((line) => line.slice('-- inverse> '.length).trim())
}

function readCatalog() {
  return JSON.parse(readFileSync(catalogPath, 'utf8')).tables
}

async function readColumns(sql) {
  return sql.unsafe(`
    SELECT table_name, column_name, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name IN ('presentation_video', 'closing_video')
    ORDER BY table_name`)
}

async function readTrailVideos(sql) {
  return sql.unsafe(`
    SELECT id, presentation_video FROM public.planets
    WHERE galaxy_id = '${LOGICA_ID}' ORDER BY position`)
}

test('catalog video migrations add the columns with defaults and point Aurora to its video', {
  skip: !enabled,
}, async () => {
  const url = new URL(process.env.DATABASE_URL)
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
  assert.equal(url.pathname, '/postgres')
  const pool = postgres(url.toString(), { max: 1, onnotice: () => {} })
  const sql = await pool.reserve()
  try {
    await sql.unsafe('BEGIN')
    // Simulate the schema state before 0010, keeping the catalog rows already there.
    await sql.unsafe(`
      ALTER TABLE public.planets DROP COLUMN IF EXISTS presentation_video;
      ALTER TABLE public.galaxies DROP COLUMN IF EXISTS closing_video`)
    for (const name of [
      '0010_add_catalog_videos',
      '0011_set_aurora_presentation_video',
    ]) {
      for (const statement of readStatements(name)) await sql.unsafe(statement)
    }

    // CA-03: both columns are NOT NULL and default to the provisional videos.
    assert.deepEqual(
      [...(await readColumns(sql))],
      [
        {
          table_name: 'galaxies',
          column_name: 'closing_video',
          is_nullable: 'NO',
          column_default: `'${GALAXY_DEFAULT}'::text`,
        },
        {
          table_name: 'planets',
          column_name: 'presentation_video',
          is_nullable: 'NO',
          column_default: `'${PLANET_DEFAULT}'::text`,
        },
      ],
    )

    // CA-01: Aurora has the definitive video and the other nine trail planets the provisional one.
    const trail = await readTrailVideos(sql)
    assert.equal(trail.length, 10)
    assert.equal(trail[0].id, AURORA_ID)
    assert.deepEqual(
      trail.map((planet) => planet.presentation_video),
      [AURORA_VIDEO, ...Array(9).fill(PLANET_DEFAULT)],
    )
    const [others] = await sql.unsafe(`
      SELECT
        (SELECT count(*) FROM public.planets
          WHERE id <> '${AURORA_ID}' AND presentation_video <> '${PLANET_DEFAULT}')::int AS planets,
        (SELECT count(*) FROM public.galaxies
          WHERE closing_video <> '${GALAXY_DEFAULT}')::int AS galaxies`)
    assert.deepEqual(others, { planets: 0, galaxies: 0 })

    // The local seed catalog carries the same videos as the migrated database.
    const catalog = readCatalog()
    assert.ok(
      catalog.planets.every(
        (planet) =>
          planet.presentation_video ===
          (planet.id === AURORA_ID ? AURORA_VIDEO : PLANET_DEFAULT),
      ),
    )
    assert.ok(catalog.galaxies.every((galaxy) => galaxy.closing_video === GALAXY_DEFAULT))
    const catalogTrail = catalog.planets
      .filter((planet) => planet.galaxy_id === LOGICA_ID)
      .sort((a, b) => a.position - b.position)
      .map(({ id, presentation_video }) => ({ id, presentation_video }))
    assert.deepEqual(catalogTrail, [...trail])
    const galaxies = await sql.unsafe('SELECT id, closing_video FROM public.galaxies')
    const catalogGalaxies = new Map(
      catalog.galaxies.map((galaxy) => [galaxy.id, galaxy.closing_video]),
    )
    assert.ok(galaxies.some((galaxy) => galaxy.id === LOGICA_ID))
    for (const galaxy of galaxies) {
      if (catalogGalaxies.has(galaxy.id)) {
        assert.equal(galaxy.closing_video, catalogGalaxies.get(galaxy.id))
      }
    }

    // CA-03: rows inserted without the video columns receive the defaults.
    await sql.unsafe(`
      INSERT INTO public.galaxies (id, slug, name, description, animation, position, status)
        VALUES ('${NEW_GALAXY_ID}', 'catalog-videos-test', 'Catalog videos', 'd', 'a.json', 900001, 'unpublished');
      INSERT INTO public.planets (id, name, image, position, galaxy_id)
        VALUES ('${NEW_PLANET_ID}', 'Catalog videos', 'image.webp', 1, '${NEW_GALAXY_ID}')`)
    const [inserted] = await sql.unsafe(`
      SELECT p.presentation_video, g.closing_video
      FROM public.planets p JOIN public.galaxies g ON g.id = p.galaxy_id
      WHERE p.id = '${NEW_PLANET_ID}'`)
    assert.deepEqual(inserted, {
      presentation_video: PLANET_DEFAULT,
      closing_video: GALAXY_DEFAULT,
    })

    // The documented inverse SQL of 0011 gives Aurora the provisional video back.
    const inverse = readInverseStatements()
    assert.ok(inverse.length > 0, 'inverse SQL is documented in 0011')
    for (const statement of inverse) await sql.unsafe(statement)
    const [aurora] = await sql.unsafe(
      `SELECT presentation_video FROM public.planets WHERE id = '${AURORA_ID}'`,
    )
    assert.equal(aurora.presentation_video, PLANET_DEFAULT)
  } finally {
    await sql.unsafe('ROLLBACK').catch(() => undefined)
    sql.release()
    await pool.end({ timeout: 5 })
  }
})
