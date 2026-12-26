import { AuthError } from '#global/domain/errors/AuthError'

export class BackofficeSessionInvalidError extends AuthError {
  constructor() {
    super('Sessão do Backoffice inválida ou expirada. Entre novamente')
  }
}
