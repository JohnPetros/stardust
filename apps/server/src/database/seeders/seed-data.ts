import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { AppError } from '@stardust/core/global/errors'
import type { ModuleSeed } from './ModuleSeeder'
import type { SeedAccount } from './seed-config'

export const CATALOG_TABLES = [
  'avatars',
  'rockets',
  'insignias',
  'tiers',
  'achievements',
  'galaxies',
  'planets',
  'stars',
  'questions',
  'categories',
  'challenges',
  'challenges_categories',
  'guides',
] as const

export function readSeedCatalog(): ModuleSeed {
  const content = readFileSync(
    new URL('./data/seed-catalog.json', import.meta.url),
    'utf8',
  )
  const snapshot = z
    .object({
      source: z.literal('rveubqzvfbqbcpmuevnm'),
      exportedAt: z.string(),
      tables: z.record(z.array(z.record(z.unknown()))),
    })
    .safeParse(JSON.parse(content))
  if (!snapshot.success) throw new AppError('Invalid staging catalog snapshot')
  const catalog = snapshot.data.tables
  if (Object.keys(catalog).length !== CATALOG_TABLES.length) {
    throw new AppError('Unexpected staging catalog tables')
  }
  for (const table of CATALOG_TABLES) {
    if (!catalog[table] || (table !== 'questions' && !catalog[table].length)) {
      throw new AppError(`Missing staging catalog: ${table}`)
    }
  }
  return catalog
}

const IN_PROGRESS_GALAXY_SLUG = 'logica-de-programacao'
const COMPLETED_GALAXY_SLUG = 'galaxia-de-teste'
const IN_PROGRESS_COMPLETED_PLANETS = 1
const IN_PROGRESS_STARS_IN_NEXT_PLANET = 1

function starsOf(catalog: ModuleSeed, planetId: unknown) {
  return catalog.stars
    .filter((star) => star.planet_id === planetId)
    .sort((a, b) => Number(a.number) - Number(b.number))
}

function planetsOf(catalog: ModuleSeed, slug: string) {
  const galaxy = catalog.galaxies.find((row) => row.slug === slug)
  if (!galaxy) throw new AppError(`Catalog is missing the galaxy ${slug}`)
  return catalog.planets
    .filter((planet) => planet.galaxy_id === galaxy.id)
    .sort((a, b) => Number(a.position) - Number(b.position))
}

/**
 * Progress of the staging Explorer, so the release E2E finds every trail state:
 * - `galaxia-de-teste` is fully completed (closing video, completed galaxy);
 * - `logica-de-programacao` has its first planet completed, one star of the second
 *   planet completed (so the next star is available) and every other star and planet
 *   locked. Both galaxies come from the catalog, so the progress follows it.
 * Local seeds keep a fresh Explorer: this is only used by the staging seed.
 */
export function buildStagingExplorerProgress(
  catalog: ModuleSeed,
  accounts: SeedAccount[],
): ModuleSeed {
  const userId = accounts[0].id
  const completedPlanets = planetsOf(catalog, COMPLETED_GALAXY_SLUG)
  const inProgressPlanets = planetsOf(catalog, IN_PROGRESS_GALAXY_SLUG)
  const nextPlanet = inProgressPlanets[IN_PROGRESS_COMPLETED_PLANETS]
  if (!completedPlanets.length || !nextPlanet)
    throw new AppError('Catalog is missing planets for the staging progress')
  const completedStars = [
    ...completedPlanets.flatMap((planet) => starsOf(catalog, planet.id)),
    ...inProgressPlanets
      .slice(0, IN_PROGRESS_COMPLETED_PLANETS)
      .flatMap((planet) => starsOf(catalog, planet.id)),
    ...starsOf(catalog, nextPlanet.id).slice(0, IN_PROGRESS_STARS_IN_NEXT_PLANET),
  ]
  const openedPlanets = [
    ...completedPlanets,
    ...inProgressPlanets.slice(0, IN_PROGRESS_COMPLETED_PLANETS + 1),
  ]
  return {
    users_completed_stars: completedStars.map((star) => ({
      user_id: userId,
      star_id: star.id,
    })),
    users_opened_planets: openedPlanets.map((planet) => ({
      user_id: userId,
      planet_id: planet.id,
    })),
  }
}

export function buildSeedProfiles(
  catalog: ModuleSeed,
  accounts: SeedAccount[],
): ModuleSeed {
  const avatar = catalog.avatars.find((row) => row.is_selected_by_default)
  const rocket = catalog.rockets.find((row) => row.is_selected_by_default)
  const tier = [...catalog.tiers].sort(
    (a, b) => Number(a.position) - Number(b.position),
  )[0]
  if (!avatar || !rocket || !tier)
    throw new AppError('Catalog is missing profile defaults')
  return {
    achievements: catalog.achievements,
    users: accounts.map((account, index) => ({
      id: account.id,
      name: account.name,
      email: account.email,
      slug: account.slug,
      avatar_id: avatar.id,
      rocket_id: rocket.id,
      tier_id: tier.id,
      coins: 500,
      xp: index ? 150 : 0,
      weekly_xp: index ? 150 : 0,
    })),
    users_acquired_avatars: accounts.flatMap((account) =>
      catalog.avatars
        .filter((row) => row.is_acquired_by_default)
        .map((row) => ({
          user_id: account.id,
          avatar_id: row.id,
        })),
    ),
    users_acquired_rockets: accounts.flatMap((account) =>
      catalog.rockets
        .filter((row) => row.is_acquired_by_default)
        .map((row) => ({
          user_id: account.id,
          rocket_id: row.id,
        })),
    ),
    users_acquired_insignias: catalog.insignias
      .filter((row) => row.role === 'god')
      .map((row) => ({
        user_id: accounts[1].id,
        insignia_id: row.id,
      })),
    notes: [
      {
        user_id: accounts[0].id,
        title: 'Minha jornada',
        content: 'Explorar o primeiro planeta.',
      },
    ],
  }
}
