import type { Command as CommanderProgram } from 'commander'

import { ListStarsCommand, RenameStarCommand } from '@/cli/commands/space'
import { CommandGroup } from '../CommandGroup'

export class StarsCommandGroup extends CommandGroup {
  registerCommands(program: CommanderProgram): void {
    const stars = program
      .command('stars')
      .description('consulta e renomeia estrelas')
      .helpCommand(false)

    stars
      .command('list')
      .description('lista galáxias, planetas e estrelas')
      .action(async (_, command: CommanderProgram) => {
        const options = this.readOptions(command)
        const list = new ListStarsCommand(await this.createService(options.env))

        await list.handle(this.createTerminal(options, undefined))
      })

    stars
      .command('rename')
      .description('prepara a troca do nome e do link de uma estrela')
      .argument('<id>', 'ID da estrela')
      .argument('<name>', 'nome novo, entre aspas')
      .action(
        async (starId: string, name: string, _: unknown, command: CommanderProgram) => {
          const options = this.readOptions(command)
          const service = await this.createService(options.env)
          const rename = new RenameStarCommand(service, this.plansStorage)

          await rename.handle(this.createTerminal(options, { starId, name }))
        },
      )
  }
}
