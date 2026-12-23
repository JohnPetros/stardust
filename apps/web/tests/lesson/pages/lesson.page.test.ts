import { readFileSync } from 'node:fs'
import type { BrowserContext, Page, TestInfo } from '@playwright/test'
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
const ATTEMPT_ID = '00000000-0000-4000-8000-000000000505'
const GALAXY_SLUG = 'logica-de-programacao'
const STAR_SLUG = 'tipo-numero'
const STAR_NAME = 'Tipo número'
const LESSON_PATH = `/lesson/${STAR_SLUG}`
const ATTEMPT_PATH = `/lesson/attempts/star/${STAR_ID}`
const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }

const FIRST_TEXT = 'Dados do tipo número em um programa podem ser inteiros ou decimais.'
const SECOND_TEXT = 'Primeiramente, vamos falar sobre os números inteiros.'
const STUDENT_TEXT = 'Então 42 sem aspas é número, e "42" com aspas é texto?'
const SELECTION_STEM =
  'Muito bem! Agora vamos tentar com o tipo número. O que será exibido no console?'
const CHECKBOX_STEM = 'Quais valores são do tipo número?'
const WRONG_OPTION = '7512.5'
const RIGHT_OPTION = '87.5'

const TEXT_BLOCKS = [
  { type: 'default', content: FIRST_TEXT, picture: 'panda.jpg' },
  { type: 'default', content: SECOND_TEXT, picture: 'panda.jpg' },
  {
    type: 'quote',
    title: 'Inteiros',
    content: 'Os números inteiros dizem respeito aos números sem parte decimal.',
  },
  {
    type: 'alert',
    content: 'É necessário que o valor numérico não esteja entre aspas.',
    picture: 'panda.jpg',
  },
  { type: 'user', content: STUDENT_TEXT },
]

const QUESTIONS = [
  {
    id: '00000000-0000-4000-8000-000000000511',
    type: 'selection',
    stem: SELECTION_STEM,
    picture: 'panda.jpg',
    code: 'var combustivel = 75\nvar distancia = 12.5\nescreva(combustivel + distancia)',
    options: [
      RIGHT_OPTION,
      WRONG_OPTION,
      'combustivel + distancia',
      'Um erro, porque não é possível somar 75 com 12.5',
    ],
    answer: RIGHT_OPTION,
  },
  {
    id: '00000000-0000-4000-8000-000000000512',
    type: 'checkbox',
    stem: CHECKBOX_STEM,
    picture: 'panda.jpg',
    options: ['42', '"42"', 'verdadeiro'],
    correctOptions: ['42'],
  },
]

// Blocks 0 to 4 are texts, 5 is the selection question and 6 the checkbox one.
const BLOCKS_COUNT = TEXT_BLOCKS.length + QUESTIONS.length
const SELECTION_POSITION = TEXT_BLOCKS.length
const CHECKBOX_POSITION = SELECTION_POSITION + 1

type Attempt = {
  continuationPosition?: number
  livesCount?: number
  approvedAnswers?: { questionPosition: number; answer: unknown }[]
  incorrectQuestionPositions?: number[]
}

function makeAttempt(attempt: Attempt = {}) {
  return {
    id: ATTEMPT_ID,
    userId: USER_ID,
    starId: STAR_ID,
    continuationPosition: 0,
    livesCount: 10,
    approvedAnswers: [],
    incorrectQuestionPositions: [],
    version: 0,
    ...attempt,
  }
}

function createLessonRoutes(
  attempt: Attempt = {},
  textBlocks: readonly object[] = TEXT_BLOCKS,
): ServerMockRoute[] {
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
    name: 'Trívia',
    concept: 'Tipos de dados',
    position: 1,
    image: 'planet-image.png',
    stars: [star],
  })
  const attemptBody = makeAttempt(attempt)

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
    {
      method: 'GET',
      path: `/lesson/questions/star/${STAR_ID}`,
      status: 200,
      body: QUESTIONS,
    },
    {
      method: 'GET',
      path: `/lesson/text-blocks/star/${STAR_ID}`,
      status: 200,
      body: textBlocks,
    },
    { method: 'GET', path: ATTEMPT_PATH, status: 200, body: attemptBody },
    { method: 'DELETE', path: ATTEMPT_PATH, status: 204 },
    {
      method: 'PATCH',
      path: `${ATTEMPT_PATH}/continuation`,
      status: 200,
      body: attemptBody,
    },
    {
      method: 'POST',
      path: `${ATTEMPT_PATH}/incorrect-answers`,
      status: 200,
      body: attemptBody,
    },
    {
      method: 'POST',
      path: `${ATTEMPT_PATH}/approved-answers`,
      status: 200,
      body: attemptBody,
    },
    {
      method: 'POST',
      path: `${ATTEMPT_PATH}/completion`,
      status: 200,
      body: { questionsCount: 2, incorrectAnswersCount: 1 },
    },
    {
      method: 'PUT',
      path: `/profile/users/${USER_ID}/reward/star`,
      status: 200,
      body: {
        newCoins: 10,
        newXp: 20,
        newLevel: null,
        newStreak: null,
        newWeekStatus: null,
        accuracyPercentage: 50,
      },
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
  attempt: Attempt = {},
  textBlocks: readonly object[] = TEXT_BLOCKS,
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
  await ServerMock(page).register(createLessonRoutes(attempt, textBlocks))
}

/** The mock is stateless: the next write answers with the state it should produce. */
async function expectNextState(
  page: Page,
  attempt: Attempt,
  textBlocks: readonly object[] = TEXT_BLOCKS,
) {
  await ServerMock(page).register(createLessonRoutes(attempt, textBlocks))
}

function waitForWrite(page: Page, method: string, path: string) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === method &&
      response.url().endsWith(`${ATTEMPT_PATH}${path}`),
  )
}

/** Waits for the footer icon, drawn frame by frame outside the browser animations. */
async function waitForStillFooter(page: Page) {
  let previous = ''

  await expect
    .poll(
      async () => {
        const current = await page.locator('footer').innerHTML()
        const isStill = current === previous
        previous = current

        return isStill
      },
      { intervals: [200] },
    )
    .toBe(true)
}

/**
 * Both viewports of the current state, for the comparison with the design frames. Off by
 * default: resizing changes the layout in the middle of the journey under test.
 */
async function capture(page: Page, testInfo: TestInfo, name: string) {
  if (!process.env.CAPTURE_STORY_SCREENSHOTS) return

  for (const [device, viewport] of [
    ['desktop', DESKTOP],
    ['mobile', MOBILE],
  ] as const) {
    await page.setViewportSize(viewport)
    await expect(page.getByTestId('page transition')).toHaveCount(0)
    await waitForStillFooter(page)
    await page.screenshot({
      path: testInfo.outputPath(`${name}-${device}.png`),
      animations: 'disabled',
    })
  }

  await page.setViewportSize(DESKTOP)
}

function mapStar(page: Page) {
  return page.getByRole('button', { name: new RegExp(`Estrela 1: ${STAR_NAME},`) })
}

/**
 * The URL changes while the map still loads. Swapping or resetting the mocks before it is
 * on screen leaves its requests without an answer.
 */
async function expectLoadedMap(page: Page) {
  await expect(page).toHaveURL(new RegExp(`/space/${GALAXY_SLUG}$`))
  await expect(mapStar(page)).toBeVisible()
}

function footerButton(page: Page, name: string) {
  return page.getByRole('contentinfo').getByRole('button', { name, exact: true })
}

test.describe('/lesson/[starSlug]', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    // The test CDN does not exist: a local picture keeps the avatars in the captures.
    await page.route('**/_next/image**', (route) =>
      route.fulfill({ path: 'public/images/apollo-mendigo.jpg' }),
    )
  })

  test.afterEach(async ({ page }) => {
    await ServerMock(page).reset()
  })

  test('reads the story block by block and fills the progress by blocks', async ({
    page,
    context,
  }, testInfo) => {
    await registerLessonScenario(page, context, 'reading', { continuationPosition: 3 })
    await expectNextState(page, { continuationPosition: 3 })

    await page.goto(LESSON_PATH)

    await expect(page.getByRole('heading', { name: STAR_NAME })).toBeVisible()
    await expect(page.getByText(SECOND_TEXT)).toBeVisible()
    await expect(page.getByText(STUDENT_TEXT)).toHaveCount(0)
    await expect(page.getByTestId('progress:42%')).toBeVisible()
    await expect(page.getByText(`3 de ${BLOCKS_COUNT}`)).toBeVisible()
    await expect(page.getByText('Trívia')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Abrir anotações' })).toBeVisible()
    await capture(page, testInfo, 'vv-01-reading')

    await expectNextState(page, { continuationPosition: 4 })
    const write = waitForWrite(page, 'PATCH', '/continuation')
    await page.keyboard.press('Enter')

    expect((await write).request().postDataJSON()).toEqual({ position: 4 })
    await expect(page.getByText(STUDENT_TEXT)).toBeInViewport()
    await expect(page.getByTestId('progress:57%')).toBeVisible()
  })

  test('spends energy on wrong answers, approves the right ones and completes', async ({
    page,
    context,
  }, testInfo) => {
    await registerLessonScenario(page, context, 'answering', {
      continuationPosition: SELECTION_POSITION,
    })

    await page.goto(LESSON_PATH)

    const header = page.getByRole('banner')
    await expect(page.getByText(SELECTION_STEM)).toBeVisible()
    await expect(header).toContainText('10')
    await expect(footerButton(page, 'Verificar resposta')).toBeDisabled()
    await capture(page, testInfo, 'vv-02-unselected')

    await page.getByRole('radio', { name: WRONG_OPTION }).click()
    await capture(page, testInfo, 'vv-02-selected')

    await expectNextState(page, {
      continuationPosition: SELECTION_POSITION,
      livesCount: 9,
      incorrectQuestionPositions: [SELECTION_POSITION],
    })
    const mistake = waitForWrite(page, 'POST', '/incorrect-answers')
    await footerButton(page, 'Verificar resposta').click()

    expect((await mistake).request().postDataJSON()).toEqual({
      questionPosition: SELECTION_POSITION,
    })
    await expect(page.getByText('Incorreta · a nave perdeu 1 de energia')).toBeVisible()
    await expect(header).toContainText('9')
    await expect(footerButton(page, 'Verificar resposta')).toBeDisabled()
    await capture(page, testInfo, 'vv-03-wrong')

    await page.getByRole('radio', { name: RIGHT_OPTION }).first().click()
    await capture(page, testInfo, 'vv-03-new-choice')

    await expectNextState(page, {
      continuationPosition: CHECKBOX_POSITION,
      livesCount: 9,
      approvedAnswers: [{ questionPosition: SELECTION_POSITION, answer: RIGHT_OPTION }],
    })
    const approval = waitForWrite(page, 'POST', '/approved-answers')
    await footerButton(page, 'Verificar resposta').click()

    expect((await approval).request().postDataJSON()).toEqual({
      questionPosition: SELECTION_POSITION,
      answer: RIGHT_OPTION,
    })
    await expect(page.getByRole('contentinfo')).toContainText('Resposta correta!')
    await capture(page, testInfo, 'vv-04-right')

    await footerButton(page, 'Continuar').click()
    await expect(page.getByText(CHECKBOX_STEM)).toBeVisible()

    await page.getByRole('checkbox', { name: 'verdadeiro' }).click()
    await expectNextState(page, {
      continuationPosition: CHECKBOX_POSITION,
      livesCount: 8,
    })
    await footerButton(page, 'Verificar resposta').click()
    await expect(page.getByRole('contentinfo')).toContainText('Resposta incorreta')
    await expect(header).toContainText('8')
    await footerButton(page, 'Tentar novamente').click()

    await page.getByRole('checkbox', { name: '42', exact: true }).click()
    await expectNextState(page, {
      continuationPosition: BLOCKS_COUNT,
      livesCount: 8,
    })
    await footerButton(page, 'Verificar resposta').click()
    await expect(page.getByRole('contentinfo')).toContainText('Resposta correta!')

    const completion = waitForWrite(page, 'POST', '/completion')
    await footerButton(page, 'Continuar').click()
    await completion

    await expect(page).toHaveURL(/\/rewarding\/star$/)
    await expect(page.getByText('Bora!')).toHaveCount(0)
  })

  test('resumes with the approved answer in the history', async ({
    page,
    context,
  }, testInfo) => {
    await registerLessonScenario(page, context, 'resume', {
      continuationPosition: CHECKBOX_POSITION,
      livesCount: 9,
      approvedAnswers: [{ questionPosition: SELECTION_POSITION, answer: RIGHT_OPTION }],
    })

    await page.goto(LESSON_PATH)

    await expect(page.getByText('Você respondeu')).toBeAttached()
    await expect(page.getByText('Resposta aprovada')).toBeAttached()
    await expect(page.getByText(CHECKBOX_STEM)).toBeInViewport()

    await page.getByText('Você respondeu').evaluate((label) => {
      // The sticky title covers the top of the scroll area.
      label.style.scrollMarginTop = '120px'
      label.scrollIntoView({ block: 'start' })
    })
    await capture(page, testInfo, 'vv-05-history')
  })

  test('restarts the story when the energy is over', async ({
    page,
    context,
  }, testInfo) => {
    await registerLessonScenario(page, context, 'restart', {
      continuationPosition: SELECTION_POSITION,
      livesCount: 0,
    })

    await page.goto(LESSON_PATH)

    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Puxa, a nave ficou sem energia!')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeVisible()
    await capture(page, testInfo, 'vv-06-energy')

    await expectNextState(page, {})
    const removal = waitForWrite(page, 'DELETE', '')
    await dialog.getByRole('button', { name: 'Recomeçar história' }).click()
    await removal

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('main')).toBeFocused()
    await expect(page.getByText(FIRST_TEXT)).toBeVisible()
    await expect(page.getByRole('banner')).toContainText('10')
    await expect(page.getByText(`0 de ${BLOCKS_COUNT}`)).toBeVisible()
  })

  test('restarts the story from the header only after the confirmation', async ({
    page,
    context,
  }, testInfo) => {
    await registerLessonScenario(page, context, 'header-restart', {
      continuationPosition: SELECTION_POSITION,
      livesCount: 6,
    })
    const removals: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'DELETE') removals.push(request.url())
    })

    await page.goto(LESSON_PATH)

    const header = page.getByRole('banner')
    await expect(page.getByText(SELECTION_STEM)).toBeVisible()
    await expect(header).toContainText('6')

    await header.getByRole('button', { name: 'Recomeçar história' }).click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText('Recomeçar história?')
    await capture(page, testInfo, 'header-restart-confirmation')

    await dialog.getByRole('button', { name: 'Cancelar' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(header).toContainText('6')
    await expect(page.getByText(SELECTION_STEM)).toBeVisible()
    expect(removals.filter((url) => url.includes(ATTEMPT_PATH))).toEqual([])

    await expectNextState(page, {})
    const removal = waitForWrite(page, 'DELETE', '')
    await header.getByRole('button', { name: 'Recomeçar história' }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Recomeçar', exact: true })
      .click()
    await removal

    await expect(page.getByText(FIRST_TEXT)).toBeVisible()
    await expect(header).toContainText('10')
    await expect(page.getByText(`0 de ${BLOCKS_COUNT}`)).toBeVisible()

    // The first block starts right under the title, not at the bottom of the empty page.
    const title = await page.getByRole('heading', { name: STAR_NAME }).boundingBox()
    const block = await page.getByText(FIRST_TEXT).boundingBox()
    expect(block?.y).toBeLessThan((title?.y ?? 0) + (title?.height ?? 0) + 160)
  })

  test('leaves from the energy dialog and from the header without removing the attempt', async ({
    page,
    context,
    browserErrors,
  }) => {
    // `/space` redirects, which can raise a Next dev error unrelated to this journey.
    browserErrors.allow(/Failed to execute 'measure' on 'Performance'/)
    const removals: string[] = []
    page.on('request', (request) => {
      if (request.method() === 'DELETE') removals.push(request.url())
    })
    await registerLessonScenario(page, context, 'leave-dialog', {
      continuationPosition: SELECTION_POSITION,
      livesCount: 0,
    })

    await page.goto(LESSON_PATH)
    await page.getByRole('dialog').getByRole('button', { name: 'Sair' }).click()

    await expectLoadedMap(page)

    await expectNextState(page, {})
    await page.goto(LESSON_PATH)
    await page.getByRole('button', { name: 'Sair da história' }).click()

    await expectLoadedMap(page)
    expect(removals.filter((url) => url.includes(ATTEMPT_PATH))).toEqual([])
  })

  test('starts the lesson from the star on the map', async ({ page, context }) => {
    await registerLessonScenario(page, context, 'from-map')
    // `/space` redirects, which can raise a Next dev error unrelated to this journey.
    await page.goto(`/space/${GALAXY_SLUG}`)

    await mapStar(page).hover()
    await page.getByRole('button', { name: 'Começar história' }).click()

    await expect(page).toHaveURL(new RegExp(`${LESSON_PATH}$`))
    await expect(page.getByText(FIRST_TEXT)).toBeVisible()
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

const LOTTIE_BODY = readFileSync(
  '../../packages/studio/public/projects/story/provisional-hangar/lottie.json',
  'utf8',
)
const SCENE_DESCRIPTION =
  'A porta do hangar se abre devagar e revela a nave de exploração diante do céu estrelado.'
const LONG_DESCRIPTION = `${SCENE_DESCRIPTION} ${'Os motores acendem, as luzes piscam e a nave começa a subir diante da tripulação. '.repeat(4)}`
const SCENE_CAPTION = 'Hangar da nave'
const NEXT_CAPTION = 'Partida da nave'
const NEXT_DESCRIPTION = 'A nave deixa o hangar e segue rumo às estrelas.'
const FAILURE_TITLE = 'Não foi possível carregar a animação'
const AFTER_SCENE_TEXT = 'O hangar está aberto.'
const LAST_SCENE_TEXT = 'A exploração está só começando.'
const HIGHLIGHT = 'Conteúdo em destaque'

function makeLottieBlock(fileName: string, description: string, caption: string) {
  return {
    type: 'lottie',
    content: description,
    lottie: { fileName, caption, highlightedBlocksCount: 1 },
  }
}

// The scene at 1 is highlighted at positions 1 and 2; the next one at 4 and 5.
function makeSceneBlocks(description = SCENE_DESCRIPTION) {
  return [
    { type: 'default', content: FIRST_TEXT, picture: 'panda.jpg' },
    makeLottieBlock('hangar.json', description, SCENE_CAPTION),
    { type: 'default', content: AFTER_SCENE_TEXT, picture: 'panda.jpg' },
    { type: 'default', content: LAST_SCENE_TEXT, picture: 'panda.jpg' },
    makeLottieBlock('departure.json', NEXT_DESCRIPTION, NEXT_CAPTION),
    { type: 'default', content: SECOND_TEXT, picture: 'panda.jpg' },
  ]
}

/** Answers the story files of the CDN, which does not exist in the tests. */
async function mockSceneFiles(page: Page) {
  const files = {
    requests: [] as string[],
    failing: new Set<string>(),
    held: null as Promise<void> | null,
  }

  await page.route('**/lotties/story/**', async (route) => {
    const fileName = route.request().url().split('/').pop() ?? ''
    files.requests.push(fileName)
    await files.held
    if (files.failing.has(fileName)) return route.fulfill({ status: 404 })

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: LOTTIE_BODY,
    })
  })

  return files
}

function sceneBox(page: Page, description = SCENE_DESCRIPTION) {
  return page.getByRole('img', { name: description })
}

/**
 * The drawing as comparable text, empty before the player draws. Attribute order, float
 * noise and the ids generated per instance differ between a played and a static frame.
 */
async function drawing(page: Page, description = SCENE_DESCRIPTION) {
  const svg = sceneBox(page, description).locator('svg')
  if ((await svg.count()) === 0) return ''

  return svg.evaluate((root) =>
    Array.from(root.querySelectorAll('*'), (element) => {
      const attributes = Array.from(element.attributes, ({ name, value }) => {
        const stable = value
          .replace(/__lottie_element_\d+/g, '__lottie')
          .replace(/-?\d+\.\d+/g, (number) =>
            String(Math.round(Number(number) * 100) / 100),
          )
        return `${name}=${stable}`
      })
      return `${element.tagName} ${attributes.sort().join(' ')}`
    }).join('\n'),
  )
}

/** Plays the scene to its end: the provisional one lasts three seconds. */
async function playToTheEnd(page: Page, description = SCENE_DESCRIPTION) {
  await expect.poll(() => drawing(page, description)).not.toBe('')
  const start = await drawing(page, description)
  await page.waitForTimeout(3800)
  const end = await drawing(page, description)

  expect(end).not.toBe(start)
  return { start, end }
}

/** The last frame at once: the scene lasts three seconds, so playing it cannot pass. */
async function expectStillAt(page: Page, end: string) {
  await expect.poll(() => drawing(page)).not.toBe('')
  await expect.poll(() => drawing(page), { timeout: 1000 }).toBe(end)
}

/** Waits for the highlight to finish fading in, so measures and captures are final. */
async function expectHighlightShown(page: Page) {
  await expect(page.getByRole('region', { name: HIGHLIGHT })).toHaveCSS('opacity', '1')
}

async function continueTo(page: Page, position: number, blocks: readonly object[]) {
  await expectNextState(page, { continuationPosition: position }, blocks)
  const write = waitForWrite(page, 'PATCH', '/continuation')
  await footerButton(page, 'Continuar').click()

  expect((await write).request().postDataJSON()).toEqual({ position })
}

test.describe('/lesson/[starSlug] with story scenes', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await page.route('**/_next/image**', (route) =>
      route.fulfill({ path: 'public/images/apollo-mendigo.jpg' }),
    )
  })

  test.afterEach(async ({ page }) => {
    await ServerMock(page).reset()
  })

  test('highlights the scene, plays it once and moves it to the history', async ({
    page,
    context,
  }, testInfo) => {
    const blocks = makeSceneBlocks()
    const files = await mockSceneFiles(page)
    await registerLessonScenario(page, context, 'scene', {}, blocks)
    await page.goto(LESSON_PATH)
    const highlight = page.getByRole('region', { name: HIGHLIGHT })
    await expect(page.getByText(FIRST_TEXT)).toBeVisible()
    await expect(highlight).toHaveCount(0)

    await continueTo(page, 1, blocks)
    await expect(highlight.getByText(SCENE_CAPTION)).toBeVisible()
    const { end } = await playToTheEnd(page)

    await continueTo(page, 2, blocks)
    await expect(page.getByText(AFTER_SCENE_TEXT)).toBeVisible()
    await expect(highlight).toBeVisible()
    await expect(sceneBox(page)).toHaveCount(1)
    expect(await drawing(page)).toBe(end)
    await capture(page, testInfo, 'vv-01-highlight')

    await continueTo(page, 3, blocks)
    await expect(highlight).toHaveCount(0)
    await expect(sceneBox(page)).toHaveCount(1)
    await expect(page.getByText(SCENE_CAPTION)).toBeVisible()
    await expectStillAt(page, end)
    await capture(page, testInfo, 'vv-02-history')
    expect(new Set(files.requests)).toEqual(new Set(['hangar.json']))

    // The history keeps the reading order: previous block, scene, next block.
    const before = await page.getByText(FIRST_TEXT).boundingBox()
    const scene = await sceneBox(page).boundingBox()
    const after = await page.getByText(AFTER_SCENE_TEXT).boundingBox()
    expect(scene?.y).toBeGreaterThan(before?.y ?? 0)
    expect(after?.y).toBeGreaterThan(scene?.y ?? 0)
  })

  test('continues before the end and restores the scene after a reload', async ({
    page,
    context,
  }) => {
    const blocks = makeSceneBlocks()
    await mockSceneFiles(page)
    await registerLessonScenario(page, context, 'scene-reload', {}, blocks)
    await page.goto(LESSON_PATH)
    await continueTo(page, 1, blocks)
    await expect.poll(() => drawing(page)).not.toBe('')

    await continueTo(page, 2, blocks)
    const { end } = await playToTheEnd(page)

    await page.reload()
    await expect(page.getByRole('region', { name: HIGHLIGHT })).toBeVisible()
    expect((await playToTheEnd(page)).end).toBe(end)

    await continueTo(page, 3, blocks)
    await page.reload()
    await expect(page.getByRole('region', { name: HIGHLIGHT })).toHaveCount(0)
    await expectStillAt(page, end)
    await page.waitForTimeout(1000)
    expect(await drawing(page)).toBe(end)
  })

  test('shows the last frame without playing when motion is reduced', async ({
    page,
    context,
  }) => {
    const blocks = makeSceneBlocks()
    await mockSceneFiles(page)
    await registerLessonScenario(
      page,
      context,
      'scene-motion',
      { continuationPosition: 1 },
      blocks,
    )
    await page.goto(LESSON_PATH)
    const { end } = await playToTheEnd(page)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()

    await expectStillAt(page, end)
    await page.waitForTimeout(1000)
    expect(await drawing(page)).toBe(end)
  })

  test('keeps reading after a failure and recovers with a retry, without writes', async ({
    page,
    context,
    browserErrors,
  }, testInfo) => {
    browserErrors.allow(/404|lotties\/story/)
    const blocks = makeSceneBlocks()
    const files = await mockSceneFiles(page)
    files.failing.add('hangar.json')
    const writes: string[] = []
    page.on('request', (request) => {
      if (request.url().includes(ATTEMPT_PATH) && request.method() !== 'GET')
        writes.push(request.method())
    })
    await registerLessonScenario(
      page,
      context,
      'scene-failure',
      { continuationPosition: 1 },
      blocks,
    )
    await page.goto(LESSON_PATH)
    const failure = page.getByRole('group').filter({ hasText: FAILURE_TITLE })
    await expect(failure).toContainText(SCENE_DESCRIPTION)
    await expectHighlightShown(page)
    await expect(page.getByText(SCENE_CAPTION)).toBeVisible()
    await expect(page.getByRole('banner')).toContainText('10')
    await capture(page, testInfo, 'vv-04-highlight-failure')

    await failure.getByRole('button', { name: 'Tentar novamente' }).click()
    await expect.poll(() => files.requests.length).toBeGreaterThan(1)
    await expect(failure).toBeVisible()
    expect(writes).toEqual([])

    await continueTo(page, 2, blocks)
    const requestsInHighlight = files.requests.length
    await continueTo(page, 3, blocks)
    await expect.poll(() => files.requests.length).toBe(requestsInHighlight + 1)
    await expect(failure).toBeVisible()
    await capture(page, testInfo, 'vv-05-history-failure')

    await continueTo(page, 4, blocks)
    const highlight = page.getByRole('region', { name: HIGHLIGHT })
    await expect(highlight.getByRole('img', { name: NEXT_DESCRIPTION })).toBeVisible()
    await expect(highlight.getByText(SCENE_CAPTION)).toHaveCount(0)
    await playToTheEnd(page, NEXT_DESCRIPTION)
    files.failing.clear()
    const requestsBeforeRetry = files.requests.length
    const writesBeforeRetry = writes.length
    await failure.getByRole('button', { name: 'Tentar novamente' }).click()

    await expect(sceneBox(page).locator('svg')).toBeVisible()
    await expect(sceneBox(page)).toBeFocused()
    await expect(failure).toHaveCount(0)
    expect(files.requests.slice(requestsBeforeRetry)).toEqual(['hangar.json'])
    expect(writes.length).toBe(writesBeforeRetry)
    await expect(page.getByRole('banner')).toContainText('10')
  })

  test('keeps the empty box busy while the scene loads', async ({
    page,
    context,
  }, testInfo) => {
    const blocks = makeSceneBlocks()
    const files = await mockSceneFiles(page)
    let release = () => {}
    files.held = new Promise<void>((resolve) => {
      release = resolve
    })
    await registerLessonScenario(
      page,
      context,
      'scene-loading',
      { continuationPosition: 1 },
      blocks,
    )
    await page.goto(LESSON_PATH)

    await expect(sceneBox(page)).toHaveAttribute('aria-busy', 'true')
    await expectHighlightShown(page)
    await expect(page.getByText(SCENE_CAPTION)).toBeVisible()
    const loadingBox = await sceneBox(page).boundingBox()
    await capture(page, testInfo, 'vv-03-loading')
    await expect.poll(() => sceneBox(page).boundingBox()).toEqual(loadingBox)

    release()
    await expect(sceneBox(page).locator('svg')).toBeVisible()
    await expect(sceneBox(page)).not.toHaveAttribute('aria-busy', 'true')
    expect(await sceneBox(page).boundingBox()).toEqual(loadingBox)
  })

  test('scrolls a long description by keyboard on mobile with the button in view', async ({
    page,
    context,
    browserErrors,
  }, testInfo) => {
    browserErrors.allow(/404|lotties\/story/)
    await page.setViewportSize(MOBILE)
    const blocks = makeSceneBlocks(LONG_DESCRIPTION)
    const files = await mockSceneFiles(page)
    files.failing.add('hangar.json')
    await registerLessonScenario(
      page,
      context,
      'scene-long',
      { continuationPosition: 1 },
      blocks,
    )
    await page.goto(LESSON_PATH)
    const failure = page.getByRole('group').filter({ hasText: FAILURE_TITLE })
    const description = failure.locator('p[tabindex="0"]')
    const retry = failure.getByRole('button', { name: 'Tentar novamente' })
    await expect(description).toBeVisible()
    await expectHighlightShown(page)
    await capture(page, testInfo, 'vv-04-highlight-failure-long')
    await page.setViewportSize(MOBILE)

    await expect(description).toHaveClass(/mask-image/)
    await description.focus()
    await page.keyboard.press('End')
    await expect
      .poll(() => description.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0)
    await expect(description).not.toHaveClass(/mask-image/)

    const button = await retry.boundingBox()
    const group = await failure.boundingBox()
    expect(button?.height).toBeGreaterThanOrEqual(44)
    expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThanOrEqual(
      (group?.y ?? 0) + (group?.height ?? 0),
    )
    await expect(retry).toBeInViewport({ ratio: 1 })

    files.failing.clear()
    await retry.click()
    await playToTheEnd(page, LONG_DESCRIPTION)
  })

  test('shrinks the highlighted box keeping its ratio on smaller windows', async ({
    page,
    context,
  }) => {
    const blocks = makeSceneBlocks()
    await mockSceneFiles(page)
    await registerLessonScenario(
      page,
      context,
      'scene-window',
      { continuationPosition: 1 },
      blocks,
    )
    await page.goto(LESSON_PATH)
    await expect(sceneBox(page).locator('svg')).toBeVisible()
    await expectHighlightShown(page)

    for (const viewport of [
      { width: 1024, height: 768 },
      { width: 1280, height: 720 },
    ]) {
      await page.setViewportSize(viewport)

      await expect
        .poll(async () => {
          const box = await sceneBox(page).boundingBox()
          return Math.abs((box?.width ?? 0) / (box?.height ?? 1) - 752 / 441)
        })
        .toBeLessThan(0.02)
      await expect(sceneBox(page)).toBeInViewport({ ratio: 1 })
      await expect(page.getByText(SCENE_CAPTION)).toBeInViewport({ ratio: 1 })
      const caption = await page.getByText(SCENE_CAPTION).boundingBox()
      const footer = await page.getByRole('contentinfo').boundingBox()
      expect((caption?.y ?? 0) + (caption?.height ?? 0)).toBeLessThanOrEqual(
        footer?.y ?? 0,
      )
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    }
  })

  test('fades the top of the history beside the scene only while it is scrolled', async ({
    page,
    context,
  }, testInfo) => {
    const [first, scene] = makeSceneBlocks()
    const blocks = [...Array.from({ length: 8 }, () => first), scene]
    await mockSceneFiles(page)
    await registerLessonScenario(
      page,
      context,
      'scene-scrolled',
      { continuationPosition: 8 },
      blocks,
    )
    await page.goto(LESSON_PATH)
    const fade = page.locator('main div[aria-hidden="true"][class*="bg-gradient-to-b"]')
    await expect(sceneBox(page).locator('svg')).toBeVisible()
    await expect(fade).toHaveCount(1)
    await expectHighlightShown(page)
    await capture(page, testInfo, 'vv-01-highlight-scrolled')
    await page.setViewportSize(DESKTOP)

    await page.getByText(FIRST_TEXT).first().scrollIntoViewIfNeeded()

    await expect(fade).toHaveCount(0)
  })

  test('runs a view transition as the scene enters and leaves the highlight', async ({
    page,
    context,
  }) => {
    const blocks = makeSceneBlocks()
    await mockSceneFiles(page)
    await registerLessonScenario(page, context, 'scene-transition', {}, blocks)
    await page.addInitScript(() => {
      const seen = new Set<string>()
      Object.assign(window, { seenTransitions: seen })
      const watch = () => {
        for (const animation of document.getAnimations()) {
          const effect = animation.effect as KeyframeEffect
          if (effect.pseudoElement?.includes('story-scene')) {
            const { animationName } = animation as CSSAnimation
            seen.add(`${effect.pseudoElement} ${effect.getTiming().duration}`)
            seen.add(`${effect.pseudoElement} ${animationName}`)
          }
        }
        requestAnimationFrame(watch)
      }
      requestAnimationFrame(watch)
    })
    await page.goto(LESSON_PATH)
    const seen = () =>
      page.evaluate(() =>
        Array.from(
          (window as unknown as { seenTransitions: Set<string> }).seenTransitions,
        ),
      )

    await continueTo(page, 1, blocks)
    await expect.poll(seen).toContain('::view-transition-new(story-scene-1) 600')

    await expect
      .poll(seen)
      .toContain('::view-transition-new(story-scene-1) story-scene-enter')

    await continueTo(page, 2, blocks)
    await continueTo(page, 3, blocks)
    await expect.poll(seen).toContain('::view-transition-group(story-scene-1) 600')
  })
})
