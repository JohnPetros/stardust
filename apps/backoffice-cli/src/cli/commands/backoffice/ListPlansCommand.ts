import type { Command, Terminal } from '@stardust/core/global/interfaces'

import type { PlansStorage } from '@/storage'
import { describePlanStatus, quoteContent, toVisibleText } from '@/terminal'
import type { StoredPlan } from '@/types'

function describeLine(plan: StoredPlan): string {
  const { current, next } = plan.operation

  return `${plan.id}  ${describePlanStatus(plan)}  ${quoteContent(current.name)} → ${quoteContent(next.name)}  (${toVisibleText(plan.createdAt)})`
}

export class ListPlansCommand implements Command {
  constructor(private readonly plansStorage: PlansStorage) {}

  async handle(terminal: Terminal): Promise<void> {
    const environment = terminal.getEnvironment()
    const plans = await this.plansStorage.list(environment)
    const lines = plans.map(describeLine)
    if (lines.length === 0) lines.push('Nenhum plano neste ambiente.')

    terminal.printResult([`Ambiente: ${environment}`, ...lines].join('\n'), {
      environment,
      plans,
    })
  }
}
