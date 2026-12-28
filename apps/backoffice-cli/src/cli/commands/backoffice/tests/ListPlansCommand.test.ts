import { type Mock, mock } from 'ts-jest-mocker'

import { AppliedPlansFaker } from '@stardust/core/backoffice/entities/fakers'
import type { Terminal } from '@stardust/core/global/interfaces'

import type { PlansStorage } from '@/storage'
import type { StoredPlan } from '@/types'
import { ListPlansCommand } from '../ListPlansCommand'

describe('List Plans Command', () => {
  let terminal: Mock<Terminal>
  let plansStorage: Mock<PlansStorage>
  let command: ListPlansCommand

  const fakePlan = (status: StoredPlan['status']): StoredPlan => {
    const { id, operation } = AppliedPlansFaker.fakeDto()

    return {
      id,
      operation,
      environment: 'local',
      isPasswordRequired: false,
      status,
      createdAt: '2030-01-01T00:00:00.000Z',
    }
  }

  beforeEach(() => {
    terminal = mock()
    terminal.printResult.mockImplementation(() => undefined)
    terminal.printNotice.mockImplementation(() => undefined)
    plansStorage = mock()
    command = new ListPlansCommand(plansStorage)

    terminal.getEnvironment.mockReturnValue('local')
  })

  it('should list the plans of the environment in the given order', async () => {
    const plans = [fakePlan('unknown'), fakePlan('pending'), fakePlan('applied')]
    plansStorage.list.mockResolvedValue(plans)

    await command.handle(terminal)

    expect(plansStorage.list).toHaveBeenCalledWith('local')
    const [text, value] = terminal.printResult.mock.calls[0] as [string, object]
    expect(value).toEqual({ environment: 'local', plans })
    expect(text.split('\n')).toEqual([
      'Ambiente: local',
      expect.stringContaining(`${plans[0]?.id}  não confirmado`),
      expect.stringContaining(`${plans[1]?.id}  pendente`),
      expect.stringContaining(`${plans[2]?.id}  aplicado`),
    ])
  })

  it('should say when there is no plan', async () => {
    plansStorage.list.mockResolvedValue([])

    await command.handle(terminal)

    expect(terminal.printResult).toHaveBeenCalledWith(
      'Ambiente: local\nNenhum plano neste ambiente.',
      { environment: 'local', plans: [] },
    )
  })
})
