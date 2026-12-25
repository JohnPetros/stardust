import { type Mock, mock } from 'ts-jest-mocker'

import { AdminPasswordDeniedError } from '@stardust/core/auth/errors'
import { PlanAlreadyAppliedError } from '@stardust/core/backoffice/errors'
import type { BackofficeService } from '@stardust/core/backoffice/interfaces'
import type { Terminal } from '@stardust/core/global/interfaces'
import { RestResponse } from '@stardust/core/global/responses'

import { CliError } from '@/errors'
import type { CopiesStorage, PlansStorage, SessionsStorage } from '@/storage'
import type { StoredCopy, StoredPlan } from '@/types'
import { ApplyPlanCommand } from '../ApplyPlanCommand'

type Input = { planId: string }

const alreadyApplied = new PlanAlreadyAppliedError().message

describe('Apply Plan Command', () => {
  let terminal: Mock<Terminal<Input>>
  let service: Mock<BackofficeService>
  let sessionsStorage: Mock<SessionsStorage>
  let plansStorage: Mock<PlansStorage>
  let copiesStorage: Mock<CopiesStorage>
  let command: ApplyPlanCommand

  const appliedAt = '2030-01-01T00:05:00.000Z'
  const copyPath = '/home/admin/copy.json'
  const plan: StoredPlan = {
    id: '2a2b2c2d-3333-4f3e-8a8e-3a1f3a2a9d01',
    environment: 'staging',
    operation: {
      type: 'star-rename',
      starId: '0b0c5c0e-9a55-4f3e-8a8e-3a1f3a2a9d01',
      current: { name: 'Variáveis', slug: 'variaveis' },
      next: { name: 'Guardando valores', slug: 'guardando-valores' },
    },
    isPasswordRequired: false,
    status: 'pending',
    createdAt: '2030-01-01T00:00:00.000Z',
  }
  const passwordPlan: StoredPlan = { ...plan, isPasswordRequired: true }
  const session = {
    code: 'marked-session-code',
    email: 'admin@stardust.dev',
    accountId: '6f1c2f2e-8d4e-4d5b-9d55-0c9a2b1d7e10',
    expiresAt: '2999-01-01T00:00:00.000Z',
  }

  const applied = () =>
    new RestResponse({
      body: { id: plan.id, operation: plan.operation, appliedAt },
    })
  const refused = (statusCode: number, errorMessage: string) =>
    new RestResponse<never>({ statusCode, errorMessage })
  const planStatus = (isApplied: boolean) =>
    new RestResponse({
      body: { isApplied, appliedAt: isApplied ? appliedAt : null },
    })

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    service = mock()
    sessionsStorage = mock()
    plansStorage = mock()
    copiesStorage = mock()
    command = new ApplyPlanCommand(service, sessionsStorage, plansStorage, copiesStorage)

    terminal.getEnvironment.mockReturnValue('staging')
    terminal.getInput.mockReturnValue({ planId: plan.id })
    terminal.askSecret.mockResolvedValue('marked-password')
    sessionsStorage.find.mockResolvedValue(session)
    plansStorage.find.mockResolvedValue(plan)
    plansStorage.save.mockResolvedValue('/home/admin/plan.json')
    copiesStorage.find.mockResolvedValue(null)
    copiesStorage.save.mockResolvedValue(copyPath)
    copiesStorage.remove.mockResolvedValue()
    service.applyPlan.mockResolvedValue(applied())
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  async function handleWithPlanChecks() {
    jest.useFakeTimers()
    const outcome = command.handle(terminal).then(
      () => null,
      (error: CliError) => error,
    )
    await jest.advanceTimersByTimeAsync(10_000)

    return await outcome
  }

  it('should save the copy before asking the Server to apply', async () => {
    await command.handle(terminal)

    expect(copiesStorage.save.mock.calls[0]?.[0]).toEqual({
      id: plan.id,
      environment: 'staging',
      starId: plan.operation.starId,
      label: plan.operation.current,
      status: 'unconfirmed',
      createdAt: expect.any(String),
    })
    expect(copiesStorage.save.mock.invocationCallOrder[0]).toBeLessThan(
      service.applyPlan.mock.invocationCallOrder[0] as number,
    )
    expect(service.applyPlan).toHaveBeenCalledWith(
      expect.objectContaining({ value: plan.id }),
      plan.operation,
      undefined,
    )
  })

  it('should show the summary, ask nothing and report the copy path', async () => {
    await command.handle(terminal)

    expect(terminal.printNotice).toHaveBeenCalledWith(
      expect.stringContaining('Nome: "Variáveis" → "Guardando valores"'),
    )
    expect(terminal.askSecret).not.toHaveBeenCalled()
    expect(copiesStorage.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'saved' }),
    )
    expect(plansStorage.save).toHaveBeenCalledWith({
      ...plan,
      status: 'applied',
      appliedAt,
    })
    const [text, value] = terminal.printResult.mock.calls[0] as [string, object]
    expect(text).toContain('Ambiente: staging')
    expect(text).toContain(`Cópia do estado anterior: ${copyPath}`)
    expect(value).toMatchObject({
      environment: 'staging',
      planId: plan.id,
      status: 'applied',
      appliedAt,
      copyPath,
    })
  })

  it('should show the summary before asking for the password', async () => {
    plansStorage.find.mockResolvedValue(passwordPlan)

    await command.handle(terminal)

    expect(terminal.printNotice.mock.invocationCallOrder[0]).toBeLessThan(
      terminal.askSecret.mock.invocationCallOrder[0] as number,
    )
    expect(terminal.printNotice).toHaveBeenCalledWith(
      expect.stringContaining(session.email),
    )
    expect(service.applyPlan).toHaveBeenCalledWith(expect.anything(), plan.operation, {
      email: expect.objectContaining({ value: session.email }),
      password: expect.objectContaining({ value: 'marked-password' }),
    })
    expect(JSON.stringify(terminal.printResult.mock.calls)).not.toContain(
      'marked-password',
    )
  })

  it.each(['CANCELLED', 'TERMINAL_REQUIRED'] as const)(
    'should change nothing when the password question ends with %s',
    async (code) => {
      plansStorage.find.mockResolvedValue(passwordPlan)
      terminal.askSecret.mockRejectedValue(new CliError(code, 'sem senha'))

      await expect(command.handle(terminal)).rejects.toMatchObject({ code })
      expect(service.applyPlan).not.toHaveBeenCalled()
      expect(copiesStorage.save).not.toHaveBeenCalled()
      expect(plansStorage.save).not.toHaveBeenCalled()
    },
  )

  it('should refuse a password that is too short without any request', async () => {
    plansStorage.find.mockResolvedValue(passwordPlan)
    terminal.askSecret.mockResolvedValue('123')

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(service.applyPlan).not.toHaveBeenCalled()
  })

  it('should require the saved session to apply with a password', async () => {
    plansStorage.find.mockResolvedValue(passwordPlan)
    sessionsStorage.find.mockResolvedValue(null)

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'LOGIN_REQUIRED',
    })
    expect(service.applyPlan).not.toHaveBeenCalled()
  })

  it('should not call the Server for a plan of another environment', async () => {
    plansStorage.find.mockResolvedValue({ ...plan, environment: 'production' })

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'REFUSED',
      message: expect.stringContaining('production'),
    })
    expect(service.applyPlan).not.toHaveBeenCalled()
    expect(service.fetchPlan).not.toHaveBeenCalled()
    expect(copiesStorage.save).not.toHaveBeenCalled()
  })

  it.each([
    ['an applied plan', { planId: plan.id }, { ...plan, status: 'applied' as const }],
    ['an unknown plan ID', { planId: plan.id }, null],
    ['an invalid plan ID', { planId: 'plan' }, plan],
  ])('should refuse %s without any request', async (_, input, found) => {
    terminal.getInput.mockReturnValue(input)
    plansStorage.find.mockResolvedValue(found)

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(service.applyPlan).not.toHaveBeenCalled()
  })

  it('should not call the Server when the copy cannot be saved', async () => {
    copiesStorage.save.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'LOCAL_FILE',
      message: 'sem permissão. O pedido de aplicação não foi feito e nada foi alterado.',
    })
    expect(service.applyPlan).not.toHaveBeenCalled()
  })

  it.each([
    [401, 'Sessão inválida', 'LOGIN_REQUIRED'],
    [403, 'Senha do administrador ausente ou incorreta', 'REFUSED'],
    [409, 'A estrela mudou desde a preparação do plano', 'REFUSED'],
    [429, 'Muitos pedidos', 'REFUSED'],
  ])(
    'should discard the copy when the Server answers %i',
    async (statusCode, errorMessage, code) => {
      plansStorage.find.mockResolvedValue(passwordPlan)
      service.applyPlan.mockResolvedValue(refused(statusCode, errorMessage))

      await expect(command.handle(terminal)).rejects.toMatchObject({
        code,
        message: expect.stringContaining('não alterou nada em staging'),
      })
      expect(copiesStorage.remove).toHaveBeenCalledWith(
        expect.objectContaining({ id: plan.id }),
      )
      expect(plansStorage.save).not.toHaveBeenCalled()
      expect(service.fetchPlan).not.toHaveBeenCalled()
    },
  )

  it('should ask for a new plan when the Server demands an unexpected password', async () => {
    const { message } = new AdminPasswordDeniedError()
    service.applyPlan.mockResolvedValue(refused(403, message))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'REFUSED',
      message: expect.stringContaining('Prepare um novo plano'),
    })
    expect(copiesStorage.remove).toHaveBeenCalled()
  })

  it('should keep the copy that an earlier attempt left', async () => {
    const previousCopy: StoredCopy = {
      id: plan.id,
      environment: 'staging',
      starId: plan.operation.starId,
      label: plan.operation.current,
      status: 'unconfirmed',
      createdAt: '2030-01-01T00:01:00.000Z',
    }
    plansStorage.find.mockResolvedValue({ ...plan, status: 'unknown' })
    copiesStorage.find.mockResolvedValue(previousCopy)
    service.applyPlan.mockResolvedValue(
      refused(409, 'A estrela mudou desde a preparação do plano'),
    )

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(copiesStorage.remove).not.toHaveBeenCalled()
    expect(copiesStorage.save).toHaveBeenLastCalledWith(previousCopy)
  })

  it('should mark an already applied plan and keep its copy', async () => {
    service.applyPlan.mockResolvedValue(refused(409, alreadyApplied))
    service.fetchPlan.mockResolvedValue(planStatus(true))

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'REFUSED',
      message: expect.stringContaining('já foi aplicado'),
    })
    expect(copiesStorage.remove).not.toHaveBeenCalled()
    expect(copiesStorage.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: plan.id, status: 'saved' }),
    )
    expect(plansStorage.save).toHaveBeenCalledWith({
      ...plan,
      status: 'applied',
      appliedAt,
    })
  })

  it('should keep the copy when the applied plan cannot be checked', async () => {
    service.applyPlan.mockResolvedValue(refused(409, alreadyApplied))
    service.fetchPlan.mockResolvedValue(refused(500, 'Erro interno'))

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(copiesStorage.remove).not.toHaveBeenCalled()
    expect(plansStorage.save).not.toHaveBeenCalled()
  })

  it('should say where the copy is when an applied plan cannot be marked', async () => {
    service.applyPlan.mockResolvedValue(refused(409, alreadyApplied))
    service.fetchPlan.mockResolvedValue(planStatus(true))
    plansStorage.save.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(terminal.printNotice).toHaveBeenLastCalledWith(
      expect.stringContaining(copyPath),
    )
  })

  it('should report the refusal even when the copy cannot be discarded', async () => {
    service.applyPlan.mockResolvedValue(
      refused(409, 'A estrela mudou desde a preparação do plano'),
    )
    copiesStorage.remove.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(terminal.printNotice).toHaveBeenLastCalledWith(
      expect.stringContaining(copyPath),
    )
  })

  it.each([
    [
      'the connection drops',
      async () => {
        throw new CliError('UNREACHABLE', 'sem resposta')
      },
    ],
    ['the Server answers 500', async () => refused(500, 'Erro interno')],
  ])('should report success when %s and the plan was applied', async (_, answer) => {
    service.applyPlan.mockImplementation(answer)
    service.fetchPlan.mockResolvedValue(planStatus(true))

    const error = await handleWithPlanChecks()

    expect(error).toBeNull()
    expect(service.fetchPlan).toHaveBeenCalledTimes(1)
    expect(copiesStorage.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'saved' }),
    )
    expect(terminal.printResult).toHaveBeenCalledWith(
      expect.stringContaining('aplicado'),
      expect.objectContaining({ status: 'applied', appliedAt }),
    )
  })

  it.each([
    ['says that the plan was not applied', async () => planStatus(false)],
    ['refuses the question', async () => refused(500, 'Erro interno')],
    [
      'does not answer',
      async () => {
        throw new CliError('UNREACHABLE', 'sem resposta')
      },
    ],
  ])('should keep plan and copy as unconfirmed when the Server %s', async (_, answer) => {
    service.applyPlan.mockRejectedValue(new CliError('UNREACHABLE', 'sem resposta'))
    service.fetchPlan.mockImplementation(answer)

    const error = await handleWithPlanChecks()

    expect(error).toMatchObject({ code: 'UNCONFIRMED', exitCode: 3 })
    expect(error?.message).toContain(copyPath)
    expect(error?.message).toContain(`stardust plans apply ${plan.id} --env staging`)
    expect(service.fetchPlan).toHaveBeenCalledTimes(3)
    expect(plansStorage.save).toHaveBeenCalledWith({ ...plan, status: 'unknown' })
    expect(copiesStorage.remove).not.toHaveBeenCalled()
    expect(terminal.printResult).not.toHaveBeenCalled()
  })

  it('should wait 2 seconds between the plan checks', async () => {
    jest.useFakeTimers()
    service.applyPlan.mockResolvedValue(refused(502, 'Erro'))
    service.fetchPlan.mockResolvedValue(planStatus(false))
    const outcome = command.handle(terminal).catch((error: CliError) => error)

    await jest.advanceTimersByTimeAsync(1_999)
    expect(service.fetchPlan).toHaveBeenCalledTimes(1)
    await jest.advanceTimersByTimeAsync(1)
    expect(service.fetchPlan).toHaveBeenCalledTimes(2)
    await jest.advanceTimersByTimeAsync(2_000)

    await expect(outcome).resolves.toMatchObject({ code: 'UNCONFIRMED' })
  })

  it('should say that the change was made when the plan file cannot be updated', async () => {
    plansStorage.save.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    await command.handle(terminal)

    expect(terminal.printNotice).toHaveBeenLastCalledWith(
      expect.stringContaining('A alteração foi feita em staging'),
    )
    expect(terminal.printResult).toHaveBeenCalledTimes(1)
  })

  it('should still report an unconfirmed outcome when the plan cannot be saved', async () => {
    service.applyPlan.mockRejectedValue(new CliError('UNREACHABLE', 'sem resposta'))
    service.fetchPlan.mockResolvedValue(planStatus(false))
    plansStorage.save.mockRejectedValue(new CliError('LOCAL_FILE', 'sem permissão'))

    const error = await handleWithPlanChecks()

    expect(error).toMatchObject({ code: 'UNCONFIRMED' })
  })
})
