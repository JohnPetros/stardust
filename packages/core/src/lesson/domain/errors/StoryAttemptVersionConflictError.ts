import { ConflictError } from '#global/domain/errors/ConflictError'

export class StoryAttemptVersionConflictError extends ConflictError {
  constructor() {
    super('A tentativa da história foi alterada em outro lugar.')
  }
}
