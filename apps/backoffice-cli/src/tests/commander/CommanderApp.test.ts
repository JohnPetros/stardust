import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { PassThrough } from 'node:stream'

import { NodePrompt } from '@/terminal'
import { version } from '../../../package.json'
import { ADMIN, OUTSIDER } from './BackofficeServerMock'
import { CommanderHarness } from './CommanderHarness'

describe('Commander App', () => {
  let harness: CommanderHarness

  beforeEach(async () => {
    harness = await CommanderHarness.create()
  })

  afterEach(async () => {
    await harness.destroy()
  })

  const readSessions = () =>
    harness.readJson(harness.path('.config/stardust/sessions.json'))

  describe('help and usage', () => {
    it('should show the help in Portuguese with every command', async () => {
      const { exitCode, out } = await harness.run(['--help'])

      expect(exitCode).toBe(0)
      for (const text of ['Uso:', 'Comandos:', 'Opções:', '--env', '--json']) {
        expect(out).toContain(text)
      }
      for (const command of ['login', 'logout', 'stars', 'plans', 'copies']) {
        expect(out).toContain(command)
      }
    })

    it.each([['login'], ['plans', 'apply']])(
      'should offer no password option in the help of %s',
      async (...command) => {
        const { exitCode, out } = await harness.run([...command, '--help'])

        expect(exitCode).toBe(0)
        expect(out).toContain('Opções globais:')
        expect(out).not.toMatch(/--(password|senha|pass)/)
      },
    )

    it('should show the version of the package', async () => {
      const { exitCode, out } = await harness.run(['--version'])

      expect(exitCode).toBe(0)
      expect(out).toBe(`${version}\n`)
    })

    it.each([
      [['stars', 'list', '--env', 'prod']],
      [['stars', 'destroy']],
      [['unknown']],
      [['login', '--password=marked-typed-secret']],
      [['login', 'marked-typed-secret']],
      [['plans', 'apply']],
      [['stars', 'list', '--env']],
    ])('should refuse %j as usage, without any request', async (args) => {
      const { exitCode, out, error } = await harness.run(args)

      expect(exitCode).toBe(2)
      expect(out).toBe('')
      expect(error).toContain('stardust --help')
      expect(error).not.toContain('marked-typed-secret')
      expect(harness.requestsCount).toBe(0)
    })

    it('should write a usage error as one JSON document', async () => {
      const { exitCode, error } = await harness.run([
        'stars',
        'list',
        '--env',
        'prod',
        '--json',
      ])

      expect(exitCode).toBe(2)
      expect(JSON.parse(error)).toEqual({
        error: { code: 'USAGE', message: expect.stringContaining('--env') },
      })
    })

    it.each([
      [['nada', '--json'], 'staging'],
      [['--env', 'production', 'nada', '--json'], 'production'],
    ])('should name the environment in the usage error of %j', async (args, expected) => {
      const { error } = await harness.run(args)

      expect(JSON.parse(error).environment).toBe(expected)
    })

    it('should show the help of a group that received no command', async () => {
      const text = await harness.run(['stars'])
      const json = await harness.run(['stars', '--json'])

      expect(text.exitCode).toBe(2)
      expect(text.error).toContain('rename')
      expect(json.exitCode).toBe(2)
      expect(JSON.parse(json.error).error.code).toBe('USAGE')
    })
  })

  describe('login', () => {
    it('should use staging when no environment is given', async () => {
      const { exitCode, out } = await harness.run(
        ['login'],
        [ADMIN.email, ADMIN.password],
      )

      expect(exitCode).toBe(0)
      expect(out).toContain('Ambiente: staging')
      expect(harness.servers.staging.requestsTo('POST /backoffice/sessions')).toEqual([
        expect.objectContaining({
          body: { email: ADMIN.email, password: ADMIN.password },
        }),
      ])
      expect(harness.servers.production.requests).toEqual([])
      expect(harness.servers.local.requests).toEqual([])
      expect(Object.keys(await readSessions())).toEqual(['staging'])
      expect(harness.prompt.questions).toEqual(['E-mail: ', 'Senha: '])
    })

    it.each([
      [ADMIN.email, 'wrong-password', 'E-mail ou senha incorretos'],
      [OUTSIDER.email, OUTSIDER.password, 'não tem acesso ao Backoffice'],
    ])('should save nothing for %s', async (email, password, reason) => {
      const { exitCode, error } = await harness.run(['login'], [email, password])

      expect(exitCode).toBe(1)
      expect(error).toContain(reason)
      expect(error).toContain('Nenhuma sessão foi criada')
      await expect(readSessions()).rejects.toThrow()
    })

    it.each([
      ['the e-mail is cancelled', [null]],
      ['the e-mail is empty', ['   ']],
      ['the password is cancelled', [ADMIN.email, null]],
      ['the password is empty', [ADMIN.email, '']],
    ])('should change nothing when %s', async (_, answers) => {
      const { exitCode, error } = await harness.run(['login', '--json'], answers)

      expect(exitCode).toBe(1)
      expect(JSON.parse(error).error.code).toBe('CANCELLED')
      expect(harness.requestsCount).toBe(0)
    })

    it('should require an interactive terminal before any request', async () => {
      harness.prompt.isInteractive = false

      const { exitCode, error } = await harness.run(['login', '--json'])

      expect(exitCode).toBe(1)
      expect(JSON.parse(error)).toMatchObject({
        environment: 'staging',
        error: { code: 'TERMINAL_REQUIRED' },
      })
      expect(harness.prompt.questions).toEqual([])
      expect(harness.requestsCount).toBe(0)
    })

    it('should end the previous session of the environment', async () => {
      await harness.login()
      const previousCode = (await readSessions()).staging.code

      const { exitCode, error } = await harness.login()

      expect(exitCode).toBe(0)
      expect(error).toBe('')
      expect(harness.servers.staging.sessionCodes.get(previousCode)?.isRevoked).toBe(true)
      expect((await readSessions()).staging.code).not.toBe(previousCode)
    })
  })

  describe('sessions', () => {
    it('should require a login, without any request', async () => {
      const { exitCode, error } = await harness.run([
        'stars',
        'list',
        '--env',
        'production',
      ])

      expect(exitCode).toBe(4)
      expect(error).toContain('Erro (production)')
      expect(error).toContain('stardust login --env production')
      expect(harness.requestsCount).toBe(0)
    })

    it('should require a new login for an expired session, without requests', async () => {
      await mkdir(harness.path('.config/stardust'), { recursive: true })
      await writeFile(
        harness.path('.config/stardust/sessions.json'),
        JSON.stringify({
          staging: {
            code: 'expired-code',
            email: ADMIN.email,
            accountId: ADMIN.accountId,
            expiresAt: '2000-01-01T00:00:00.000Z',
          },
        }),
      )

      const listing = await harness.run(['stars', 'list'])
      const logout = await harness.run(['logout'])

      expect(listing.exitCode).toBe(4)
      expect(logout.exitCode).toBe(0)
      expect(await readSessions()).toEqual({})
      expect(harness.requestsCount).toBe(0)
    })

    it('should require a new login when the Server refuses the session', async () => {
      await harness.login()
      for (const session of harness.servers.staging.sessionCodes.values()) {
        session.isRevoked = true
      }

      const { exitCode, error } = await harness.run(['stars', 'list'])

      expect(exitCode).toBe(4)
      expect(error).toContain('stardust login --env staging')
    })

    it('should keep the sessions of each environment apart', async () => {
      await harness.login('staging')
      await harness.login('production')
      const production = (await readSessions()).production

      const logout = await harness.run(['logout', '--env', 'staging'])
      const listing = await harness.run(['stars', 'list', '--env', 'production'])

      expect(logout.exitCode).toBe(0)
      expect(listing.exitCode).toBe(0)
      expect(await readSessions()).toEqual({ production })
      expect(
        harness.servers.production.requestsTo('GET /backoffice/galaxies')[0],
      ).toMatchObject({ sessionCode: production.code })
      expect(
        harness.servers.production.requestsTo('DELETE /backoffice/sessions'),
      ).toEqual([])
    })

    it('should require a session to log out', async () => {
      const { exitCode } = await harness.run(['logout'])

      expect(exitCode).toBe(4)
      expect(harness.requestsCount).toBe(0)
    })

    it('should keep the local session when the Server does not answer', async () => {
      await harness.login()
      harness.servers.staging.interrupt('DELETE /backoffice', 'drop-before')

      const { exitCode, error } = await harness.run(['logout'])

      expect(exitCode).toBe(1)
      expect(error).toContain('A sessão local foi mantida')
      expect((await readSessions()).staging).toBeDefined()
    })

    it('should report an unreadable sessions file and keep it', async () => {
      await mkdir(harness.path('.config/stardust'), { recursive: true })
      const path = harness.path('.config/stardust/sessions.json')
      await writeFile(path, '{ not json')

      const { exitCode, error } = await harness.login()

      expect(exitCode).toBe(1)
      expect(error).toContain('não pôde ser lido')
      expect(await readFile(path, 'utf8')).toBe('{ not json')
      expect(harness.requestsCount).toBe(0)
    })
  })

  describe('answers of the Server', () => {
    beforeEach(async () => {
      await harness.login()
    })

    it('should write the result as one JSON document with the environment', async () => {
      const { exitCode, out, error } = await harness.run(['stars', 'list', '--json'])

      expect(exitCode).toBe(0)
      expect(error).toBe('')
      expect(JSON.parse(out)).toMatchObject({
        environment: 'staging',
        galaxies: [{ name: 'Via Láctea', status: 'published' }],
      })
    })

    it('should accept the options before the command', async () => {
      await harness.login('local')

      const { exitCode, out } = await harness.run([
        '--env',
        'local',
        '--json',
        'stars',
        'list',
      ])

      expect(exitCode).toBe(0)
      expect(JSON.parse(out).environment).toBe('local')
    })

    it.each([
      [
        'a validation failure',
        { fieldErrors: [{ name: 'name', messages: ['é longo demais'] }] },
        'name: é longo demais',
      ],
      ['a list of issues', { message: [{ message: 'campo inválido' }] }, 'campo'],
      ['no message', {}, 'status HTTP 400'],
      ['a body that is not JSON', '<html></html>', 'status HTTP 400'],
    ])('should report %s as a refusal', async (_, body, expected) => {
      harness.servers.staging.interrupt('GET /backoffice', { status: 400, body })

      const { exitCode, error } = await harness.run(['stars', 'list'])

      expect(exitCode).toBe(1)
      expect(error).toContain(expected)
      expect(error).toContain('Nada foi alterado')
    })

    it.each([
      ['the connection drops', 'drop-before' as const],
      ['an answer is not readable', { status: 200, body: '<html></html>' }],
    ])('should report a Server that fails when %s', async (_, interruption) => {
      harness.servers.staging.interrupt('GET /backoffice', interruption)

      const { exitCode, error } = await harness.run(['stars', 'list', '--json'])

      expect(exitCode).toBe(1)
      expect(JSON.parse(error).error.code).toBe('UNREACHABLE')
    })

    it('should stop waiting for a Server that does not answer', async () => {
      harness.timeoutInMilliseconds = 100
      harness.servers.staging.interrupt('GET /backoffice', 'hang')

      const { exitCode, error } = await harness.run(['stars', 'list'])

      expect(exitCode).toBe(1)
      expect(error).toContain('O Server não respondeu')
    })

    it('should stop waiting for an answer that never ends', async () => {
      harness.timeoutInMilliseconds = 100
      harness.servers.staging.interrupt('GET /backoffice', 'trickle')

      const { exitCode, error } = await harness.run(['stars', 'list'])

      expect(exitCode).toBe(1)
      expect(error).toContain('O Server não respondeu')
    })

    it('should not send the session code through a proxy', async () => {
      const variables = ['HTTP_PROXY', 'http_proxy', 'NO_PROXY', 'no_proxy']
      const previous = variables.map((name) => [name, process.env[name]] as const)
      for (const name of variables) delete process.env[name]
      process.env.HTTP_PROXY = 'http://127.0.0.1:9'
      process.env.http_proxy = 'http://127.0.0.1:9'

      const { exitCode } = await harness.run(['stars', 'list'])

      for (const [name, value] of previous) {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
      }
      expect(exitCode).toBe(0)
    })

    it('should not take the session code to another address', async () => {
      harness.servers.staging.interrupt('GET /backoffice', {
        status: 302,
        headers: { Location: `${harness.servers.local.url}/backoffice/galaxies` },
      })

      const { exitCode } = await harness.run(['stars', 'list'])

      expect(exitCode).toBe(1)
      expect(harness.servers.local.requests).toEqual([])
    })
  })

  describe('terminal prompt', () => {
    const createStreams = () => {
      const input = Object.assign(new PassThrough(), { isTTY: true })
      const output = new PassThrough()
      let written = ''
      output.on('data', (chunk) => {
        written += chunk
      })

      return { input, output, read: () => written }
    }

    it('should be interactive only with a terminal', () => {
      const { input, output } = createStreams()

      expect(new NodePrompt(input, output).isInteractive).toBe(true)
      expect(new NodePrompt(new PassThrough(), output).isInteractive).toBe(false)
    })

    it('should show what is typed for a plain question', async () => {
      const { input, output, read } = createStreams()
      const answer = new NodePrompt(input, output).ask('E-mail: ')

      input.write('admin@stardust.dev\r')

      await expect(answer).resolves.toBe('admin@stardust.dev')
      expect(read()).toContain('E-mail: ')
      expect(read()).toContain('admin@stardust.dev')
    })

    it('should show nothing of a password, even after a correction', async () => {
      const { input, output, read } = createStreams()
      const answer = new NodePrompt(input, output).askSecret('Senha: ')

      input.write('secreX\u007ft\r')

      await expect(answer).resolves.toBe('secret')
      expect(read()).toContain('Senha: ')
      expect(read()).not.toContain('secre')
      expect(read().endsWith('\n')).toBe(true)
    })

    it.each([
      ['Ctrl+C', 'abc\u0003'],
      ['Ctrl+D', '\u0004'],
    ])('should cancel with %s', async (_, keys) => {
      const { input, output, read } = createStreams()
      const answer = new NodePrompt(input, output).askSecret('Senha: ')

      input.write(keys)

      await expect(answer).resolves.toBeNull()
      expect(read()).not.toContain('abc')
    })
  })
})
