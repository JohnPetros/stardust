import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('List Copies Command', () => {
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

  it('should list the copy of the state before an applied plan', async () => {
    const [star] = await commander.listStars()
    const planId = await commander.prepareRename(star.id, commander.createStarName())
    await commander.run('plans', 'apply', planId)

    const result = await commander.run('copies', 'list', '--json')

    expect(JSON.parse(result.out).copies).toEqual([
      expect.objectContaining({
        id: planId,
        status: 'saved',
        label: { name: star.name, slug: star.slug },
      }),
    ])
    await commander.undo(planId)
  })
})
