import { readFileSync } from 'node:fs'
import type { BrowserContext, Locator, Page, Request, TestInfo } from '@playwright/test'
import { expect, test } from '@/app/tests/shared/fixtures/BrowserErrorsFixture'

import { AccountsFaker } from '../../../../../packages/core/src/auth/domain/entities/fakers'
import {
  PlanetsFaker,
  StarsFaker,
} from '../../../../../packages/core/src/space/domain/entities/fakers'
import { UsersFaker } from '../../../../../packages/core/src/profile/domain/entities/fakers'
import { ServerMock } from '@/app/tests/shared/mocks/ServerMock'
import type { ServerMockRoute } from '@/app/tests/shared/types/ServerMockRoute'

const USER_ID = '00000000-0000-4000-8000-000000000601'
const PLANET_ID = '00000000-0000-4000-8000-000000000602'
const STAR_ID = '00000000-0000-4000-8000-000000000603'
const GALAXY_ID = '00000000-0000-4000-8000-000000000604'
const GALAXY_SLUG = 'logica-de-programacao'
const STAR_SLUG = 'blocos-de-programacao'
const LESSON_PATH = `/lesson/${STAR_SLUG}`
const ATTEMPT_PATH = `/lesson/attempts/star/${STAR_ID}`
const DESKTOP = { width: 1440, height: 900 }
const MOBILE = { width: 390, height: 844 }
const VIEWPORTS = [
  ['desktop', DESKTOP],
  ['mobile', MOBILE],
] as const

const INTRO_TEXT = 'A nave precisa de um programa para calcular o combustível.'
const EXAMPLE_TEXT =
  'A nave guarda o nível de combustível em uma variável e depois mostra o valor.'
const RUNNABLE_TEXT = 'O programa soma o combustível com a reserva e mostra o total.'
const ASSEMBLY_STEM =
  'O painel precisa do combustível total. Complete o programa e mostre o valor.'
const EXECUTION_STEM = 'A decolagem vai gastar *30* de combustível. Mostre quanto sobra.'
const PROGRAM_ERROR_FEEDBACK = 'O programa parou com um erro. Veja o bloco marcado.'
const SCENE_DESCRIPTION = 'Painel da nave que acende e mostra o valor do programa.'
const SCENE_CAPTION = 'Painel da nave'
const HANGAR_DESCRIPTION = 'Hangar onde a nave se prepara para a viagem.'
const HANGAR_CAPTION = 'Hangar da nave'
const LOOSE_MESSAGE = 'Encaixe os blocos soltos na sequência principal antes de verificar'
const SAVE_MESSAGE = 'Não foi possível salvar seu progresso'
const TECHNICAL_MESSAGE = 'Não foi possível verificar. A nave não perdeu energia.'
const WAITING_MESSAGE = 'A verificação aguarda a cena. A nave não perdeu energia.'
const STEPS_MESSAGE = 'O programa repetiu passos demais e foi interrompido'
const TECHNICAL_MARKER = 'FALHA_TECNICA'

type Block = {
  id: string
  type: string
  fields?: Record<string, unknown>
  inputs?: Record<string, Block>
  statements?: Record<string, Block[]>
  isLocked?: boolean
  lockedFields?: string[]
}

const num = (id: string, value: number): Block => ({
  id,
  type: 'number',
  fields: { value },
})
const getVar = (id: string, name: string): Block => ({
  id,
  type: 'get-variable',
  fields: { name },
})
const createVar = (id: string, name: string, value?: Block): Block => ({
  id,
  type: 'create-variable',
  fields: { name },
  ...(value ? { inputs: { value } } : {}),
})
const show = (id: string, value?: Block): Block => ({
  id,
  type: 'show-value',
  ...(value ? { inputs: { value } } : {}),
})
const showText = (id: string, text: string): Block => ({
  id,
  type: 'show-text',
  fields: { text },
})
const subtract = (id: string, a: Block, b: Block): Block => ({
  id,
  type: 'calculate',
  fields: { operator: '-' },
  inputs: { a, b },
})
const assembly = (...stacks: Block[][]) => ({ stacks })

const FUEL = createVar('create-fuel', 'combustivel', num('fuel-value', 75))
const RESERVE = createVar('create-reserve', 'reserva', num('reserve-value', 25.5))
const TOTAL = createVar('create-total', 'total', {
  id: 'sum',
  type: 'calculate',
  fields: { operator: '+' },
  inputs: {
    a: getVar('get-fuel', 'combustivel'),
    b: getVar('get-reserve', 'reserva'),
  },
})
const SHOW_TOTAL = show('show-total', getVar('get-total', 'total'))

const ASSEMBLY_INITIAL = assembly([
  { ...FUEL, isLocked: true },
  { ...RESERVE, isLocked: true },
])
const ASSEMBLY_SOLUTION = assembly([FUEL, RESERVE, TOTAL, SHOW_TOTAL])
const EXECUTION_INITIAL = assembly([{ ...FUEL, isLocked: true }])
const EXECUTION_SOLUTION = assembly([
  FUEL,
  show(
    'show-rest',
    subtract('rest', getVar('get-rest', 'combustivel'), num('spent', 30)),
  ),
])
const EXECUTION_WRONG = assembly([FUEL, show('show-wrong', num('wrong', 10))])

type Activity = {
  allowedBlocks: { type: string; maxCount?: number }[]
  initialAssembly: object
}

const ASSEMBLY_ACTIVITY: Activity = {
  allowedBlocks: [
    { type: 'show-value', maxCount: 1 },
    { type: 'create-variable', maxCount: 3 },
    { type: 'get-variable' },
    { type: 'number', maxCount: 2 },
    { type: 'calculate', maxCount: 1 },
  ],
  initialAssembly: ASSEMBLY_INITIAL,
}

const EXECUTION_ACTIVITY: Activity = {
  allowedBlocks: [
    { type: 'show-value', maxCount: 2 },
    { type: 'show-text' },
    { type: 'create-variable', maxCount: 1 },
    { type: 'get-variable' },
    { type: 'number' },
    { type: 'calculate' },
    { type: 'boolean' },
    { type: 'while' },
  ],
  initialAssembly: EXECUTION_INITIAL,
}

const BLOCK_TYPES = [
  'show-text',
  'show-value',
  'read-input',
  'text',
  'join-texts',
  'text-length',
  'char-at',
  'create-variable',
  'set-variable',
  'change-variable',
  'get-variable',
  'number',
  'calculate',
  'remainder',
  'round',
  'compare',
  'combine-conditions',
  'negate',
  'boolean',
  'if',
  'if-else',
  'repeat-times',
  'while',
  'create-list',
  'get-list-item',
  'add-list-item',
  'set-list-item',
  'list-length',
]

function makeQuestions(
  assemblyActivity: Activity = ASSEMBLY_ACTIVITY,
  executionActivity: Activity = EXECUTION_ACTIVITY,
) {
  return [
    {
      id: '00000000-0000-4000-8000-000000000611',
      type: 'block-assembly',
      stem: ASSEMBLY_STEM,
      picture: 'panda.jpg',
      activity: assemblyActivity,
      acceptedAssemblies: [ASSEMBLY_SOLUTION],
      scene: {
        kind: 'image',
        file: 'hangar.jpg',
        description: HANGAR_DESCRIPTION,
        caption: HANGAR_CAPTION,
        reactions: [],
      },
      feedback: {
        approved: 'Você guardou a soma em *total* e mostrou o valor no painel.',
        incorrect: 'Confira se *total* recebe a soma e se o programa mostra *total*.',
      },
    },
    {
      id: '00000000-0000-4000-8000-000000000612',
      type: 'block-execution',
      stem: EXECUTION_STEM,
      picture: 'panda.jpg',
      activity: executionActivity,
      inputs: [],
      acceptedOutputs: [['45']],
      scene: {
        kind: 'lottie',
        file: 'provisional-ship-panel.json',
        description: SCENE_DESCRIPTION,
        caption: SCENE_CAPTION,
        reactions: [{ when: 'any-output', segment: [1, 30], showValue: true }],
      },
      feedback: {
        approved: 'O painel mostra *45*.',
        incorrect: 'O painel precisa mostrar o combustível que sobra.',
        programError: PROGRAM_ERROR_FEEDBACK,
      },
    },
  ]
}

const TEXT_BLOCKS = [
  { type: 'default', content: INTRO_TEXT, picture: 'panda.jpg' },
  {
    type: 'blocks',
    content: EXAMPLE_TEXT,
    blocks: {
      assembly: assembly([FUEL, show('show-fuel', getVar('get-fuel', 'combustivel'))]),
      isRunnable: false,
    },
  },
  {
    type: 'blocks',
    content: RUNNABLE_TEXT,
    blocks: { assembly: ASSEMBLY_SOLUTION, isRunnable: true },
  },
]

// Positions 0 to 2 are texts, 3 the assembly question and 4 the execution one.
const EXAMPLE_POSITION = 1
const RUNNABLE_POSITION = 2
const ASSEMBLY_POSITION = 3
const EXECUTION_POSITION = 4

type Scenario = {
  position: number
  livesCount?: number
  approvedAnswers?: { questionPosition: number; answer: unknown }[]
  blockDrafts?: { questionPosition: number; assembly: object }[]
  questions?: object[]
}

const APPROVED_ASSEMBLY = {
  questionPosition: ASSEMBLY_POSITION,
  answer: { assembly: ASSEMBLY_SOLUTION },
}

function makeAttempt({
  position,
  livesCount = 10,
  approvedAnswers = [],
  blockDrafts = [],
}: Scenario) {
  return {
    id: '00000000-0000-4000-8000-000000000605',
    userId: USER_ID,
    starId: STAR_ID,
    continuationPosition: position,
    livesCount,
    approvedAnswers,
    incorrectQuestionPositions: [],
    blockDrafts,
    version: 0,
  }
}

function createRoutes(scenario: Scenario): ServerMockRoute[] {
  const account = AccountsFaker.fakeDto({
    id: USER_ID,
    name: 'Explorador dos blocos',
    email: 'explorador-dos-blocos@stardust.dev',
    isAuthenticated: true,
  })
  const user = UsersFaker.fakeDto({
    id: USER_ID,
    name: account.name,
    email: account.email,
    slug: 'explorador-dos-blocos',
    completedStarsIds: [],
    openedPlanetsIds: [PLANET_ID],
    hasCompletedSpace: false,
    lastWeekRankingPosition: null,
  })
  const star = StarsFaker.fakeDto({
    id: STAR_ID,
    slug: STAR_SLUG,
    name: 'Blocos de programação',
    number: 1,
    isChallenge: false,
  })
  const planet = PlanetsFaker.fakeDto({
    id: PLANET_ID,
    name: 'Trívia',
    position: 1,
    image: 'planet-image.png',
    stars: [star],
  })
  const attempt = makeAttempt(scenario)
  const get = (path: string, body: unknown): ServerMockRoute => ({
    method: 'GET',
    path,
    status: 200,
    body,
  })

  return [
    get('/auth/account', account),
    get(`/profile/users/id/${USER_ID}`, user),
    get('/profile/achievements', []),
    get('/reporting/feedback/mine/unread-count', { count: 0 }),
    {
      method: 'POST',
      path: `/profile/achievements/${USER_ID}/observe`,
      status: 200,
      body: [],
    },
    get('/space/galaxies/current', {
      galaxy: { id: GALAXY_ID, slug: GALAXY_SLUG, name: 'Lógica de Programação' },
      isFirstGalaxy: true,
      hasGalaxyChoice: false,
    }),
    get(`/space/galaxies/${GALAXY_SLUG}/planets`, [planet]),
    get(`/space/stars/slug/${STAR_SLUG}`, star),
    get(`/lesson/questions/star/${STAR_ID}`, scenario.questions ?? makeQuestions()),
    get(`/lesson/text-blocks/star/${STAR_ID}`, TEXT_BLOCKS),
    get(ATTEMPT_PATH, attempt),
    { method: 'PATCH', path: `${ATTEMPT_PATH}/continuation`, status: 200, body: attempt },
    ...['incorrect-answers', 'approved-answers'].map(
      (path): ServerMockRoute => ({
        method: 'POST',
        path: `${ATTEMPT_PATH}/${path}`,
        status: 200,
        body: attempt,
      }),
    ),
    ...[ASSEMBLY_POSITION, EXECUTION_POSITION].map(
      (position): ServerMockRoute => ({
        method: 'PUT',
        path: `${ATTEMPT_PATH}/block-drafts/${position}`,
        status: 204,
      }),
    ),
  ]
}

/** The mock is stateless: registering again answers with the state the writes produce. */
async function expectState(page: Page, scenario: Scenario) {
  await ServerMock(page).register(createRoutes(scenario))
}

type Write = { method: string; path: string; body: any }

function recordWrites(page: Page) {
  const writes: Write[] = []
  page.on('request', (request: Request) => {
    const [, path] = request.url().split(ATTEMPT_PATH)
    if (path === undefined || request.method() === 'GET') return
    if (request.method() === 'OPTIONS') return

    writes.push({
      method: request.method(),
      path,
      body: request.postDataJSON(),
    })
  })

  return writes
}

/** Answers the scene file of the CDN, which does not exist in the tests. */
async function mockSceneFile(page: Page) {
  const scene = { requests: 0, isFailing: false }
  const body = readFileSync(
    '../../packages/studio/public/projects/story/provisional-ship-panel/lottie.json',
    'utf8',
  )

  await page.route('**/images/story/**', (route) =>
    route.fulfill({ path: 'public/images/apollo-mendigo.jpg' }),
  )
  await page.route('**/lotties/story/**', async (route) => {
    scene.requests += 1
    if (scene.isFailing) return route.fulfill({ status: 404 })

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body,
    })
  })

  return scene
}

// The Web caches the session for a minute by token, so each scenario has its own.
let tokens = 0

async function openLesson(page: Page, context: BrowserContext, scenario: Scenario) {
  tokens += 1
  await context.clearCookies()
  await context.addCookies([
    {
      name: '@stardust:access-token',
      value: `block-lesson-token-${tokens}-${Date.now()}`,
      domain: '127.0.0.1',
      path: '/',
    },
  ])
  await ServerMock(page).reset()
  await expectState(page, scenario)
  await page.goto(LESSON_PATH)
  // The editor is a lazy chunk: the dev server compiles it on first use.
  await expect(page.getByTestId('blockly-canvas').last()).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.getByTestId('page transition')).toHaveCount(0)
  await expect(
    page.getByTestId('blockly-canvas').last().locator('.blocklyBlock').first(),
  ).toBeVisible()
}

function workspace(page: Page) {
  return page.locator('[data-block-workspace]').last()
}

function block(scope: Locator, id: string) {
  return scope.locator(`.blocklyBlock[data-id="${id}"]`)
}

function button(scope: Locator | Page, name: string) {
  return scope.getByRole('button', { name, exact: true })
}

function footerButton(page: Page, name: string) {
  return button(page.getByRole('contentinfo'), name)
}

/** The text a block shows, which Blockly writes with non breaking spaces. */
async function shownText(scope: Locator) {
  return (await scope.textContent())?.replace(/\u00a0/g, ' ') ?? ''
}

async function waitForStill(page: Page) {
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

/** Whether the whole element is within the area that scrolls it. */
async function isShown(element: Locator, area: Locator) {
  const [box, frame] = [await element.boundingBox(), await area.boundingBox()]
  if (!box || !frame) return false

  return box.y + box.height <= frame.y + frame.height
}

/** How small each visible Blockly canvas is drawn, the bank's own apart. */
async function getScales(page: Page) {
  const scales = await page
    .locator('.blocklyBlockCanvas:visible')
    .evaluateAll((canvases) =>
      canvases.map((canvas) => {
        const name = canvas.closest('.blocklyFlyout') ? 'bank' : 'canvas'
        const scale = canvas.getAttribute('transform')?.match(/scale\(([\d.]+)/)?.[1]

        return ` ${name}=${Number(scale ?? 1).toFixed(2)}`
      }),
    )

  return scales.join('')
}

/** A capture of the current state, for the comparison with its design frame. */
async function capture(
  page: Page,
  testInfo: TestInfo,
  name: string,
  target = workspace(page),
) {
  if (!process.env.CAPTURE_STORY_SCREENSHOTS) return

  const device = (page.viewportSize()?.width ?? 0) < 1024 ? 'mobile' : 'desktop'
  await target.evaluate((element) => element.scrollIntoView({ block: 'center' }))
  await waitForStill(page)
  const path = testInfo.outputPath(`${name}-${device}.png`)
  await page.screenshot({ path, animations: 'disabled' })
  console.log(`capture ${path}${await getScales(page)}`)
}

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

function status(page: Page, message: string) {
  return workspace(page).getByRole('status').filter({ hasText: message })
}

function output(page: Page) {
  return workspace(page).getByRole('region', { name: 'Saída' })
}

function energy(page: Page) {
  return page.getByRole('banner')
}

function drawing(page: Page) {
  return page
    .getByRole('img', { name: SCENE_DESCRIPTION })
    .locator('svg')
    .evaluate((root) => root.innerHTML)
}

/** Types in the field of a block and closes its editor. */
async function writeField(page: Page, id: string, from: string, to: string) {
  const field = block(workspace(page), id)
    .locator('.blocklyEditableField')
    .filter({ hasText: from })
    .last()
  await field.click()
  const editor = page.locator('.blocklyHtmlInput')
  await editor.fill(to)
  await editor.press('Enter')
}

function draftsOf(writes: Write[]) {
  return writes.filter(({ method }) => method === 'PUT')
}

function otherWritesOf(writes: Write[]) {
  return writes.filter(({ method }) => method !== 'PUT')
}

// An approved answer moves the attempt to the next position.
const APPROVED_STATE: Scenario = {
  position: EXECUTION_POSITION,
  approvedAnswers: [APPROVED_ASSEMBLY],
}

function assemblyState(assemblyDraft?: object): Scenario {
  return {
    position: ASSEMBLY_POSITION,
    blockDrafts: assemblyDraft
      ? [{ questionPosition: ASSEMBLY_POSITION, assembly: assemblyDraft }]
      : [],
  }
}

function executionState(executionDraft?: object): Scenario {
  return {
    position: EXECUTION_POSITION,
    approvedAnswers: [APPROVED_ASSEMBLY],
    blockDrafts: executionDraft
      ? [{ questionPosition: EXECUTION_POSITION, assembly: executionDraft }]
      : [],
  }
}

const LOOP_PROGRAM = assembly([
  {
    id: 'loop',
    type: 'while',
    inputs: {
      condition: { id: 'yes', type: 'boolean', fields: { value: true } },
    },
    statements: { body: [showText('in-loop', 'a')] },
  },
])
const BROKEN_PROGRAM = assembly([show('show-missing', getVar('get-missing', 'total'))])

for (const [device, viewport] of VIEWPORTS) {
  test.describe(`/lesson/[starSlug] with programming blocks on ${device}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(viewport)
      await mockSceneFile(page)
    })

    test('shows the examples and runs one without writing', async ({
      page,
      context,
    }, testInfo) => {
      const writes = recordWrites(page)
      await openLesson(page, context, { position: RUNNABLE_POSITION })
      const examples = page.locator('[data-block-workspace][data-kind="example"]')
      await expect(examples).toHaveCount(2)
      await capture(page, testInfo, 'vv-01-example-assembly', examples.first())
      await capture(page, testInfo, 'vv-01-example-before-run', examples.last())
      await expect(button(examples.first(), 'Executar')).toHaveCount(0)
      await expect(button(examples.last(), 'Verificar resposta')).toHaveCount(0)
      await expect(button(page, 'Restaurar montagem inicial')).toHaveCount(0)
      await expect(output(page)).toContainText('Sem saída')

      await button(examples.last(), 'Executar').click()

      await expect(output(page)).toContainText('100.5')
      await expect(button(examples.last(), 'Executar')).toBeEnabled()
      await expect(footerButton(page, 'Continuar')).toBeEnabled()
      await capture(page, testInfo, 'vv-01-example-run', examples.last())
      expect(writes).toEqual([])
    })

    test('approves an assembly and keeps it in the history', async ({
      page,
      context,
    }, testInfo) => {
      const misplaced = assembly([FUEL, RESERVE, SHOW_TOTAL, TOTAL])
      await openLesson(page, context, assemblyState(misplaced))
      await expectState(page, { ...assemblyState(misplaced), livesCount: 9 })
      await button(workspace(page), 'Verificar resposta').click()
      await expect(status(page, 'Resposta incorreta')).toBeVisible()
      await expect(energy(page)).toContainText('9')
      await capture(page, testInfo, 'vv-04-assembly-rejected')

      const writes = recordWrites(page)
      await openLesson(page, context, assemblyState(ASSEMBLY_SOLUTION))
      await expect(footerButton(page, 'Continuar')).toBeDisabled()
      await expect(page.getByRole('img', { name: HANGAR_DESCRIPTION })).toBeVisible()
      await capture(page, testInfo, 'vv-02-assembly')
      await expectState(page, APPROVED_STATE)

      await button(workspace(page), 'Verificar resposta').click()

      await expect(status(page, 'Resposta aprovada')).toBeVisible()
      await expect(page.getByRole('contentinfo')).toContainText('Resposta correta!')
      await expect(page.getByRole('contentinfo')).toContainText('mostrou o valor')
      await expect(page.getByRole('contentinfo')).toContainText('soma em total e')
      await expect(button(workspace(page), 'Verificar resposta')).toBeDisabled()
      await expect(button(workspace(page), 'Restaurar montagem inicial')).toBeDisabled()
      await expect(workspace(page).locator('.blocklyFlyout:visible')).toHaveCount(0)
      await expect(workspace(page).locator('.blocklyToolbox')).toHaveCount(0)
      await capture(page, testInfo, 'vv-04-assembly-approved')
      await expect.poll(() => otherWritesOf(writes).length).toBe(1)
      expect(otherWritesOf(writes)[0]).toMatchObject({
        method: 'POST',
        path: '/approved-answers',
        body: { questionPosition: ASSEMBLY_POSITION },
      })
      expect(otherWritesOf(writes)[0].body.answer.assembly.stacks[0]).toHaveLength(4)

      await footerButton(page, 'Continuar').click()

      const history = page.locator('[data-block-workspace][data-kind="history"]')
      await expect(history).toHaveCount(1)
      // Blockly adds its own live region to the workspace, so match the header one by text.
      await expect(
        history.getByRole('status').filter({ hasText: 'Resposta aprovada' }),
      ).toBeVisible()
      // The fields of a read only block are exposed as buttons by Blockly itself.
      for (const name of ['Executar', 'Verificar resposta', 'Restaurar montagem inicial'])
        await expect(button(history, name)).toHaveCount(0)
      await expect(history.locator('.blocklyBlock').first()).toBeVisible()
      await expect(history.locator('.blocklyFlyout')).toHaveCount(0)
      await capture(page, testInfo, 'vv-07-history', history)
    })

    test('opens the approved assembly in the history after a reload', async ({
      page,
      context,
    }) => {
      await openLesson(page, context, executionState())
      const history = page.locator('[data-block-workspace][data-kind="history"]')
      await expect(history.locator('.blocklyBlock[data-id="show-total"]')).toBeVisible()

      await page.reload()

      await expect(history.locator('.blocklyBlock[data-id="show-total"]')).toBeVisible()
      // Blockly adds its own live region to the workspace, so match the header one by text.
      await expect(
        history.getByRole('status').filter({ hasText: 'Resposta aprovada' }),
      ).toBeVisible()
    })

    test('restores under the error banner and keeps Verificar disabled', async ({
      page,
      context,
    }) => {
      const misplaced = assembly([FUEL, RESERVE, SHOW_TOTAL, TOTAL])
      await openLesson(page, context, assemblyState(misplaced))
      await expectState(page, { ...assemblyState(misplaced), livesCount: 9 })
      await button(workspace(page), 'Verificar resposta').click()
      await expect(status(page, 'Resposta incorreta')).toBeVisible()

      await button(workspace(page), 'Restaurar montagem inicial').click()
      await button(page.getByRole('alertdialog'), 'Descartar alterações').click()

      await expect(block(workspace(page), 'show-total')).toHaveCount(0)
      await expect(page.getByRole('contentinfo')).toContainText('Resposta incorreta')
      await expect(button(workspace(page), 'Verificar resposta')).toBeDisabled()
      await expect(energy(page)).toContainText('9')

      await footerButton(page, 'Tentar novamente').click()

      await expect(button(workspace(page), 'Verificar resposta')).toBeEnabled()
      await expect(block(workspace(page), 'show-total')).toHaveCount(0)
    })

    test('runs, misses once and then approves an execution', async ({
      page,
      context,
    }, testInfo) => {
      const writes = recordWrites(page)
      await openLesson(page, context, executionState(EXECUTION_WRONG))
      const scene = page.locator('figure[data-scene-status]')
      await expect(scene.locator('svg')).toBeVisible()
      const firstFrame = await drawing(page)

      await button(workspace(page), 'Executar').click()

      await expect(output(page)).toContainText('10')
      await expect(scene.locator('[aria-live]')).toHaveText('10')
      await expect(scene).toHaveAttribute('data-scene-status', 'reacting')
      await capture(page, testInfo, 'vv-05-scene-reacting', scene)
      await expect(scene).toHaveAttribute('data-scene-status', 'idle')
      expect(await drawing(page)).not.toBe(firstFrame)
      await expect(button(workspace(page), 'Executar')).toBeEnabled()
      await capture(page, testInfo, 'vv-05-execution-run')
      expect(writes).toEqual([])
      await expect(energy(page)).toContainText('10')

      await expectState(page, { ...executionState(EXECUTION_WRONG), livesCount: 9 })
      await button(workspace(page), 'Verificar resposta').click()

      await expect(status(page, 'Resposta incorreta')).toBeVisible()
      await expect(page.getByRole('contentinfo')).toContainText(
        'A nave perdeu 1 de energia.',
      )
      await expect(energy(page)).toContainText('9')
      await expect(button(workspace(page), 'Verificar resposta')).toBeDisabled()
      await expect(button(workspace(page), 'Executar')).toBeEnabled()
      await capture(page, testInfo, 'vv-04-execution-rejected')

      await writeField(page, 'wrong', '10', '45')
      await button(workspace(page), 'Executar').click()
      await expect(output(page)).toContainText('45')
      await expect(button(workspace(page), 'Verificar resposta')).toBeDisabled()
      await footerButton(page, 'Tentar novamente').click()
      await expect(footerButton(page, 'Continuar')).toBeDisabled()
      await expectState(page, {
        position: EXECUTION_POSITION + 1,
        livesCount: 9,
        approvedAnswers: [
          APPROVED_ASSEMBLY,
          {
            questionPosition: EXECUTION_POSITION,
            answer: { assembly: EXECUTION_SOLUTION },
          },
        ],
      })
      await button(workspace(page), 'Verificar resposta').click()

      await expect(status(page, 'Resposta aprovada')).toBeVisible()
      await expect(energy(page)).toContainText('9')
      await capture(page, testInfo, 'vv-04-execution-approved')
      await expect
        .poll(() => otherWritesOf(writes).map(({ path }) => path))
        .toEqual(['/incorrect-answers', '/approved-answers'])
      const count = writes.length

      await button(workspace(page), 'Executar').click()

      await expect(scene.locator('[aria-live]')).toHaveText('45')
      await expect(button(workspace(page), 'Executar')).toBeEnabled()
      await page.waitForTimeout(1200)
      expect(writes).toHaveLength(count)
    })

    test('locks the activity while it verifies', async ({ page, context }, testInfo) => {
      await openLesson(page, context, executionState(EXECUTION_SOLUTION))
      await expect(button(workspace(page), 'Verificar resposta')).toBeEnabled()
      // Holds only the turn the run takes before the interpreter, so that the screen
      // stays on "verifying" while its animations go on.
      await page.evaluate(() => {
        const timeout = window.setTimeout.bind(window)
        const held: (() => void)[] = []
        window.setTimeout = ((handler: () => void, delay?: number) => {
          if (delay !== undefined) return timeout(handler, delay)
          held.push(handler)
          return 0
        }) as typeof window.setTimeout
        Object.assign(window, {
          releaseRun: () => {
            window.setTimeout = timeout as typeof window.setTimeout
            for (const handler of held) handler()
          },
        })
      })

      await button(workspace(page), 'Verificar resposta').click()

      await expect(workspace(page)).toHaveAttribute('data-status', 'verifying')
      await expect(button(workspace(page), 'Verificando…')).toBeDisabled()
      await expect(button(workspace(page), 'Executar')).toBeDisabled()
      await expect(button(workspace(page), 'Restaurar montagem inicial')).toBeDisabled()
      await workspace(page).getByRole('tab', { name: 'Código' }).click()
      await expect(
        workspace(page).getByRole('tabpanel', { name: 'Código' }),
      ).toBeVisible()
      await workspace(page).getByRole('tab', { name: 'Blocos' }).click()
      await expect(
        workspace(page).getByText('Executando a montagem atual…'),
      ).toBeInViewport()
      await capture(page, testInfo, 'vv-03-execution-verifying')

      await page.evaluate(() => (window as never as { releaseRun(): void }).releaseRun())
      await expect(status(page, 'Resposta aprovada')).toBeVisible()
    })

    test('keeps loose blocks free of cost', async ({ page, context }, testInfo) => {
      const writes = recordWrites(page)
      const loose = assembly([FUEL, RESERVE], [{ ...SHOW_TOTAL, x: 40, y: 220 } as Block])
      await openLesson(page, context, assemblyState(loose))

      await button(workspace(page), 'Verificar resposta').click()

      await expect(status(page, LOOSE_MESSAGE)).toBeVisible()
      await expect(block(workspace(page), 'show-total')).toHaveClass(/sd-loose/)
      await expect(block(workspace(page), 'create-fuel')).not.toHaveClass(/sd-loose/)
      await expect(energy(page)).toContainText('10')
      await capture(page, testInfo, 'vv-02-loose')
      expect(writes).toEqual([])
    })

    test('saves the draft after a pause and resumes it', async ({ page, context }) => {
      const writes = recordWrites(page)
      await openLesson(page, context, assemblyState())
      await writeField(page, 'fuel-value', '75', '80')

      await expect.poll(() => draftsOf(writes).length).toBe(1)
      const [draft] = draftsOf(writes)
      expect(draft.path).toBe(`/block-drafts/${ASSEMBLY_POSITION}`)
      expect(draft.body.assembly.stacks[0][0].inputs.value.fields.value).toBe(80)
      await page.waitForTimeout(1500)
      expect(draftsOf(writes)).toHaveLength(1)

      await expectState(page, assemblyState(draft.body.assembly))
      await page.reload()

      await expect(block(workspace(page), 'fuel-value')).toBeVisible()
      expect(await shownText(block(workspace(page), 'fuel-value'))).toContain('80')
    })

    test('keeps the work after a failed save and sends it again', async ({
      page,
      context,
      browserErrors,
    }, testInfo) => {
      browserErrors.allow(/500/)
      const writes = recordWrites(page)
      await openLesson(page, context, assemblyState())
      await ServerMock(page).register([
        ...createRoutes(assemblyState()).filter(({ method }) => method !== 'PUT'),
        {
          method: 'PUT',
          path: `${ATTEMPT_PATH}/block-drafts/${ASSEMBLY_POSITION}`,
          status: 500,
          body: { title: 'Erro', message: 'falhou' },
        },
      ])
      await writeField(page, 'fuel-value', '75', '80')
      await expect(status(page, SAVE_MESSAGE)).toBeVisible()
      await expect(block(workspace(page), 'fuel-value')).toBeVisible()
      await capture(page, testInfo, 'vv-06-save-failure')

      await ServerMock(page).reset()
      await expectState(page, assemblyState())
      await button(workspace(page), 'Tentar novamente').click()

      await expect(status(page, SAVE_MESSAGE)).toHaveCount(0)
      expect(draftsOf(writes)).toHaveLength(2)
      expect(draftsOf(writes)[1].body).toEqual(draftsOf(writes)[0].body)
    })

    test('reads the attempt again when the draft is out of date', async ({
      page,
      context,
      browserErrors,
    }) => {
      browserErrors.allow(/409/)
      await openLesson(page, context, assemblyState())
      await ServerMock(page).register([
        ...createRoutes(executionState()).filter(({ method }) => method !== 'PUT'),
        {
          method: 'PUT',
          path: `${ATTEMPT_PATH}/block-drafts/${ASSEMBLY_POSITION}`,
          status: 409,
          body: { title: 'Conflito', message: 'tentativa mudou' },
        },
      ])

      await writeField(page, 'fuel-value', '75', '80')

      await expect(page.getByText(EXECUTION_STEM.split('*')[0])).toBeVisible()
      await expect(status(page, SAVE_MESSAGE)).toHaveCount(0)
    })

    test('keeps the energy on a technical failure', async ({
      page,
      context,
    }, testInfo) => {
      // Makes the interpreter itself fail, only for the program that carries the marker.
      await page.addInitScript((marker) => {
        const split = String.prototype.split
        String.prototype.split = function (this: string, ...args: any[]) {
          if (args[0] === '\n' && this.startsWith(`escreva("${marker}`))
            throw new Error('runtime failure')
          return split.apply(this, args as any)
        } as typeof String.prototype.split
      }, TECHNICAL_MARKER)
      const writes = recordWrites(page)
      await openLesson(
        page,
        context,
        executionState(assembly([showText('boom', TECHNICAL_MARKER)])),
      )

      await button(workspace(page), 'Executar').click()
      await expect(status(page, 'Não foi possível executar.')).toBeVisible()
      await button(workspace(page), 'Verificar resposta').click()

      await expect(status(page, TECHNICAL_MESSAGE)).toBeVisible()
      await expect(button(workspace(page), 'Verificar resposta')).toBeEnabled()
      await expect(energy(page)).toContainText('10')
      await capture(page, testInfo, 'vv-06-technical-failure')
      expect(writes).toEqual([])
    })

    test('marks the block where the program fails', async ({
      page,
      context,
    }, testInfo) => {
      const writes = recordWrites(page)
      await openLesson(page, context, executionState(BROKEN_PROGRAM))

      await button(workspace(page), 'Executar').click()

      await expect(output(page)).toContainText('Bloco mostrar: ')
      await expect(block(workspace(page), 'show-missing')).toHaveClass(/sd-error/)
      await expect(energy(page)).toContainText('10')
      await capture(page, testInfo, 'vv-05-program-error')
      expect(writes).toEqual([])

      await expectState(page, { ...executionState(BROKEN_PROGRAM), livesCount: 9 })
      await button(workspace(page), 'Verificar resposta').click()

      await expect(page.getByRole('contentinfo')).toContainText(PROGRAM_ERROR_FEEDBACK)
      await expect(energy(page)).toContainText('9')
      await capture(page, testInfo, 'vv-05-verification-error')
    })

    test('interrupts an endless loop', async ({ page, context }) => {
      const writes = recordWrites(page)
      await openLesson(page, context, executionState(LOOP_PROGRAM))

      await button(workspace(page), 'Executar').click()

      await expect(output(page)).toContainText(`Bloco enquanto: ${STEPS_MESSAGE}`, {
        timeout: 30_000,
      })
      // Thousands of lines were written: the error and the close button stay in sight.
      await expect(output(page).getByRole('listitem').first()).toBeInViewport()
      await expect(button(output(page), 'Fechar console')).toBeInViewport()
      await expect(block(workspace(page), 'loop')).toHaveClass(/sd-error/)
      expect(writes).toEqual([])

      await expectState(page, { ...executionState(LOOP_PROGRAM), livesCount: 9 })
      await button(workspace(page), 'Verificar resposta').click()

      await expect(page.getByRole('contentinfo')).toContainText(PROGRAM_ERROR_FEEDBACK, {
        timeout: 30_000,
      })
      await expect(energy(page)).toContainText('9')
      await expect
        .poll(() => writes.map(({ path }) => path))
        .toEqual(['/incorrect-answers'])
    })

    test('waits for the scene before verifying', async ({
      page,
      context,
      browserErrors,
    }, testInfo) => {
      browserErrors.allow(/404|lotties\/story/)
      await page.unroute('**/lotties/story/**')
      const file = await mockSceneFile(page)
      file.isFailing = true
      const writes = recordWrites(page)
      await openLesson(page, context, executionState(EXECUTION_SOLUTION))

      await expect(page.getByText('Não foi possível carregar a cena')).toBeVisible()
      await expect(status(page, WAITING_MESSAGE)).toBeVisible()
      await expect(button(workspace(page), 'Verificar resposta')).toBeDisabled()
      await button(workspace(page), 'Executar').click()
      await expect(output(page)).toContainText('45')
      // CA-43: a run does not lift the wait for the scene.
      await expect(status(page, WAITING_MESSAGE)).toBeVisible()
      await expect(button(workspace(page), 'Verificar resposta')).toBeDisabled()
      await expect(button(workspace(page), 'Executar')).toBeEnabled()
      // Away from the button, so the capture does not show it hovered.
      await page.mouse.move(0, 0)
      await capture(page, testInfo, 'vv-06-waiting-scene')
      expect(writes).toEqual([])
      await expect(energy(page)).toContainText('10')

      file.isFailing = false
      const requests = file.requests
      await button(page.locator('figure[data-scene-status]'), 'Tentar novamente').click()

      await expect(button(workspace(page), 'Verificar resposta')).toBeEnabled()
      expect(file.requests).toBeGreaterThan(requests)
      await expect(status(page, WAITING_MESSAGE)).toHaveCount(0)
    })

    test('restores the initial assembly after a confirmation', async ({
      page,
      context,
    }, testInfo) => {
      const writes = recordWrites(page)
      await openLesson(page, context, assemblyState(ASSEMBLY_SOLUTION))
      const restore = button(workspace(page), 'Restaurar montagem inicial')
      const dialog = page.getByRole('alertdialog')

      await restore.click()
      await expect(dialog).toContainText('serão descartadas')
      if (device === 'desktop') await capture(page, testInfo, 'vv-07-restore-dialog')
      await button(dialog, 'Cancelar').click()
      await expect(dialog).toHaveCount(0)
      await expect(block(workspace(page), 'show-total')).toBeVisible()
      expect(writes).toEqual([])

      await restore.click()
      await button(dialog, 'Descartar alterações').click()

      await expect(block(workspace(page), 'show-total')).toHaveCount(0)
      await expect.poll(() => draftsOf(writes).length).toBe(1)
      expect(draftsOf(writes)[0].body.assembly.stacks[0]).toHaveLength(2)
      await expect(energy(page)).toContainText('10')

      await restore.click()
      await expect(dialog).toHaveCount(0)
    })

    test('shows the generated code, read only', async ({ page, context }, testInfo) => {
      await openLesson(page, context, assemblyState(ASSEMBLY_SOLUTION))

      await workspace(page).getByRole('tab', { name: 'Código' }).click()

      const panel = workspace(page).getByRole('tabpanel', { name: 'Código' })
      await expect(panel).toContainText('var total = combustivel + reserva')
      await capture(page, testInfo, 'vv-07-code')
      await workspace(page).getByRole('tab', { name: 'Blocos' }).click()
      await expect(block(workspace(page), 'show-total')).toBeVisible()
    })
  })
}

/** The stacks of a saved draft, as the type of each block and of what is in its value socket. */
function draftShape(writes: Write[]) {
  const draft = draftsOf(writes).at(-1)?.body.assembly
  const describeBlock = (item: Block) => {
    const value = item.inputs?.value
    if (!value) return item.type

    return `${item.type}(${value.type})`
  }

  return draft?.stacks.map((stack: Block[]) => stack.map(describeBlock))
}

async function press(page: Page, ...keys: string[]) {
  for (const key of keys) {
    await page.keyboard.press(key)
    // Blockly moves the focus and renders between one key and the next.
    await page.waitForTimeout(150)
  }
}

function focusedLabel(page: Page) {
  return page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '')
}

test.describe('keyboard only assembly', () => {
  test('inserts, moves, connects, disconnects and deletes blocks', async ({
    page,
    context,
  }, testInfo) => {
    await mockSceneFile(page)
    const writes = recordWrites(page)
    const locked = ['create-variable(number)', 'create-variable(number)']
    await openLesson(
      page,
      context,
      assemblyState(
        assembly([{ ...FUEL, isLocked: true }, { ...RESERVE, isLocked: true }, TOTAL]),
      ),
    )
    const sum = 'create-variable(calculate)'
    await button(workspace(page), 'Verificar resposta').click()
    const retry = footerButton(page, 'Tentar novamente')
    await expect(retry).toBeVisible()
    const expectDraft = async (...stacks: string[][]) => {
      await expect.poll(() => draftShape(writes)).toEqual(stacks)
      // Keys used inside the assembly never reach the footer.
      await expect(retry).toBeVisible()
    }

    await workspace(page).getByRole('tab', { name: 'Blocos' }).focus()
    for (let tabs = 0; tabs < 6; tabs += 1) {
      await page.keyboard.press('Tab')
      const isInside = await page.evaluate(() =>
        Boolean(document.activeElement?.closest('.injectionDiv')),
      )
      if (isInside) break
    }
    await press(page, 't', 'ArrowDown')
    await expect.poll(() => focusedLabel(page)).toContain('mostrar')
    await expect(page.locator('.blocklyActiveFocus')).toBeVisible()
    await capture(page, testInfo, 'vv-02-keyboard-focus')

    // Insert and drop.
    await press(page, 'Enter', 'ArrowDown', 'Enter')
    await expectDraft(['show-value', ...locked, sum])

    // Move it out of the sequence, which leaves the locked blocks in place.
    await press(page, 'm', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter')
    await expectDraft(['show-value'], [...locked, sum])

    await press(page, 'Delete')
    await expectDraft([...locked, sum])

    // Insert a value block and connect it to a socket.
    await press(page, 't', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown')
    await expect.poll(() => focusedLabel(page)).toContain('variável')
    await press(page, 'Enter', 'Enter')
    await expectDraft([...locked, 'create-variable(get-variable)'], ['calculate'])

    // Disconnect it.
    await press(page, 'x')
    await expectDraft([...locked, 'create-variable'], ['calculate'], ['get-variable'])

    await press(page, 'Backspace')
    await expectDraft([...locked, 'create-variable'], ['calculate'])
    expect(otherWritesOf(writes).map(({ method }) => method)).toEqual(['POST'])
  })
})

const LONG_NAME = 'combustivel_total_da_nave_principal'
const LONG_TEXT = 'Atenção tripulação: a decolagem vai começar em instantes'

test.describe('compact workspace', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(MOBILE)
    await mockSceneFile(page)
  })

  test('cuts long names and texts without losing them', async ({
    page,
    context,
  }, testInfo) => {
    const long = assembly([
      createVar('long-var', LONG_NAME, num('long-value', 123456789)),
      showText('long-text', LONG_TEXT),
    ])
    await openLesson(page, context, assemblyState(long))

    const scope = workspace(page)
    await expect.poll(() => shownText(block(scope, 'long-text'))).toContain('…')
    expect(await shownText(block(scope, 'long-text'))).not.toContain(LONG_TEXT)
    expect(await shownText(block(scope, 'long-var'))).not.toContain(LONG_NAME)
    await expect(scope.getByRole('button', { name: new RegExp(LONG_TEXT) })).toHaveCount(
      1,
    )
    await expect(scope.getByRole('button', { name: new RegExp(LONG_NAME) })).toHaveCount(
      1,
    )
    await capture(page, testInfo, 'vv-02-long-texts')

    await scope.getByRole('tab', { name: 'Código' }).click()
    await expect.poll(() => shownText(scope.getByRole('tabpanel'))).toContain(LONG_TEXT)
    expect(await shownText(scope.getByRole('tabpanel'))).toContain(LONG_NAME)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('opens the bank over the assembly and closes it', async ({
    page,
    context,
  }, testInfo) => {
    await openLesson(page, context, assemblyState())
    const scope = workspace(page)
    const flyout = scope.locator('.blocklyFlyout:visible')

    await scope.getByRole('treeitem', { name: 'Variáveis' }).click()
    await expect(flyout.locator('.blocklyBlock').first()).toBeVisible()
    await capture(page, testInfo, 'vv-02-bank-open')
    const close = button(scope, 'Fechar banco de blocos')
    const box = await close.boundingBox()
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44)

    await close.click()

    await expect(flyout).toHaveCount(0)
    await expect(close).toHaveCount(0)
  })
})

const LIMITED_ACTIVITY: Activity = {
  allowedBlocks: [
    { type: 'show-value', maxCount: 1 },
    { type: 'show-text', maxCount: 2 },
    { type: 'create-variable' },
    { type: 'get-variable' },
    { type: 'number' },
  ],
  initialAssembly: ASSEMBLY_INITIAL,
}
const LIMITED_DRAFT = assembly([
  {
    ...createVar('create-fuel', 'combustivel', num('fuel-value', 75)),
    lockedFields: ['name'],
  },
  show('limited-show', getVar('limited-get', 'combustivel')),
])

function limitedQuestions() {
  const [limited, execution] = makeQuestions(LIMITED_ACTIVITY)
  const solution = assembly([
    FUEL,
    show('limited-solution', getVar('solved', 'combustivel')),
  ])

  return [{ ...limited, acceptedAssemblies: [solution] }, execution]
}

for (const [device, viewport] of VIEWPORTS) {
  test.describe(`bank limits and locked fields on ${device}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(viewport)
      await mockSceneFile(page)
    })

    test('marks what is exhausted and what cannot be edited', async ({
      page,
      context,
    }, testInfo) => {
      await openLesson(page, context, {
        ...assemblyState(LIMITED_DRAFT),
        questions: limitedQuestions(),
      })
      const scope = workspace(page)

      const lockedName = block(scope, 'create-fuel').locator(
        ':scope > .blocklyInputField',
      )
      await expect(lockedName).not.toHaveClass(/blocklyEditableField/)
      await lockedName.click()
      await expect(page.locator('.blocklyHtmlInput')).toHaveCount(0)
      if (device === 'mobile')
        await scope.getByRole('treeitem', { name: 'Mensagens' }).click()
      // What is announced and focused in the bank is the outline of each block.
      const bank = scope.locator('.blocklyFlyout:visible .blocklyPath[role="option"]')
      const exhausted = bank.and(scope.locator('[aria-disabled="true"]'))

      await expect(exhausted).toHaveCount(1)
      await expect(exhausted).toHaveAttribute('aria-label', /^mostrar.*×0.*esgotado$/)
      await expect(bank.first()).toHaveAttribute('aria-label', /×2/)
      await capture(page, testInfo, 'vv-02-limits-and-locked')

      // CA-14: neither the pointer nor the keyboard takes one more out of the bank.
      const shown = scope.locator('svg.blocklySvg .blocklyBlock.show-value:visible')
      const before = await shown.count()
      const source = await exhausted.boundingBox()
      const target = await scope.getByTestId('blockly-canvas').boundingBox()
      await page.mouse.move(source!.x + 12, source!.y + 12)
      await page.mouse.down()
      await page.mouse.move(target!.x + target!.width - 24, target!.y + 200, {
        steps: 20,
      })
      await page.mouse.up()
      await exhausted.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Enter')
      await expect(shown).toHaveCount(before)
    })
  })

  test.describe(`block catalog on ${device}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(viewport)
      await mockSceneFile(page)
    })

    test('shows every block type in the bank', async ({ page, context }, testInfo) => {
      const activity = {
        allowedBlocks: BLOCK_TYPES.map((type) => ({ type })),
        initialAssembly: ASSEMBLY_INITIAL,
      }
      await openLesson(page, context, {
        ...assemblyState(),
        questions: makeQuestions(activity),
      })
      const scope = workspace(page)
      const bank = scope.locator('.blocklyFlyout:visible .blocklyBlock')

      if (device === 'desktop') {
        await expect(bank).toHaveCount(BLOCK_TYPES.length)
        // The bank scrolls: one capture for each screen of it.
        await scope.scrollIntoViewIfNeeded()
        const last = bank.last()
        for (let part = 1; part <= 20; part += 1) {
          await capture(page, testInfo, `vv-08-catalog-${part}`)
          if (await isShown(last, scope.getByTestId('blockly-canvas'))) break
          await scope.locator('.blocklyFlyout:visible').hover()
          await page.mouse.wheel(0, 360)
        }
        expect(await isShown(last, scope.getByTestId('blockly-canvas'))).toBe(true)
        return
      }

      const categories = scope.locator('.blocklyToolbox [role="treeitem"]')
      await expect(categories).toHaveCount(7)
      let total = 0
      for (let index = 0; index < 7; index += 1) {
        await categories.nth(index).click()
        await expect(bank.first()).toBeVisible()
        total += await bank.count()
        await capture(page, testInfo, `vv-08-catalog-${index + 1}`)
        // A category taller than the panel takes one more capture for each screen.
        const panel = scope.getByTestId('blockly-canvas')
        for (let part = 2; part <= 6; part += 1) {
          if (await isShown(bank.last(), panel)) break
          await scope.locator('.blocklyFlyout:visible').hover()
          await page.mouse.wheel(0, 260)
          await capture(page, testInfo, `vv-08-catalog-${index + 1}-${part}`)
        }
        expect(await isShown(bank.last(), panel)).toBe(true)
        await button(scope, 'Fechar banco de blocos').click()
        await expect(bank).toHaveCount(0)
      }
      expect(total).toBe(BLOCK_TYPES.length)
    })
  })
}

test.describe('scene with reduced motion', () => {
  test('shows the final frame of the reaction at once', async ({ page, context }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mockSceneFile(page)
    await openLesson(page, context, executionState(EXECUTION_SOLUTION))
    const scene = page.locator('figure[data-scene-status]')
    await expect(scene.locator('svg')).toBeVisible()
    await scene.evaluate((element) => {
      const states = [element.getAttribute('data-scene-status')]
      new MutationObserver(() => {
        states.push(element.getAttribute('data-scene-status'))
        element.setAttribute('data-observed', states.join(' '))
      }).observe(element, { attributes: true, attributeFilter: ['data-scene-status'] })
    })

    await button(workspace(page), 'Executar').click()

    await expect(scene).toContainText('45')
    await expect(scene).toHaveAttribute('data-scene-status', 'idle')
    expect(await scene.getAttribute('data-observed')).toBeNull()
  })
})
