import { ForbiddenError } from '#global/domain/errors/ForbiddenError'

export class BackofficeAccessDeniedError extends ForbiddenError {
  constructor() {
    super('Esta conta não tem acesso ao Backoffice')
  }
}
