import { ConflictError } from '#global/domain/errors/ConflictError'

export class StoryAttemptPositionConflictError extends ConflictError {
  constructor() {
    super('Essa posição da história não pode ser alcançada.')
  }
}
