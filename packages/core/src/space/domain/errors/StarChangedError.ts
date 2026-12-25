import { ConflictError } from '#global/domain/errors/ConflictError'

export class StarChangedError extends ConflictError {
  constructor() {
    super('A estrela mudou desde a preparação do plano. Prepare um novo plano')
  }
}
