import { type Mock, mock } from 'ts-jest-mocker'

import { AppliedPlansFaker } from '@stardust/core/backoffice/entities/fakers'
import type { Terminal } from '@stardust/core/global/interfaces'

import type { PlansStorage } from '@/storage'
import type { StoredPlan } from '@/types'
import { ShowPlanCommand } from '../ShowPlanCommand'

type Input = { planId: string }

describe('Show Plan Command', () => {
  let terminal: Mock<Terminal<Input>>
  let plansStorage: Mock<PlansStorage>
  let command: ShowPlanCommand
  let plan: StoredPlan

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    plansStorage = mock()
    command = new ShowPlanCommand(plansStorage)

    const { id, operation } = AppliedPlansFaker.fakeDto()
    plan = {
      id,
      operation,
      environment: 'staging',
      isPasswordRequired: false,
      status: 'applied',
      createdAt: '2030-01-01T00:00:00.000Z',
      appliedAt: '2030-01-01T00:01:00.000Z',
    }
    terminal.getEnvironment.mockReturnValue('staging')
    terminal.getInput.mockReturnValue({ planId: id })
    plansStorage.find.mockResolvedValue(plan)
  })

  it('should show the plan with its environment', async () => {
    await command.handle(terminal)

    expect(plansStorage.find).toHaveBeenCalledWith(plan.id)
    const [text, value] = terminal.printResult.mock.calls[0] as [string, object]
    expect(value).toEqual({ environment: 'staging', plan })
    expect(text).toContain('Ambiente: staging')
    expect(text).toContain(`Plano: ${plan.id} (aplicado)`)
    expect(text).toContain('Aplicado em: 2030-01-01T00:01:00.000Z')
    expect(text).toContain('Senha para aplicar: não')
  })

  it('should tell the environment of a plan from another one', async () => {
    plansStorage.find.mockResolvedValue({ ...plan, environment: 'production' })

    await expect(command.handle(terminal)).rejects.toMatchObject({
      code: 'REFUSED',
      message: expect.stringContaining('--env production'),
    })
    expect(terminal.printResult).not.toHaveBeenCalled()
  })

  it('should refuse an unknown plan', async () => {
    plansStorage.find.mockResolvedValue(null)

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
  })

  it('should refuse an ID that is not a UUID without reading any file', async () => {
    terminal.getInput.mockReturnValue({ planId: '../../../.config/stardust/sessions' })

    await expect(command.handle(terminal)).rejects.toMatchObject({ code: 'REFUSED' })
    expect(plansStorage.find).not.toHaveBeenCalled()
  })
})
