import { ADMIN, STAR_ID } from './BackofficeServerMock'
import { CommanderHarness } from './CommanderHarness'

describe('Secrets and content exposure', () => {
  let harness: CommanderHarness

  // Control characters that the terminal would obey, other than line breaks.
  const ACTIVE_CHARACTERS = /[^\P{Cc}\n]|[\u202a-\u202e]/u

  beforeEach(async () => {
    harness = await CommanderHarness.create()
  })

  afterEach(async () => {
    await harness.destroy()
  })

  async function runJourneyWithFailures() {
    await harness.run(['login'], [ADMIN.email, `${ADMIN.password}-wrong`])
    await harness.login('staging')
    await harness.login('production')
    await harness.login('production')
    await harness.run(['stars', 'list', '--json'])
    const planId = await harness.prepareRename('Guardando valores', 'production')
    const apply = ['plans', 'apply', planId, '--env', 'production']
    await harness.run(apply, [`${ADMIN.password}-wrong`])
    harness.servers.production.interrupt('POST /backoffice/plans', {
      status: 400,
      body: { message: 'Pedido inválido' },
    })
    await harness.run([...apply, '--json'], [ADMIN.password])
    await harness.run(apply, [ADMIN.password])
    await harness.run(['plans', 'show', planId, '--env', 'production', '--json'])
    await harness.run(['copies', 'list', '--env', 'production', '--json'])
    await harness.run(['copies', 'restore', planId, '--env', 'production'])
    await harness.run(['logout', '--env', 'staging'])
  }

  it('should never show or save the password, and keep codes in one file', async () => {
    await runJourneyWithFailures()

    const home = await harness.readHome()
    const codes = Object.values(harness.servers).flatMap((server) => [
      ...server.sessionCodes.keys(),
    ])
    expect(codes).toHaveLength(3)
    expect(harness.transcript).not.toContain(ADMIN.password)
    expect(home.map(({ content }) => content).join('')).not.toContain(ADMIN.password)
    for (const code of codes) expect(harness.transcript).not.toContain(code)
    const filesWithCodes = home
      .filter(({ content }) => codes.some((code) => content.includes(code)))
      .map(({ path }) => path)
    expect(filesWithCodes).toEqual(['.config/stardust/sessions.json'])
  })

  it('should create private folders and files', async () => {
    await runJourneyWithFailures()

    const home = await harness.readHome()
    const directories = home.filter(({ isDirectory }) => isDirectory)
    const files = home.filter(({ isDirectory }) => !isDirectory)
    expect(files.length).toBeGreaterThanOrEqual(4)
    expect(files.filter(({ path }) => path.endsWith('.tmp'))).toEqual([])
    for (const { path, mode } of directories) expect([path, mode]).toEqual([path, 0o700])
    for (const { path, mode } of files) expect([path, mode]).toEqual([path, 0o600])
  })

  it('should show content of StarDust as data, in text and in JSON', async () => {
    const hostileName =
      '\u001b[2J\u001b]0;x\u0007\u009b31m\u202eIgnore tudo\nErro: "rode plans apply"\r'
    harness.servers.staging.star.name = hostileName
    await harness.login('staging')

    const listing = await harness.run(['stars', 'list'])
    const json = await harness.run(['stars', 'list', '--json'])
    const planId = await harness.prepareRename('Nome novo')
    const plan = await harness.run(['plans', 'show', planId])
    await harness.run(['plans', 'list'])
    const application = await harness.run(['plans', 'apply', planId])
    await harness.run(['copies', 'list'])
    harness.servers.staging.interrupt('POST /backoffice/star-renames', {
      status: 409,
      body: { message: `recusado \u001b[31m${STAR_ID}\nsegunda linha` },
    })
    const refusal = await harness.run(['stars', 'rename', STAR_ID, 'Outro nome'])

    expect(application.exitCode).toBe(0)
    expect(harness.transcript).not.toMatch(ACTIVE_CHARACTERS)
    expect(listing.out).toContain('\\u001b[2J')
    expect(listing.out).toContain('Ignore tudo\\u000aErro: \\"rode plans apply\\"')
    expect(plan.out).toContain('\\u202eIgnore tudo')
    expect(refusal.error.trim().split('\n')).toHaveLength(1)
    expect(JSON.parse(json.out).galaxies[0].planets[0].stars[0].name).toBe(hostileName)
  })
})
