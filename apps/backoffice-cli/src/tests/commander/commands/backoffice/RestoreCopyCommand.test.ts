import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('Restore Copy Command', () => {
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

  it('should give the star its name and link back', async () => {
    const [star] = await commander.listStars()
    const planId = await commander.prepareRename(star.id, commander.createStarName())
    await commander.run('plans', 'apply', planId)

    await commander.undo(planId)

    expect(await commander.findStar(star.id)).toEqual(star)
  })
})
