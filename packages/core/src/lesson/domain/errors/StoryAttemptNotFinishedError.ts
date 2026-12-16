import { ConflictError } from '#global/domain/errors/ConflictError'

export class StoryAttemptNotFinishedError extends ConflictError {
  constructor() {
    super('A história ainda não foi concluída.')
  }
}
