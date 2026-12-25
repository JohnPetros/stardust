import type { Command as CommanderProgram } from 'commander'

import { LoginCommand, LogoutCommand } from '@/cli/commands/auth'
import { CommandGroup } from '../CommandGroup'

export class SessionCommandGroup extends CommandGroup {
  registerCommands(program: CommanderProgram): void {
    program
      .command('login')
      .description('entra com uma conta administradora')
      .action(async (_, command: CommanderProgram) => {
        const options = this.readOptions(command)
        const service = await this.createSessionService(options.env)
        const login = new LoginCommand(service, this.sessionsStorage)

        await login.handle(this.createTerminal(options, undefined))
      })

    program
      .command('logout')
      .description('encerra a sessão do ambiente')
      .action(async (_, command: CommanderProgram) => {
        const options = this.readOptions(command)
        const service = await this.createSessionService(options.env)
        const logout = new LogoutCommand(service, this.sessionsStorage)

        await logout.handle(this.createTerminal(options, undefined))
      })
  }
}
