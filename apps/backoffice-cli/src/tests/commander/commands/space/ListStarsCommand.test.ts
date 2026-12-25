import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('List Stars Command', () => {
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

  it('should list the stars of the database', async () => {
    await commander.login()

    const stars = await commander.listStars()

    expect(stars.length).toBeGreaterThan(0)
    expect(stars[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String),
        slug: expect.any(String),
      }),
    )
  })

  it('should ask for a login without a session', async () => {
    const result = await commander.run('stars', 'list')

    expect(result.exitCode).toBe(4)
  })
})
