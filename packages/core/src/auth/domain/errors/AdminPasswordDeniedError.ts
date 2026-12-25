import { ForbiddenError } from '#global/domain/errors/ForbiddenError'

export class AdminPasswordDeniedError extends ForbiddenError {
  constructor() {
    super('Senha do administrador ausente ou incorreta')
  }
}
