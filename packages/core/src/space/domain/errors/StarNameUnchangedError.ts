import { ConflictError } from '#global/domain/errors/ConflictError'

export class StarNameUnchangedError extends ConflictError {
  constructor() {
    super('A estrela já tem esse nome, então nada mudaria')
  }
}
