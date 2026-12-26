import type { Writable } from 'node:stream'

import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'
import type { TerminalEnvironment } from '@stardust/core/global/interfaces'

import type { CliError } from '@/errors'
import type { StoredPlan } from '@/types'

// Control characters, line separators and the marks that reorder text on screen.
const UNSAFE_CHARACTERS =
  /[\p{Cc}\u061c\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu

const PLAN_STATUS_LABELS: Record<StoredPlan['status'], string> = {
  pending: 'pendente',
  applied: 'aplicado',
  unknown: 'não confirmado',
}

function toEscapeSequence(character: string): string {
  return `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`
}

/** Shows control characters instead of letting the terminal obey them. */
export function toVisibleText(text: string): string {
  return text.replace(UNSAFE_CHARACTERS, toEscapeSequence)
}

/** Content read from StarDust or from a file is data: quoted and on a single line. */
export function quoteContent(text: string): string {
  return `"${toVisibleText(text.replace(/["\\]/g, '\\$&'))}"`
}

export function describeRename(operation: StarRenameOperationDto): string[] {
  const { starId, current, next } = operation

  return [
    `Estrela: ${toVisibleText(starId)}`,
    `Nome: ${quoteContent(current.name)} → ${quoteContent(next.name)}`,
    `Link: ${quoteContent(current.slug)} → ${quoteContent(next.slug)}`,
  ]
}

export function describePlanStatus(plan: StoredPlan): string {
  return PLAN_STATUS_LABELS[plan.status]
}

export function describePlan(plan: StoredPlan): string {
  const lines = [
    `Ambiente: ${plan.environment}`,
    `Plano: ${plan.id} (${describePlanStatus(plan)})`,
    ...describeRename(plan.operation),
    `Criado em: ${toVisibleText(plan.createdAt)}`,
  ]
  if (plan.appliedAt) lines.push(`Aplicado em: ${toVisibleText(plan.appliedAt)}`)
  lines.push(`Senha para aplicar: ${plan.isPasswordRequired ? 'sim' : 'não'}`)

  return lines.join('\n')
}

export class Output {
  constructor(
    private readonly streams: { out: Writable; error: Writable },
    private readonly isJson: boolean,
  ) {}

  printResult(text: string, value: Record<string, unknown>): void {
    const content = this.isJson ? this.toJson(value) : this.toLines(text)

    this.streams.out.write(`${content}\n`)
  }

  printNotice(text: string): void {
    this.streams.error.write(`${this.toLines(text)}\n`)
  }

  printFailure(error: CliError, environment?: TerminalEnvironment): void {
    if (this.isJson) {
      const failure = { code: error.code, message: error.message }
      this.streams.error.write(`${this.toJson({ environment, error: failure })}\n`)
      return
    }

    const prefix = environment ? `Erro (${environment})` : 'Erro'
    this.streams.error.write(`${prefix}: ${toVisibleText(error.message)}\n`)
  }

  private toLines(text: string): string {
    return text.split('\n').map(toVisibleText).join('\n')
  }

  // JSON already escapes most control characters; the others are escaped here, and
  // the document keeps the same values.
  private toJson(value: Record<string, unknown>): string {
    return JSON.stringify(value, null, 2).split('\n').map(toVisibleText).join('\n')
  }
}
