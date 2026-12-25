import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('Logout Command', () => {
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
    await commander.login()
  })

  afterEach(async () => {
    await homeDirectory.remove()
  })

  it('should end the session on the Server too', async () => {
    const saved = await homeDirectory.readSessions()

    const result = await commander.run('logout')

    expect(result.exitCode).toBe(0)
    expect(JSON.parse(await homeDirectory.readSessions())).toEqual({})
    // The code of the ended session is put back: the Server must not accept it.
    await homeDirectory.writeSessions(saved)
    expect((await commander.run('stars', 'list')).exitCode).toBe(4)
  })
})
