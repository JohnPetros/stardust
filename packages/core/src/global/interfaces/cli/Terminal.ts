export type TerminalEnvironment = 'staging' | 'production' | 'local'

export interface Terminal<Input = void> {
  getInput(): Input
  getEnvironment(): TerminalEnvironment
  ask(question: string): Promise<string>
  askSecret(question: string): Promise<string>
  printNotice(text: string): void
  printResult(text: string, value: Record<string, unknown>): void
}
