import type { Terminal } from './Terminal'

export interface Command<Input = void> {
  handle(terminal: Terminal<Input>): Promise<void>
}
