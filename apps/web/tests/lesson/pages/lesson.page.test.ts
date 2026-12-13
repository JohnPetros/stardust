import type { BrowserContext, Page } from '@playwright/test'
import { expect, test } from '@/app/tests/shared/fixtures/BrowserErrorsFixture'

import { AccountsFaker } from '../../../../../packages/core/src/auth/domain/entities/fakers'
import {
  PlanetsFaker,
  StarsFaker,
} from '../../../../../packages/core/src/space/domain/entities/fakers'
import { UsersFaker } from '../../../../../packages/core/src/profile/domain/entities/fakers'
import { ServerMock } from '@/app/tests/shared/mocks/ServerMock'
import type { ServerMockRoute } from '@/app/tests/shared/types/ServerMockRoute'

const USER_ID = '00000000-0000-4000-8000-000000000501'
const PLANET_ID = '00000000-0000-4000-8000-000000000502'
const STAR_ID = '00000000-0000-4000-8000-000000000503'
const GALAXY_ID = '00000000-0000-4000-8000-000000000504'
const GALAXY_SLUG = 'logica-de-programacao'
const STAR_SLUG = 'estrela-sem-questoes'
const STAR_NAME = 'Estrela sem questões'
const LESSON_PATH = `/lesson/${STAR_SLUG}`
const FIRST_CHUNK = 'Primeiro trecho da história.'
const SECOND_CHUNK = 'Segundo trecho da história.'

// A story with no questions: the lesson header used to receive `NaN` as its progress.
function createStoryOnlyRoutes(): ServerMockRoute[] {
  const account = AccountsFaker.fakeDto({
    id: USER_ID,
    name: 'Explorador da lição',
    email: 'explorador-da-licao@stardust.dev',
    isAuthenticated: true,
  })
  const user = UsersFaker.fakeDto({
    id: USER_ID,
    name: account.name,
    email: account.email,
    slug: 'explorador-da-licao',
    completedStarsIds: [],
    openedPlanetsIds: [PLANET_ID],
    hasCompletedSpace: false,
    lastWeekRankingPosition: null,
  })
  const star = StarsFaker.fakeDto({
    id: STAR_ID,
    slug: STAR_SLUG,
    name: STAR_NAME,
    number: 1,
    isChallenge: false,
  })
  const planet = PlanetsFaker.fakeDto({
    id: PLANET_ID,
    position: 1,
    image: 'planet-image.png',
    stars: [star],
  })

  return [
    { method: 'GET', path: '/auth/account', status: 200, body: account },
    { method: 'GET', path: `/profile/users/id/${USER_ID}`, status: 200, body: user },
    { method: 'GET', path: '/profile/achievements', status: 200, body: [] },
    {
      method: 'GET',
      path: '/reporting/feedback/mine/unread-count',
      status: 200,
      body: { count: 0 },
    },
    {
      method: 'POST',
      path: `/profile/achievements/${USER_ID}/observe`,
      status: 200,
      body: [],
    },
    {
      method: 'GET',
      path: '/space/galaxies/current',
      status: 200,
      body: {
        galaxy: { id: GALAXY_ID, slug: GALAXY_SLUG, name: 'Lógica de Programação' },
        isFirstGalaxy: true,
        hasGalaxyChoice: false,
      },
    },
    {
      method: 'GET',
      path: `/space/galaxies/${GALAXY_SLUG}/planets`,
      status: 200,
      body: [planet],
    },
    { method: 'GET', path: `/space/stars/slug/${STAR_SLUG}`, status: 200, body: star },
    { method: 'GET', path: `/lesson/questions/star/${STAR_ID}`, status: 200, body: [] },
    {
      method: 'GET',
      path: `/lesson/text-blocks/star/${STAR_ID}`,
      status: 200,
      body: [
        { type: 'default', content: FIRST_CHUNK },
        { type: 'default', content: SECOND_CHUNK },
      ],
    },
    { method: 'GET', path: '/shop/insignias', status: 200, body: [] },
    {
      method: 'GET',
      path: '/shop/rockets',
      status: 200,
      body: { items: [], totalItemsCount: 0 },
    },
    {
      method: 'GET',
      path: '/shop/avatars',
      status: 200,
      body: { items: [], totalItemsCount: 0 },
    },
  ]
}

// The Web caches the session for a minute by token, so each scenario has its own.
async function registerLessonScenario(
  page: Page,
  context: BrowserContext,
  token: string,
) {
  await context.clearCookies()
  await context.addCookies([
    {
      name: '@stardust:access-token',
      value: `lesson-page-test-token-${token}`,
      domain: '127.0.0.1',
      path: '/',
    },
  ])
  await ServerMock(page).reset()
  await ServerMock(page).register(createStoryOnlyRoutes())
}

test.describe('/lesson/[starSlug]', () => {
  test.afterEach(async ({ page }) => {
    await ServerMock(page).reset()
  })

  test('fills the whole progress bar with the story when there are no questions', async ({
    page,
    context,
  }) => {
    await registerLessonScenario(page, context, 'story-only')

    await page.goto(LESSON_PATH)

    await expect(page.getByText(FIRST_CHUNK)).toBeVisible()
    await expect(page.getByTestId('progress:50%')).toBeVisible()

    await page.getByRole('button', { name: 'Continuar' }).click()

    await expect(page.getByText(SECOND_CHUNK)).toBeVisible()
    await expect(page.getByTestId('progress:100%')).toBeVisible()
  })

  test('starts the lesson from the star on the map', async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await registerLessonScenario(page, context, 'from-map')
    // `/space` redirects, which can raise a Next dev error unrelated to this journey.
    await page.goto(`/space/${GALAXY_SLUG}`)

    await page
      .getByRole('button', { name: new RegExp(`Estrela 1: ${STAR_NAME},`) })
      .hover()
    await page.getByRole('button', { name: 'Começar história' }).click()

    await expect(page).toHaveURL(new RegExp(`${LESSON_PATH}$`))
    await expect(page.getByText(FIRST_CHUNK)).toBeVisible()
  })

  test('redirects a guest to sign-in', async ({ page, context }) => {
    await context.clearCookies()
    await ServerMock(page).reset()
    await ServerMock(page).register([
      {
        method: 'GET',
        path: '/auth/account',
        status: 401,
        body: { title: 'Unauthorized', message: 'Não autorizado.' },
      },
    ])

    await page.goto(LESSON_PATH)

    await expect(page).toHaveURL(
      new RegExp(`/auth/sign-in\\?nextRoute=%2Flesson%2F${STAR_SLUG}$`),
    )
  })
})
