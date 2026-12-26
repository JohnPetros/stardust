import { ConflictError } from '#global/domain/errors/ConflictError'

export class PlanAlreadyAppliedError extends ConflictError {
  constructor() {
    super('Este plano já foi aplicado')
  }
}
