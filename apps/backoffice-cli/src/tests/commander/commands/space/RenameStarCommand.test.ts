import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('Rename Star Command', () => {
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

  it('should prepare a plan without changing the star', async () => {
    const [star] = await commander.listStars()

    const planId = await commander.prepareRename(star.id, commander.createStarName())

    expect(await homeDirectory.listPlans()).toEqual([`${planId}.json`])
    expect(await commander.findStar(star.id)).toEqual(star)
  })

  it('should refuse a star that does not exist', async () => {
    const result = await commander.run(
      ...['stars', 'rename', '11111111-1111-4111-8111-111111111111', 'Outro nome'],
    )

    expect(result.exitCode).toBe(1)
    expect(await homeDirectory.listPlans()).toEqual([])
  })
})
