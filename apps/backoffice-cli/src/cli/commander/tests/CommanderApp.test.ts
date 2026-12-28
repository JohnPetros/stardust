import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'

import { AppError } from '@stardust/core/global/errors'
import { RestResponse } from '@stardust/core/global/responses'

import { BackofficeService } from '@/rest/services'
import { PlansStorage } from '@/storage'
import type { Prompt } from '@/types'
import { CommanderApp } from '../CommanderApp'

jest.mock('@/rest/services', () => ({ BackofficeService: jest.fn() }))

describe('Commander App', () => {
  const PASSWORD = 'a-marked-password'
  const CODE = 'a-marked-session-code'
  const ID = '00000000-0000-4000-8000-000000000001'
  const service = {
    openSession: jest.fn(),
    closeSession: jest.fn(),
    fetchGalaxyTree: jest.fn(),
    previewStarRename: jest.fn(),
    previewStarRestore: jest.fn(),
    applyPlan: jest.fn(),
    fetchPlan: jest.fn(),
  }
  let home: string
  let isInteractive: boolean
  let answers: (string | null)[]

  const run = async (...args: string[]) => {
    let out = ''
    let error = ''
    const streams = { out: new PassThrough(), error: new PassThrough() }
    streams.out.on('data', (chunk) => {
      out += chunk
    })
    streams.error.on('data', (chunk) => {
      error += chunk
    })
    const prompt: Prompt = {
      isInteractive,
      ask: async () => answers.shift() ?? null,
      askSecret: async () => answers.shift() ?? null,
    }
    const app = new CommanderApp({
      homeDirectory: home,
      prompt,
      streams,
      baseUrls: {
        staging: 'http://staging.test',
        production: 'http://production.test',
        local: 'http://local.test',
      },
      timeoutInMilliseconds: 100,
    })
    const exitCode = await app.run(args)

    return { exitCode, out, error }
  }

  const login = async () => {
    service.openSession.mockResolvedValue(
      new RestResponse({
        body: {
          code: CODE,
          accountId: ID,
          email: 'admin@stardust.dev',
          expiresAt: '2030-01-01T00:00:00.000Z',
        },
      }),
    )
    answers = ['admin@stardust.dev', PASSWORD]

    return await run('login')
  }

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'stardust-commander-test-'))
    isInteractive = true
    answers = []
    jest.mocked(BackofficeService).mockReturnValue(service)
  })

  afterEach(async () => {
    await rm(home, { recursive: true, force: true })
  })

  it('should save the session without showing its code or the password', async () => {
    const { exitCode, out, error } = await login()

    const saved = await readFile(join(home, '.config/stardust/sessions.json'), 'utf8')
    expect(exitCode).toBe(0)
    expect(saved).toContain(CODE)
    expect(saved).not.toContain(PASSWORD)
    expect(`${out}${error}`).not.toContain(PASSWORD)
    expect(`${out}${error}`).not.toContain(CODE)
  })

  it.each([
    ['stars list'],
    [`stars rename ${ID} Tipos`],
    [`plans apply ${ID}`],
    [`copies restore ${ID}`],
  ])('should ask for a login before "%s"', async (line) => {
    const { exitCode, error } = await run(...line.split(' '))

    expect(exitCode).toBe(4)
    expect(error).toContain('staging')
    expect(BackofficeService).not.toHaveBeenCalled()
  })

  it('should run each command of the groups', async () => {
    await login()
    service.fetchGalaxyTree.mockResolvedValue(new RestResponse({ body: [] }))
    service.previewStarRename.mockResolvedValue(
      new RestResponse({
        body: {
          operation: {
            type: 'star-rename',
            starId: ID,
            current: { name: 'Antes', slug: 'antes' },
            next: { name: 'Tipos', slug: 'tipos' },
          },
          isPasswordRequired: false,
        },
      }),
    )
    service.closeSession.mockResolvedValue(new RestResponse())

    expect(await run('stars', 'list')).toMatchObject({ exitCode: 0 })
    expect(await run('stars', 'rename', ID, 'Tipos')).toMatchObject({ exitCode: 0 })
    const [plan] = await new PlansStorage(home).list('staging')
    const planId = plan?.id as string
    expect(await run('plans', 'list', '--json')).toMatchObject({ exitCode: 0 })
    expect((await run('plans', 'show', planId)).out).toContain(planId)
    expect(await run('copies', 'list')).toMatchObject({ exitCode: 0 })
    expect(await run('copies', 'restore', ID)).toMatchObject({ exitCode: 1 })
    service.applyPlan.mockResolvedValue(
      new RestResponse({ statusCode: 409, errorMessage: 'mudou' }),
    )
    expect(await run('plans', 'apply', planId)).toMatchObject({ exitCode: 1 })
    expect(await run('logout')).toMatchObject({ exitCode: 0 })
  })

  it('should refuse a plan of another environment before asking for a login', async () => {
    const plans = new PlansStorage(home)
    const plan = PlansStorage.createPlan('local', {
      operation: {
        type: 'star-rename',
        starId: ID,
        current: { name: 'Antes', slug: 'antes' },
        next: { name: 'Tipos', slug: 'tipos' },
      },
      isPasswordRequired: true,
    })
    await plans.save(plan)

    const { exitCode, error } = await run('plans', 'apply', plan.id)

    expect(exitCode).toBe(1)
    expect(error).toContain('Use --env local')
  })

  it('should not ask for anything without a terminal', async () => {
    isInteractive = false

    const { exitCode, error } = await run('login')

    expect(exitCode).toBe(1)
    expect(error).toContain('terminal interativo')
    expect(service.openSession).not.toHaveBeenCalled()
  })

  it('should stop when a question is cancelled', async () => {
    answers = [null]

    const { exitCode, error } = await run('login')

    expect(exitCode).toBe(1)
    expect(error).toContain('cancelada')
  })

  it.each([
    [new AppError('regra recusada'), 'regra recusada'],
    [new Error('segredo interno'), 'Falha inesperada'],
  ])('should report a failure without its details', async (failure, expected) => {
    await login()
    service.fetchGalaxyTree.mockRejectedValue(failure)

    const { exitCode, error } = await run('stars', 'list')

    expect(exitCode).toBe(1)
    expect(error).toContain(expected)
    expect(error).not.toContain('segredo interno')
  })

  it.each([['--help'], ['--version']])('should end well with %s', async (option) => {
    const { exitCode, out } = await run(option)

    expect(exitCode).toBe(0)
    expect(out).not.toBe('')
  })

  it.each([
    [['unknown'], 'Comando desconhecido'],
    [['stars', 'list', '--env', 'qa'], 'staging, production ou local'],
    [['plans', 'show'], 'Falta um argumento'],
  ])('should explain the wrong usage of %j', async (args, expected) => {
    const { exitCode, error } = await run(...args)

    expect(exitCode).toBe(2)
    expect(error).toContain(expected)
    expect(error).not.toContain('unknown command')
  })

  it('should name the environment of a usage error in JSON', async () => {
    const { exitCode, error } = await run('plans', 'show', '--json')
    const help = await run('--json')

    expect(exitCode).toBe(2)
    expect(JSON.parse(error)).toMatchObject({
      environment: 'staging',
      error: { code: 'USAGE' },
    })
    expect(help.exitCode).toBe(2)
  })
})
