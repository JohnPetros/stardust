import type { Command as CommanderProgram } from 'commander'

import { ListCopiesCommand, RestoreCopyCommand } from '@/cli/commands/backoffice'
import { CommandGroup } from '../CommandGroup'

export class CopiesCommandGroup extends CommandGroup {
  registerCommands(program: CommanderProgram): void {
    const copies = program
      .command('copies')
      .description('consulta e restaura cópias do estado anterior')
      .helpCommand(false)

    copies
      .command('list')
      .description('lista as cópias do ambiente')
      .action(async (_, command: CommanderProgram) => {
        const list = new ListCopiesCommand(this.copiesStorage)

        await list.handle(this.createTerminal(this.readOptions(command), undefined))
      })

    copies
      .command('restore')
      .description('prepara um plano que devolve o estado da cópia')
      .argument('<copy>', 'ID da cópia')
      .action(async (copyId: string, _: unknown, command: CommanderProgram) => {
        const options = this.readOptions(command)
        const copy = await this.copiesStorage.find(copyId)
        this.requireSameEnvironment(copy, options.env, 'cópia')
        const restore = new RestoreCopyCommand(
          await this.createService(options.env),
          this.plansStorage,
          this.copiesStorage,
        )

        await restore.handle(this.createTerminal(options, { copyId }))
      })
  }
}
