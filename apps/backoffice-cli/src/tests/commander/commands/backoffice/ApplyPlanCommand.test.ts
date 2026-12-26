import {
  CommanderFixture,
  HomeDirectoryFixture,
  PromptFixture,
  SeedAccountsFixture,
  ServerFixture,
} from '@/tests/fixtures'

describe('Apply Plan Command', () => {
  const staging = new ServerFixture('staging')
  const production = new ServerFixture('production')
  const homeDirectory = new HomeDirectoryFixture()
  const prompt = new PromptFixture()
  const commander = new CommanderFixture({ staging, production }, homeDirectory, prompt)

  beforeAll(async () => {
    await staging.start()
    await production.start()
  }, 90_000)

  afterAll(async () => {
    await staging.stop()
    await production.stop()
  })

  beforeEach(async () => {
    await homeDirectory.create()
    prompt.reset()
    await commander.login()
  })

  afterEach(async () => {
    await homeDirectory.remove()
  })

  it('should rename the star in the database', async () => {
    const [star] = await commander.listStars()
    const name = commander.createStarName()
    const planId = await commander.prepareRename(star.id, name)

    const result = await commander.run('plans', 'apply', planId)

    expect(result.exitCode).toBe(0)
    expect((await commander.findStar(star.id))?.name).toBe(name)
    expect((await commander.run('plans', 'apply', planId)).exitCode).toBe(1)
    await commander.undo(planId)
  })

  it('should change nothing when the star changed after the plan', async () => {
    const [star] = await commander.listStars()
    const name = commander.createStarName()
    const stalePlanId = await commander.prepareRename(
      ...([star.id, commander.createStarName()] as const),
    )
    const planId = await commander.prepareRename(star.id, name)
    await commander.run('plans', 'apply', planId)

    const result = await commander.run('plans', 'apply', stalePlanId)

    expect(result.exitCode).toBe(1)
    expect((await commander.findStar(star.id))?.name).toBe(name)
    await commander.undo(planId)
  })

  describe('under production rules', () => {
    const flags = ['--env', 'production', '--json']

    beforeEach(async () => {
      await commander.login('production')
    })

    it('should apply only with the password of the administrator', async () => {
      const { password } = SeedAccountsFixture.admin()
      const [star] = await commander.listStars()
      const name = commander.createStarName()
      const planId = await commander.prepareRename(star.id, name, 'production')

      prompt.answer('not-the-password')
      const refused = await commander.run('plans', 'apply', planId, ...flags)

      expect(refused.exitCode).toBe(1)
      expect(await commander.findStar(star.id)).toEqual(star)

      prompt.answer(password)
      const applied = await commander.run('plans', 'apply', planId, ...flags)

      expect(applied.exitCode).toBe(0)
      expect((await commander.findStar(star.id))?.name).toBe(name)
      expect(await homeDirectory.readEverything()).not.toContain(password)
      expect(`${applied.out}${applied.error}`).not.toContain(password)
      await commander.undo(planId, 'production')
    })

    it('should not apply without a terminal to type the password', async () => {
      const [star] = await commander.listStars()
      const planId = await commander.prepareRename(
        ...([star.id, commander.createStarName(), 'production'] as const),
      )
      prompt.isInteractive = false

      const result = await commander.run('plans', 'apply', planId, ...flags)

      expect(commander.readFailure(result.error).code).toBe('TERMINAL_REQUIRED')
      expect(await commander.findStar(star.id)).toEqual(star)
    })
  })
})
