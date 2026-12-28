import type { StarRenameOperationDto } from '@stardust/core/backoffice/entities/dtos'
import type { TerminalEnvironment } from '@stardust/core/global/interfaces'
import type { StarLabelDto } from '@stardust/core/space/structures/dtos'

export type StoredSession = {
  code: string
  email: string
  accountId: string
  expiresAt: string
}

export type StoredPlan = {
  id: string
  environment: TerminalEnvironment
  operation: StarRenameOperationDto
  isPasswordRequired: boolean
  status: 'pending' | 'applied' | 'unknown'
  createdAt: string
  appliedAt?: string
}

export type StoredCopy = {
  id: string
  environment: TerminalEnvironment
  starId: string
  label: StarLabelDto
  status: 'unconfirmed' | 'saved'
  createdAt: string
}

export type CommandOptions = {
  env: TerminalEnvironment
  json: boolean
}

export interface Prompt {
  readonly isInteractive: boolean
  ask(question: string): Promise<string | null>
  askSecret(question: string): Promise<string | null>
}
