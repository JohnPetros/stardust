import { NotFoundError } from '#global/domain/errors/NotFoundError'

export class StoryAttemptNotFoundError extends NotFoundError {
  constructor() {
    super('Tentativa da história não encontrada.')
  }
}
