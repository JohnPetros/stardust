import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('List Plans Command', () => {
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

  it('should list the plans of the chosen environment only', async () => {
    const [star] = await commander.listStars()
    const planId = await commander.prepareRename(star.id, commander.createStarName())

    const listed = await commander.run('plans', 'list')
    const elsewhere = await commander.run('plans', 'list', '--env', 'local')

    expect(listed.out).toContain(planId)
    expect(elsewhere.out).not.toContain(planId)
  })
})
