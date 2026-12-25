export type BackofficeSessionDto = {
  id?: string
  codeHash: string
  accountId: string
  createdAt: Date
  expiresAt: Date
  revokedAt?: Date
}
