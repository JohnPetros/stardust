import type { Terminal, TerminalEnvironment } from '@stardust/core/global/interfaces'

import { CliError } from '@/errors'
import type { Output } from '@/terminal'
import type { Prompt } from '@/types'

export class CommanderTerminal<Input = void> implements Terminal<Input> {
  constructor(
    private readonly environment: TerminalEnvironment,
    private readonly input: Input,
    private readonly output: Output,
    private readonly prompt: Prompt,
  ) {}

  getInput(): Input {
    return this.input
  }

  getEnvironment(): TerminalEnvironment {
    return this.environment
  }

  async ask(question: string): Promise<string> {
    this.requireInteraction()

    return this.requireAnswer((await this.prompt.ask(question))?.trim())
  }

  async askSecret(question: string): Promise<string> {
    this.requireInteraction()

    // A password is not trimmed: spaces may be part of it.
    return this.requireAnswer(await this.prompt.askSecret(question))
  }

  printNotice(text: string): void {
    this.output.printNotice(text)
  }

  printResult(text: string, value: Record<string, unknown>): void {
    this.output.printResult(text, value)
  }

  private requireInteraction(): void {
    if (this.prompt.isInteractive) return

    throw new CliError(
      'TERMINAL_REQUIRED',
      'Este comando precisa de um terminal interativo para digitar os dados. Nenhum pedido foi feito e nada foi alterado.',
    )
  }

  private requireAnswer(answer: string | null | undefined): string {
    if (answer) return answer

    throw new CliError('CANCELLED', 'Operação cancelada. Nada foi alterado.')
  }
}
