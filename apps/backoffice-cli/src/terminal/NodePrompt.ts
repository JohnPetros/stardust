import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'

import type { Prompt } from '@/types'

type Input = NodeJS.ReadableStream & { isTTY?: boolean }

/** Asks on the error output, which keeps the standard output clean for `--json`. */
export class NodePrompt implements Prompt {
  constructor(
    private readonly input: Input = process.stdin,
    private readonly output: NodeJS.WritableStream = process.stderr,
  ) {}

  get isInteractive(): boolean {
    return Boolean(this.input.isTTY)
  }

  async ask(question: string): Promise<string | null> {
    return await this.read(question, false)
  }

  async askSecret(question: string): Promise<string | null> {
    return await this.read(question, true)
  }

  /** Resolves with `null` when the user cancels with Ctrl+C or Ctrl+D. */
  private read(question: string, isSecret: boolean): Promise<string | null> {
    return new Promise((resolve) => {
      let isMuted = false
      let answer: string | null = null
      const echo = new Writable({
        write: (chunk, _encoding, callback) => {
          if (!isMuted) this.output.write(chunk)
          callback()
        },
      })
      const reader = createInterface({
        input: this.input,
        output: echo,
        terminal: true,
        historySize: 0,
      })

      reader.on('SIGINT', () => reader.close())
      reader.on('close', () => {
        if (isSecret || answer === null) this.output.write('\n')
        resolve(answer)
      })
      reader.question(question, (value) => {
        answer = value
        reader.close()
      })
      // The question is already on screen; what is typed from now on is not.
      isMuted = isSecret
    })
  }
}
