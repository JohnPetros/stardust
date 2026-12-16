import { ConflictError } from '#global/domain/errors/ConflictError'

export class StoryAttemptEnergyDepletedError extends ConflictError {
  constructor() {
    super('A energia da história acabou. Recomece a história para continuar.')
  }
}
