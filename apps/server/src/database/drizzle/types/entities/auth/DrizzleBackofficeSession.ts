import type { backofficeSessionModel } from '../../../models/auth/backoffice-session-model'

export type DrizzleBackofficeSession = typeof backofficeSessionModel.$inferSelect
export type DrizzleInsertBackofficeSession = typeof backofficeSessionModel.$inferInsert
