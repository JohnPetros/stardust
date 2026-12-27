import { ConflictError } from '#global/domain/errors/ConflictError'

export class PlanMismatchError extends ConflictError {
  constructor() {
    super('O plano não corresponde à alteração calculada. Prepare um novo plano')
  }
}
