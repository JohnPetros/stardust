import path from 'node:path'

import type { BrowserContext, Page } from '@playwright/test'
import { expect, test } from '@/app/tests/shared/fixtures/BrowserErrorsFixture'

import { AccountsFaker } from '../../../../../packages/core/src/auth/domain/entities/fakers'
import {
  GalaxiesFaker,
  PlanetsFaker,
  StarsFaker,
} from '../../../../../packages/core/src/space/domain/entities/fakers'
import { UsersFaker } from '../../../../../packages/core/src/profile/domain/entities/fakers'
import { ServerMock } from '@/app/tests/shared/mocks/ServerMock'
import type { ServerMockRoute } from '@/app/tests/shared/types/ServerMockRoute'

const USER_ID = '00000000-0000-4000-8000-000000000401'
const PLANET_ID = '00000000-0000-4000-8000-000000000402'
const STAR_ID = '00000000-0000-4000-8000-000000000403'
const GALAXY_ID = '00000000-0000-4000-8000-000000000404'
const GALAXY_SLUG = 'logica-de-programacao'
const CLOSING_VIDEO = 'galaxy-provisional-closing.mp4'
const TEST_CLIP = path.join(__dirname, '../../fixtures/videos/test-clip.webm')
const THANKS_HEADING = 'Parabéns por ter chegado aqui!'

type EndingOptions = {
  galaxiesStatus?: number
}

function createEndingRoutes({
  galaxiesStatus = 200,
}: EndingOptions = {}): ServerMockRoute[] {
  const account = AccountsFaker.fakeDto({
    id: USER_ID,
    name: 'Explorador do encerramento',
    email: 'explorador-do-encerramento@stardust.dev',
    isAuthenticated: true,
  })
  const user = UsersFaker.fakeDto({
    id: USER_ID,
    name: account.name,
    email: account.email,
    slug: 'explorador-do-encerramento',
    completedStarsIds: [STAR_ID],
    openedPlanetsIds: [PLANET_ID],
    hasCompletedSpace: true,
    lastWeekRankingPosition: null,
  })
  const planet = PlanetsFaker.fakeDto({
    id: PLANET_ID,
    position: 1,
    image: 'planet-image.png',
    stars: [StarsFaker.fakeDto({ id: STAR_ID, number: 1 })],
  })
  const galaxy = {
    ...GalaxiesFaker.fakeDto({ id: GALAXY_ID, slug: GALAXY_SLUG, position: 1 }),
    status: 'published' as const,
    planetsCount: 1,
    completedPlanetsCount: 1,
    isCurrent: true,
    closingVideo: CLOSING_VIDEO,
  }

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
        galaxy: { id: GALAXY_ID, slug: GALAXY_SLUG, name: galaxy.name },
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
    {
      method: 'GET',
      path: '/space/galaxies',
      status: galaxiesStatus,
      body:
        galaxiesStatus === 200
          ? [galaxy]
          : { title: 'Internal', message: 'Erro interno.' },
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

async function serveVideo(page: Page, outcome: 'success' | 'failure') {
  const requestedUrls: string[] = []

  await page.route('**/videos/**', async (route) => {
    requestedUrls.push(route.request().url())
    if (outcome === 'failure') return await route.abort()

    await route.fulfill({ path: TEST_CLIP, contentType: 'video/webm' })
  })

  return requestedUrls
}

// The Web caches the session for a minute by token, so each scenario has its own.
async function registerEndingScenario(
  page: Page,
  context: BrowserContext,
  token: string,
  options: EndingOptions = {},
) {
  await context.clearCookies()
  await context.addCookies([
    {
      name: '@stardust:access-token',
      value: `ending-page-test-${token}`,
      domain: '127.0.0.1',
      path: '/',
    },
  ])
  await ServerMock(page).reset()
  await ServerMock(page).register(createEndingRoutes(options))
}

function closingDialog(page: Page) {
  return page.getByRole('dialog', { name: 'Encerramento' })
}

async function expectThanks(page: Page) {
  await expect(closingDialog(page)).toHaveCount(0)
  await expect(page.getByText(THANKS_HEADING)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeVisible()
}

test.describe('/lesson/ending', () => {
  test.afterEach(async ({ page }) => {
    await ServerMock(page).reset()
  })

  test('presents the closing video from the galaxy map before the thanks and shows it again on a revisit', async ({
    page,
    context,
  }) => {
    // Four page loads in one journey, the first ones compiling the routes.
    test.slow()
    await registerEndingScenario(page, context, 'navigation')
    const videoUrls = await serveVideo(page, 'success')
    const writeRequests: string[] = []

    await page.goto(`/space/${GALAXY_SLUG}`)
    // Server actions are POSTs to page addresses, so every write method counts.
    page.on('request', (request) => {
      if (request.method() !== 'GET' && !request.url().endsWith('/observe')) {
        writeRequests.push(`${request.method()} ${request.url()}`)
      }
    })
    await page.getByRole('link', { name: 'Agradecimentos.' }).click()
    await expect(page).toHaveURL(/\/lesson\/ending$/)

    const dialog = closingDialog(page)
    await expect(dialog).toBeVisible()
    await expect(
      dialog.getByText('Depois do vídeo, você segue para os agradecimentos.'),
    ).toBeVisible()
    await expect(page.getByText(THANKS_HEADING)).toHaveCount(0)
    await expect.poll(() => videoUrls.length).toBeGreaterThan(0)
    expect(videoUrls[0]).toContain(`/videos/galaxies/${CLOSING_VIDEO}`)

    await dialog.getByRole('button', { name: 'Pular para os agradecimentos' }).click()
    await expectThanks(page)

    await page.reload()
    await expect(closingDialog(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expectThanks(page)

    await page.reload()
    await closingDialog(page).getByRole('button', { name: 'Fechar diálogo' }).click()
    await expectThanks(page)

    expect(writeRequests).toEqual([])
  })

  test('shows the thanks when the closing video ends', async ({ page, context }) => {
    await registerEndingScenario(page, context, 'ended')
    await serveVideo(page, 'success')

    await page.goto('/lesson/ending')
    await expect(closingDialog(page)).toBeVisible()

    await expectThanks(page)
  })

  test('offers the thanks as the main action when the video fails', async ({
    page,
    context,
  }) => {
    await registerEndingScenario(page, context, 'video-failure')
    await serveVideo(page, 'failure')

    await page.goto('/lesson/ending')
    const dialog = closingDialog(page)
    await expect(dialog.getByText('Não foi possível carregar o vídeo')).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Tentar novamente' })).toBeVisible()

    await dialog.getByRole('button', { name: 'Ir para os agradecimentos' }).click()
    await expectThanks(page)
  })

  test('shows the thanks directly when the galaxy catalog fails', async ({
    page,
    context,
  }) => {
    await registerEndingScenario(page, context, 'catalog-failure', {
      galaxiesStatus: 500,
    })

    await page.goto('/lesson/ending')

    await expectThanks(page)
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

    await page.goto('/lesson/ending')

    await expect(page).toHaveURL(/\/auth\/sign-in\?nextRoute=%2Flesson%2Fending$/)
  })
})
