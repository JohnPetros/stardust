import type { Prompt } from '@/types'
import { SeedAccountsFixture } from './SeedAccountsFixture'

/** Stands in for the person at the terminal. */
export class PromptFixture implements Prompt {
  private answers: string[] = []
  questions: string[] = []
  isInteractive = true

  answer(...answers: string[]): void {
    this.answers.push(...answers)
  }

  answerAsAdmin(): void {
    const { email, password } = SeedAccountsFixture.admin()
    this.answer(email, password)
  }

  reset(): void {
    this.answers = []
    this.questions = []
    this.isInteractive = true
  }

  async ask(question: string): Promise<string | null> {
    return this.take(question)
  }

  async askSecret(question: string): Promise<string | null> {
    return this.take(question)
  }

  private take(question: string): string | null {
    this.questions.push(question)

    return this.answers.shift() ?? null
  }
}
