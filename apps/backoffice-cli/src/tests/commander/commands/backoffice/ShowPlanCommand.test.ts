import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('Show Plan Command', () => {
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

  it('should show the change that the Server previewed', async () => {
    const [star] = await commander.listStars()
    const name = commander.createStarName()
    const planId = await commander.prepareRename(star.id, name)

    const result = await commander.run('plans', 'show', planId, '--json')

    expect(JSON.parse(result.out).plan.operation).toEqual(
      expect.objectContaining({
        starId: star.id,
        current: { name: star.name, slug: star.slug },
        next: expect.objectContaining({ name }),
      }),
    )
  })
})
