import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import axios from 'axios'

import { ADMIN, OTHER_STAR_ID, STAR_ID } from './BackofficeServerMock'
import { CommanderHarness } from './CommanderHarness'

describe('Plan Journey', () => {
  let harness: CommanderHarness

  const APPLY = 'POST /backoffice/plans'
  const original = { name: 'Variáveis', slug: 'variaveis-trilha-anterior' }
  const renamed = { name: 'Guardando valores', slug: 'guardando-valores' }

  beforeEach(async () => {
    harness = await CommanderHarness.create()
    await harness.login('staging')
    await harness.login('production')
  })

  afterEach(async () => {
    await harness.destroy()
  })

  const readPlan = (id: string, environment: 'staging' | 'production' = 'staging') =>
    harness.readJson(harness.dataPath(environment, 'plans', id))
  const readCopy = (id: string, environment: 'staging' | 'production' = 'staging') =>
    harness.readJson(harness.dataPath(environment, 'copies', id))

  it('should rename a star and give back the exact name and link', async () => {
    const { star } = harness.servers.staging
    const listing = await harness.run(['stars', 'list'])
    const preparation = await harness.run(['stars', 'rename', STAR_ID, renamed.name])
    const planId = await harness.prepareRename(renamed.name)

    expect(listing.out).toContain(`"${original.name}" | link "${original.slug}"`)
    expect(preparation.out).toContain('Nada foi alterado ainda')
    expect(star).toMatchObject(original)
    expect(await readPlan(planId)).toMatchObject({ status: 'pending' })

    const application = await harness.run(['plans', 'apply', planId])

    expect(application.exitCode).toBe(0)
    expect(application.error).toContain('Alteração a aplicar em staging')
    expect(application.out).toContain(harness.dataPath('staging', 'copies', planId))
    expect(star).toMatchObject(renamed)
    expect(await readPlan(planId)).toMatchObject({ status: 'applied' })
    expect(await readCopy(planId)).toMatchObject({
      label: original,
      status: 'saved',
    })

    const restoration = await harness.run(['copies', 'restore', planId, '--json'])
    const restorePlanId = JSON.parse(restoration.out).plan.id
    const restored = await harness.run(['plans', 'apply', restorePlanId, '--json'])

    expect(restored.exitCode).toBe(0)
    expect(JSON.parse(restored.out)).toMatchObject({
      environment: 'staging',
      status: 'applied',
    })
    expect(star).toMatchObject(original)
    expect(await readCopy(restorePlanId)).toMatchObject({ label: renamed })
  })

  it('should list and show plans and copies without the network', async () => {
    const appliedId = await harness.prepareRename(renamed.name)
    await harness.run(['plans', 'apply', appliedId])
    await new Promise((resolve) => setTimeout(resolve, 5))
    const pendingId = await harness.prepareRename('Laços')
    const requestsCount = harness.requestsCount

    const plans = await harness.run(['plans', 'list', '--json'])
    const shown = await harness.run(['plans', 'show', pendingId])
    const copies = await harness.run(['copies', 'list'])
    const otherPlans = await harness.run(['plans', 'list', '--env', 'local'])
    const otherCopies = await harness.run(['copies', 'list', '--env', 'local'])

    expect(JSON.parse(plans.out).plans.map(({ id }: { id: string }) => id)).toEqual([
      pendingId,
      appliedId,
    ])
    expect(shown.out).toContain(`Plano: ${pendingId} (pendente)`)
    expect(copies.out).toContain(`${appliedId}  salva`)
    expect(otherPlans.out).toContain('Nenhum plano')
    expect(otherCopies.out).toContain('Nenhuma cópia')
    expect(harness.requestsCount).toBe(requestsCount)
  })

  it.each([
    ['a', 'Nome inválido'],
    [original.name, 'já tem esse nome'],
    ['!!!', 'letras ou números'],
    ['Condicionais', 'já é usado por outra estrela'],
  ])('should create no plan for the name %s', async (name, reason) => {
    const { exitCode, error } = await harness.run(['stars', 'rename', STAR_ID, name])

    expect(exitCode).toBe(1)
    expect(error).toContain('Nenhum plano foi criado')
    expect(error).toContain(reason)
    expect((await harness.run(['plans', 'list'])).out).toContain('Nenhum plano')
  })

  it('should show the summary before the password and keep the plan', async () => {
    const { star } = harness.servers.production
    const planId = await harness.prepareRename(renamed.name, 'production')
    const args = ['plans', 'apply', planId, '--env', 'production']

    const cancelled = await harness.run(args, [null])
    const wrong = await harness.run(args, ['wrong-password'])

    expect(cancelled.exitCode).toBe(1)
    expect(cancelled.error).toContain('Alteração a aplicar em production')
    expect(cancelled.error).toContain('Operação cancelada')
    expect(wrong.exitCode).toBe(1)
    expect(wrong.error).toContain('Senha do administrador ausente ou incorreta')
    expect(star).toMatchObject(original)
    expect(await readPlan(planId, 'production')).toMatchObject({ status: 'pending' })
    await expect(readCopy(planId, 'production')).rejects.toThrow()

    const applied = await harness.run(args, [ADMIN.password])

    expect(applied.exitCode).toBe(0)
    expect(star).toMatchObject(renamed)
  })

  it('should not ask for a password without a terminal', async () => {
    const planId = await harness.prepareRename(renamed.name, 'production')
    harness.prompt.isInteractive = false

    const { exitCode, error } = await harness.run([
      'plans',
      'apply',
      planId,
      '--env',
      'production',
    ])

    expect(exitCode).toBe(1)
    expect(error).toContain('terminal interativo')
    expect(harness.servers.production.requestsTo(APPLY)).toEqual([])
  })

  it('should refuse a plan of another environment without calling it', async () => {
    const planId = await harness.prepareRename(renamed.name, 'production')
    const requestsCount = harness.requestsCount

    const { exitCode, error } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('--env production')
    expect(harness.requestsCount).toBe(requestsCount)
  })

  it.each([
    ['plans', 'apply'],
    ['copies', 'restore'],
  ])(
    'should name the environment of the record in %s %s without a session',
    async (...command) => {
      const id = await harness.prepareRename(renamed.name, 'production')
      await harness.run(['plans', 'apply', id, '--env', 'production'], [ADMIN.password])
      await harness.run(['logout'])
      const requestsCount = harness.requestsCount

      const { exitCode, error } = await harness.run([...command, id])

      expect(exitCode).toBe(1)
      expect(error).toContain('--env production')
      expect(harness.requestsCount).toBe(requestsCount)
    },
  )

  it('should apply a plan only once', async () => {
    const planId = await harness.prepareRename(renamed.name)
    await harness.run(['plans', 'apply', planId])

    const { exitCode, error } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('já foi aplicado')
    expect(harness.servers.staging.requestsTo(APPLY)).toHaveLength(1)
  })

  it('should discard the copy of a refused application', async () => {
    const planId = await harness.prepareRename(renamed.name)
    harness.servers.staging.star.name = 'Alterada em outro lugar'

    const { exitCode, error } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('A estrela mudou')
    expect(error).toContain('não alterou nada em staging')
    expect(await readPlan(planId)).toMatchObject({ status: 'pending' })
    await expect(readCopy(planId)).rejects.toThrow()
  })

  it('should ask for a new plan when a password starts to be required', async () => {
    const planId = await harness.prepareRename(renamed.name)
    harness.servers.staging.isPasswordRequired = true

    const { exitCode, error } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('Prepare um novo plano')
    expect(harness.servers.staging.star).toMatchObject(original)
  })

  it('should not call the Server when the copy cannot be written', async () => {
    const planId = await harness.prepareRename(renamed.name)
    const copiesPath = harness.dataPath('staging', 'copies')
    await mkdir(dirname(copiesPath), { recursive: true })
    await writeFile(copiesPath, 'a file where the folder should be')

    const { exitCode, error } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('O pedido de aplicação não foi feito')
    expect(harness.servers.staging.requestsTo(APPLY)).toEqual([])
    expect(harness.servers.staging.star).toMatchObject(original)
  })

  it.each([
    ['the connection drops after the change', 'drop-after' as const],
    ['the Server answers 500 after the change', { status: 500, isApplied: true }],
  ])('should report success when %s', async (_, interruption) => {
    const planId = await harness.prepareRename(renamed.name)
    harness.servers.staging.interrupt(APPLY, interruption)

    const { exitCode, out } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(0)
    expect(out).toContain('aplicado')
    expect(await readPlan(planId)).toMatchObject({ status: 'applied' })
    expect(await readCopy(planId)).toMatchObject({ status: 'saved' })
  })

  it('should keep plan and copy when the outcome is not confirmed', async () => {
    const planId = await harness.prepareRename(renamed.name)
    harness.servers.staging.interrupt(APPLY, 'drop-before')

    const unconfirmed = await harness.run(['plans', 'apply', planId, '--json'])

    expect(unconfirmed.exitCode).toBe(3)
    const failure = JSON.parse(unconfirmed.error.slice(unconfirmed.error.indexOf('{')))
    expect(failure.error.code).toBe('UNCONFIRMED')
    expect(failure.error.message).toContain('stardust stars list --env staging')
    expect(unconfirmed.out).toBe('')
    expect(
      harness.servers.staging.requestsTo(`GET /backoffice/plans/${planId}`),
    ).toHaveLength(3)
    expect(await readPlan(planId)).toMatchObject({ status: 'unknown' })
    expect(await readCopy(planId)).toMatchObject({ status: 'unconfirmed' })

    const retry = await harness.run(['plans', 'apply', planId])

    expect(retry.exitCode).toBe(0)
    expect(harness.servers.staging.star).toMatchObject(renamed)
  }, 20_000)

  it('should keep the copy when a repeated application is refused', async () => {
    const planId = await harness.prepareRename(renamed.name)
    harness.servers.staging.interrupt(APPLY, 'drop-before')
    await harness.run(['plans', 'apply', planId])
    // The first request arrives late, after the tool gave up on it.
    const [first] = harness.servers.staging.requestsTo(APPLY)
    await axios.post(`${harness.servers.staging.url}${first?.path}`, first?.body, {
      headers: { 'X-Backoffice-Session': first?.sessionCode as string },
    })

    const { exitCode, error } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('já foi aplicado')
    expect(await readPlan(planId)).toMatchObject({ status: 'applied' })
    expect(await readCopy(planId)).toMatchObject({ label: original, status: 'saved' })
    const restoration = await harness.run(['copies', 'restore', planId])
    expect(restoration.exitCode).toBe(0)
  }, 20_000)

  it.each([
    [
      'the Server has no record of it',
      () => harness.servers.staging.appliedPlans.clear(),
    ],
    [
      'the star is already as in the copy',
      () => Object.assign(harness.servers.staging.star, original),
    ],
  ])('should not restore a copy when %s', async (_, arrange) => {
    const planId = await harness.prepareRename(renamed.name)
    await harness.run(['plans', 'apply', planId])
    arrange()

    const { exitCode, error } = await harness.run(['copies', 'restore', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('Nenhum plano foi criado')
    expect((await harness.run(['plans', 'list'])).out).not.toContain('pendente')
  })

  it('should refuse a plan file that says it is another plan', async () => {
    const planId = await harness.prepareRename(renamed.name)
    const plan = await readPlan(planId)
    await writeFile(
      harness.dataPath('staging', 'plans', planId),
      JSON.stringify({ ...plan, id: OTHER_STAR_ID }),
    )

    const { exitCode, error } = await harness.run(['plans', 'apply', planId])

    expect(exitCode).toBe(1)
    expect(error).toContain('não pôde ser lido')
    expect(harness.servers.staging.requestsTo(APPLY)).toEqual([])
  })
})
