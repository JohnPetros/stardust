import { NotFoundError } from '#global/domain/errors/NotFoundError'

export class AppliedPlanNotFoundError extends NotFoundError {
  constructor() {
    super('Não há registro de um plano aplicado para essa estrela')
  }
}
