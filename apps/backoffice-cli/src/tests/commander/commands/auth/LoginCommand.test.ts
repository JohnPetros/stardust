import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  SeedAccountsFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('Login Command', () => {
  const staging = new ServerFixture('staging')
  const homeDirectory = new HomeDirectoryFixture()
  const prompt = new PromptFixture()
  const commander = new CommanderFixture({ staging }, homeDirectory, prompt)

  beforeAll(async () => {
    await staging.start()
  }, 90_000)

  afterAll(async () => {
    await staging.stop()
  })

  beforeEach(async () => {
    await homeDirectory.create()
    prompt.reset()
  })

  afterEach(async () => {
    await homeDirectory.remove()
  })

  it('should save a session without the password', async () => {
    prompt.answerAsAdmin()

    const result = await commander.run('login')

    expect(result.exitCode).toBe(0)
    expect(result.out).toContain(SeedAccountsFixture.admin().email)
    const saved = await homeDirectory.readEverything()
    const { staging: session } = JSON.parse(await homeDirectory.readSessions())
    expect(session.accountId).toBe(SeedAccountsFixture.admin().id)
    expect(saved).not.toContain(SeedAccountsFixture.admin().password)
    expect(`${result.out}${result.error}`).not.toContain(session.code)
    expect(`${result.out}${result.error}`).not.toContain(
      SeedAccountsFixture.admin().password,
    )
  })

  it('should refuse a wrong password', async () => {
    prompt.answer(SeedAccountsFixture.admin().email, 'not-the-password')

    const result = await commander.run('login')

    expect(result.exitCode).toBe(1)
    expect(await homeDirectory.readEverything()).toBe('')
  })

  it('should refuse an account that is not an administrator', async () => {
    const { email, password } = SeedAccountsFixture.explorer()
    prompt.answer(email, password)

    const result = await commander.run('login')

    expect(result.exitCode).toBe(1)
    expect(await homeDirectory.readEverything()).toBe('')
  })
})
