import type { Command as CommanderProgram } from 'commander'

import {
  ApplyPlanCommand,
  ListPlansCommand,
  ShowPlanCommand,
} from '@/cli/commands/backoffice'
import { CommandGroup } from '../CommandGroup'

export class PlansCommandGroup extends CommandGroup {
  registerCommands(program: CommanderProgram): void {
    const plans = program
      .command('plans')
      .description('consulta e aplica planos')
      .helpCommand(false)

    plans
      .command('list')
      .description('lista os planos do ambiente, do mais novo para o mais antigo')
      .action(async (_, command: CommanderProgram) => {
        const list = new ListPlansCommand(this.plansStorage)

        await list.handle(this.createTerminal(this.readOptions(command), undefined))
      })

    plans
      .command('show')
      .description('mostra um plano')
      .argument('<plan>', 'ID do plano')
      .action(async (planId: string, _: unknown, command: CommanderProgram) => {
        const show = new ShowPlanCommand(this.plansStorage)

        await show.handle(this.createTerminal(this.readOptions(command), { planId }))
      })

    this.registerApplyCommand(plans)
  }

  private registerApplyCommand(plans: CommanderProgram): void {
    plans
      .command('apply')
      .description('aplica um plano')
      .argument('<plan>', 'ID do plano')
      .action(async (planId: string, _: unknown, command: CommanderProgram) => {
        const options = this.readOptions(command)
        const plan = await this.plansStorage.find(planId)
        this.requireSameEnvironment(plan, options.env, 'plano')
        const apply = new ApplyPlanCommand(
          await this.createService(options.env),
          this.sessionsStorage,
          this.plansStorage,
          this.copiesStorage,
        )

        await apply.handle(this.createTerminal(options, { planId }))
      })
  }
}
