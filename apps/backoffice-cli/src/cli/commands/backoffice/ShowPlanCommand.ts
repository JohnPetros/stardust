import type { Command, Terminal } from '@stardust/core/global/interfaces'

import { CliError } from '@/errors'
import { isUuid, PrivateRecords, type PlansStorage } from '@/storage'
import { describePlan } from '@/terminal'

type Input = {
  planId: string
}

export class ShowPlanCommand implements Command<Input> {
  constructor(private readonly plansStorage: PlansStorage) {}

  async handle(terminal: Terminal<Input>): Promise<void> {
    const environment = terminal.getEnvironment()
    const { planId } = terminal.getInput()
    if (!isUuid(planId)) {
      throw new CliError('REFUSED', 'O ID do plano é inválido. Nada foi alterado.')
    }

    const plan = PrivateRecords.require(
      await this.plansStorage.find(planId),
      environment,
      'plano',
    )

    terminal.printResult(describePlan(plan), { environment, plan })
  }
}
